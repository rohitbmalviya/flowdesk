'use server'
// ============================================================
// FlowDesk — Activity Server Actions
//
// Activities are APPEND-ONLY — never update or delete.
// They feed the AI summary feature: keep content rich.
// MULTI-TENANCY: every query filters by ownerId = current user.
// ============================================================

import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { ActivityType } from '@/generated/prisma/client'
import type { ActionResult } from '@/lib/auth'

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const ActivityTypeSchema = z.enum(['NOTE', 'CALL', 'EMAIL', 'MEETING'])

const AddActivitySchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  type: ActivityTypeSchema,
  content: z.string().min(1, 'Content is required').max(10000),
})

// ─── Return types ─────────────────────────────────────────────────────────────

export type ActivityRow = {
  id: string
  ownerId: string
  clientId: string
  type: ActivityType
  content: string
  createdAt: Date
}

// ─── addActivity ──────────────────────────────────────────────────────────────

export type AddActivityInput = {
  clientId: string
  type: string
  content: string
}

/**
 * Appends a new activity to a client's timeline.
 * Activities are immutable once created — this is by design.
 */
export async function addActivity(
  input: AddActivityInput
): Promise<ActionResult<ActivityRow>> {
  const user = await requireUser()

  const parsed = AddActivitySchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const { clientId, type, content } = parsed.data

  // Verify the client belongs to this user
  const client = await db.client.findFirst({
    where: { id: clientId, ownerId: user.id },
  })
  if (!client) {
    return { success: false, error: 'Client not found' }
  }

  try {
    const activity = await db.activity.create({
      data: {
        ownerId: user.id,
        clientId,
        type,
        content,
      },
    })
    return { success: true, data: activity }
  } catch (err) {
    console.error('[addActivity]', err)
    return {
      success: false,
      error: 'Failed to log activity. Please try again.',
    }
  }
}

// ─── getClientActivities ──────────────────────────────────────────────────────

/**
 * Returns activities for a client in reverse chronological order (newest first).
 * Scoped to the current user — even though clientId is provided, we always
 * also check ownerId to prevent cross-tenant leakage.
 */
export async function getClientActivities(
  clientId: string
): Promise<ActivityRow[]> {
  const user = await requireUser()

  // Verify client belongs to user before exposing activities
  const client = await db.client.findFirst({
    where: { id: clientId, ownerId: user.id },
  })
  if (!client) return []

  return db.activity.findMany({
    where: { clientId, ownerId: user.id },
    orderBy: { createdAt: 'desc' },
  })
}
