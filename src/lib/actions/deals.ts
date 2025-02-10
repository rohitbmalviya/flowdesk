'use server'
// ============================================================
// FlowDesk — Deal / Pipeline Server Actions
//
// MULTI-TENANCY: every query filters by ownerId = current user.
// Pipeline board: deals grouped by DealStage for kanban view.
// ============================================================

import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { DealStage } from '@/generated/prisma/client'
import type { ActionResult } from '@/lib/auth'

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const DealStageSchema = z.enum(['LEAD', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST'])

const CreateDealSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  title: z.string().min(1, 'Title is required').max(255),
  valuePaise: z.number().int().min(0).default(0),
  stage: DealStageSchema.optional().default('LEAD'),
  expectedCloseDate: z.string().datetime().optional().nullable(),
})

const UpdateDealSchema = z.object({
  clientId: z.string().min(1).optional(),
  title: z.string().min(1).max(255).optional(),
  valuePaise: z.number().int().min(0).optional(),
  stage: DealStageSchema.optional(),
  expectedCloseDate: z.string().datetime().nullable().optional(),
})

// ─── Return types ─────────────────────────────────────────────────────────────

export type DealWithClient = {
  id: string
  ownerId: string
  clientId: string
  title: string
  valuePaise: number
  stage: DealStage
  expectedCloseDate: Date | null
  createdAt: Date
  updatedAt: Date
  client: {
    id: string
    name: string
    company: string | null
  }
}

export type PipelineBoard = Record<DealStage, DealWithClient[]>

// ─── getPipeline ──────────────────────────────────────────────────────────────

/**
 * Returns deals grouped by stage for the kanban pipeline board.
 * Each stage key always present (empty array if no deals).
 */
export async function getPipeline(): Promise<PipelineBoard> {
  const user = await requireUser()

  const deals = await db.deal.findMany({
    where: { ownerId: user.id },
    include: {
      client: {
        select: { id: true, name: true, company: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  // Initialize all stages
  const board: PipelineBoard = {
    LEAD: [],
    QUALIFIED: [],
    PROPOSAL: [],
    WON: [],
    LOST: [],
  }

  for (const deal of deals) {
    board[deal.stage].push(deal)
  }

  return board
}

// ─── createDeal ───────────────────────────────────────────────────────────────

export type CreateDealInput = {
  clientId: string
  title: string
  valuePaise?: number
  stage?: string
  expectedCloseDate?: string | null
}

export async function createDeal(
  input: CreateDealInput
): Promise<ActionResult<DealWithClient>> {
  const user = await requireUser()

  const parsed = CreateDealSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const { clientId, title, valuePaise, stage, expectedCloseDate } = parsed.data

  // Verify the client belongs to this user
  const client = await db.client.findFirst({
    where: { id: clientId, ownerId: user.id },
  })
  if (!client) {
    return { success: false, error: 'Client not found' }
  }

  try {
    const deal = await db.deal.create({
      data: {
        ownerId: user.id,
        clientId,
        title,
        valuePaise,
        stage,
        expectedCloseDate: expectedCloseDate ? new Date(expectedCloseDate) : null,
      },
      include: {
        client: { select: { id: true, name: true, company: true } },
      },
    })
    return { success: true, data: deal }
  } catch (err) {
    console.error('[createDeal]', err)
    return { success: false, error: 'Failed to create deal. Please try again.' }
  }
}

// ─── updateDeal ───────────────────────────────────────────────────────────────

export type UpdateDealInput = {
  clientId?: string
  title?: string
  valuePaise?: number
  stage?: string
  expectedCloseDate?: string | null
}

export async function updateDeal(
  id: string,
  input: UpdateDealInput
): Promise<ActionResult<DealWithClient>> {
  const user = await requireUser()

  const existing = await db.deal.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Deal not found' }
  }

  const parsed = UpdateDealSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const { clientId, title, valuePaise, stage, expectedCloseDate } = parsed.data

  // Verify new client belongs to user if provided
  if (clientId) {
    const client = await db.client.findFirst({
      where: { id: clientId, ownerId: user.id },
    })
    if (!client) {
      return { success: false, error: 'Client not found' }
    }
  }

  try {
    const deal = await db.deal.update({
      where: { id },
      data: {
        ...(clientId !== undefined && { clientId }),
        ...(title !== undefined && { title }),
        ...(valuePaise !== undefined && { valuePaise }),
        ...(stage !== undefined && { stage }),
        ...(expectedCloseDate !== undefined && {
          expectedCloseDate:
            expectedCloseDate ? new Date(expectedCloseDate) : null,
        }),
      },
      include: {
        client: { select: { id: true, name: true, company: true } },
      },
    })
    return { success: true, data: deal }
  } catch (err) {
    console.error('[updateDeal]', err)
    return { success: false, error: 'Failed to update deal. Please try again.' }
  }
}

// ─── moveDealStage ────────────────────────────────────────────────────────────

/**
 * Moves a deal to a different pipeline stage.
 * Used by the kanban board when user drags or uses the stage selector.
 */
export async function moveDealStage(
  dealId: string,
  stage: string
): Promise<ActionResult<DealWithClient>> {
  const user = await requireUser()

  const stageResult = DealStageSchema.safeParse(stage)
  if (!stageResult.success) {
    return { success: false, error: 'Invalid stage value' }
  }

  const existing = await db.deal.findFirst({
    where: { id: dealId, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Deal not found' }
  }

  try {
    const deal = await db.deal.update({
      where: { id: dealId },
      data: { stage: stageResult.data },
      include: {
        client: { select: { id: true, name: true, company: true } },
      },
    })
    return { success: true, data: deal }
  } catch (err) {
    console.error('[moveDealStage]', err)
    return { success: false, error: 'Failed to move deal. Please try again.' }
  }
}

// ─── deleteDeal ───────────────────────────────────────────────────────────────

export async function deleteDeal(id: string): Promise<ActionResult> {
  const user = await requireUser()

  const existing = await db.deal.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Deal not found' }
  }

  try {
    await db.deal.delete({ where: { id } })
    return { success: true, data: undefined }
  } catch (err) {
    console.error('[deleteDeal]', err)
    return { success: false, error: 'Failed to delete deal. Please try again.' }
  }
}
