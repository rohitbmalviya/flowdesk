'use server'
// ============================================================
// FlowDesk — Client Server Actions
//
// MULTI-TENANCY: every query filters by ownerId = current user.
// Business logic is in this service layer; controllers (pages)
// call these functions and render the result.
// ============================================================

import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { ClientStatus } from '@/generated/prisma/client'
import type { Prisma } from '@/generated/prisma/client'
import type { ActionResult } from '@/lib/auth'

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const ClientStatusSchema = z.enum(['LEAD', 'ACTIVE', 'INACTIVE'])

const CreateClientSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  company: z.string().max(255).optional(),
  email: z.email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(50).optional(),
  status: ClientStatusSchema.optional().default('LEAD'),
  notes: z.string().max(5000).optional(),
})

const UpdateClientSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255).optional(),
  company: z.string().max(255).nullable().optional(),
  email: z.email('Invalid email').nullable().optional().or(z.literal('')),
  phone: z.string().max(50).nullable().optional(),
  status: ClientStatusSchema.optional(),
  notes: z.string().max(5000).nullable().optional(),
})

// ─── Return types ─────────────────────────────────────────────────────────────

export type ClientRow = {
  id: string
  ownerId: string
  name: string
  company: string | null
  email: string | null
  phone: string | null
  status: ClientStatus
  notes: string | null
  createdAt: Date
  updatedAt: Date
}

export type DealRow = {
  id: string
  title: string
  valuePaise: number
  stage: string
  expectedCloseDate: Date | null
  createdAt: Date
  updatedAt: Date
}

export type ActivityRow = {
  id: string
  type: string
  content: string
  createdAt: Date
}

export type ClientDetail = ClientRow & {
  deals: DealRow[]
  activities: ActivityRow[]
}

// ─── getClients ───────────────────────────────────────────────────────────────

export async function getClients(params?: {
  search?: string
  status?: string
}): Promise<ClientRow[]> {
  const user = await requireUser()

  const where: Prisma.ClientWhereInput = {
    ownerId: user.id,
  }

  if (params?.status && params.status !== 'ALL') {
    const parsed = ClientStatusSchema.safeParse(params.status)
    if (parsed.success) {
      where.status = parsed.data
    }
  }

  if (params?.search && params.search.trim()) {
    const term = params.search.trim()
    where.OR = [
      { name: { contains: term } },
      { company: { contains: term } },
      { email: { contains: term } },
    ]
  }

  return db.client.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })
}

// ─── getClientById ────────────────────────────────────────────────────────────

export async function getClientById(
  id: string
): Promise<ClientDetail | null> {
  const user = await requireUser()

  const client = await db.client.findFirst({
    where: { id, ownerId: user.id },
    include: {
      deals: {
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  if (!client) return null

  return client
}

// ─── createClient ─────────────────────────────────────────────────────────────

export type CreateClientInput = {
  name: string
  company?: string
  email?: string
  phone?: string
  status?: string
  notes?: string
}

export async function createClient(
  input: CreateClientInput
): Promise<ActionResult<ClientRow>> {
  const user = await requireUser()

  const parsed = CreateClientSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const { name, company, email, phone, status, notes } = parsed.data

  try {
    const client = await db.client.create({
      data: {
        ownerId: user.id,
        name,
        company: company ?? null,
        email: email || null,
        phone: phone ?? null,
        status,
        notes: notes ?? null,
      },
    })
    return { success: true, data: client }
  } catch (err) {
    console.error('[createClient]', err)
    return { success: false, error: 'Failed to create client. Please try again.' }
  }
}

// ─── updateClient ─────────────────────────────────────────────────────────────

export type UpdateClientInput = {
  name?: string
  company?: string | null
  email?: string | null
  phone?: string | null
  status?: string
  notes?: string | null
}

export async function updateClient(
  id: string,
  input: UpdateClientInput
): Promise<ActionResult<ClientRow>> {
  const user = await requireUser()

  // Verify ownership
  const existing = await db.client.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Client not found' }
  }

  const parsed = UpdateClientSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const data = parsed.data

  // Normalize empty email string to null
  if (data.email === '') data.email = null

  try {
    const client = await db.client.update({
      where: { id },
      data,
    })
    return { success: true, data: client }
  } catch (err) {
    console.error('[updateClient]', err)
    return { success: false, error: 'Failed to update client. Please try again.' }
  }
}

// ─── deleteClient ─────────────────────────────────────────────────────────────

export async function deleteClient(
  id: string
): Promise<ActionResult> {
  const user = await requireUser()

  const existing = await db.client.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Client not found' }
  }

  try {
    await db.client.delete({ where: { id } })
    return { success: true, data: undefined }
  } catch (err) {
    console.error('[deleteClient]', err)
    return { success: false, error: 'Failed to delete client. Please try again.' }
  }
}
