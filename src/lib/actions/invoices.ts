'use server'
// ============================================================
// FlowDesk — Invoice Server Actions
//
// MULTI-TENANCY: every query filters by ownerId = current user.
// Invoice totals are COMPUTED from items (not stored).
// Invoice numbers are generated server-side: MAX(existing) + 1
// per owner workspace, formatted as INV-NNN.
// The @@unique([ownerId, number]) acts as the race-condition net.
// ============================================================

import { z } from 'zod'
import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { InvoiceStatus } from '@/generated/prisma/client'
import type { Prisma } from '@/generated/prisma/client'
import type { ActionResult } from '@/lib/auth'

// ─── Zod schemas ─────────────────────────────────────────────────────────────

const InvoiceStatusSchema = z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE'])

const InvoiceItemInputSchema = z.object({
  description: z.string().min(1, 'Description is required').max(500),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  unitPrice: z.number().int().min(0, 'Unit price must be non-negative'),
})

const CreateInvoiceSchema = z.object({
  clientId: z.string().min(1, 'Client is required'),
  issueDate: z.string().min(1, 'Issue date is required'),
  dueDate: z.string().min(1, 'Due date is required'),
  notes: z.string().max(2000).optional(),
  items: z
    .array(InvoiceItemInputSchema)
    .min(1, 'At least one line item is required'),
})

// ─── Return types ─────────────────────────────────────────────────────────────

export type InvoiceItemRow = {
  id: string
  invoiceId: string
  description: string
  quantity: number
  unitPrice: number
}

export type InvoiceRow = {
  id: string
  ownerId: string
  clientId: string
  number: string
  status: InvoiceStatus
  issueDate: Date
  dueDate: Date
  notes: string | null
  createdAt: Date
  updatedAt: Date
  totalPaise: number // computed: sum(quantity * unitPrice)
  client: {
    id: string
    name: string
    company: string | null
    email: string | null
  }
}

export type InvoiceDetail = InvoiceRow & {
  items: InvoiceItemRow[]
}

// ─── Invoice number generation ────────────────────────────────────────────────

/**
 * Generates the next invoice number for the given owner.
 * Finds the max numeric suffix of existing INV-NNN numbers,
 * then returns the next one formatted as INV-NNN (zero-padded to 3 digits).
 * The @@unique([ownerId, number]) constraint handles the rare race condition.
 */
async function generateInvoiceNumber(ownerId: string): Promise<string> {
  const invoices = await db.invoice.findMany({
    where: { ownerId },
    select: { number: true },
  })

  let maxNum = 0
  for (const inv of invoices) {
    // Match INV-NNN patterns (any number of digits)
    const match = inv.number.match(/^INV-(\d+)$/)
    if (match) {
      const n = parseInt(match[1], 10)
      if (n > maxNum) maxNum = n
    }
  }

  const next = maxNum + 1
  return `INV-${String(next).padStart(3, '0')}`
}

// ─── Compute total from items ─────────────────────────────────────────────────

function computeTotal(
  items: Array<{ quantity: number; unitPrice: number }>
): number {
  return items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0)
}

// ─── getInvoices ──────────────────────────────────────────────────────────────

export async function getInvoices(params?: {
  status?: string
}): Promise<InvoiceRow[]> {
  const user = await requireUser()

  const where: Prisma.InvoiceWhereInput = {
    ownerId: user.id,
  }

  if (params?.status && params.status !== 'ALL') {
    const parsed = InvoiceStatusSchema.safeParse(params.status)
    if (parsed.success) {
      where.status = parsed.data
    }
  }

  const invoices = await db.invoice.findMany({
    where,
    include: {
      client: {
        select: { id: true, name: true, company: true, email: true },
      },
      items: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return invoices.map((inv) => {
    const { items, ...rest } = inv
    return {
      ...rest,
      totalPaise: computeTotal(items),
    }
  })
}

// ─── getInvoiceById ───────────────────────────────────────────────────────────

export async function getInvoiceById(
  id: string
): Promise<InvoiceDetail | null> {
  const user = await requireUser()

  const invoice = await db.invoice.findFirst({
    where: { id, ownerId: user.id },
    include: {
      client: {
        select: { id: true, name: true, company: true, email: true },
      },
      items: true,
    },
  })

  if (!invoice) return null

  return {
    ...invoice,
    totalPaise: computeTotal(invoice.items),
  }
}

// ─── createInvoice ────────────────────────────────────────────────────────────

export type InvoiceItemInput = {
  description: string
  quantity: number
  unitPrice: number
}

export type CreateInvoiceInput = {
  clientId: string
  issueDate: string
  dueDate: string
  notes?: string
  items: InvoiceItemInput[]
}

export async function createInvoice(
  input: CreateInvoiceInput
): Promise<ActionResult<InvoiceDetail>> {
  const user = await requireUser()

  const parsed = CreateInvoiceSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<
      string,
      string[]
    >
    return { success: false, error: 'Validation failed', fieldErrors }
  }

  const { clientId, issueDate, dueDate, notes, items } = parsed.data

  // Verify client belongs to user
  const client = await db.client.findFirst({
    where: { id: clientId, ownerId: user.id },
  })
  if (!client) {
    return { success: false, error: 'Client not found' }
  }

  // Generate invoice number (MAX + 1 for this owner)
  const number = await generateInvoiceNumber(user.id)

  try {
    const invoice = await db.invoice.create({
      data: {
        ownerId: user.id,
        clientId,
        number,
        status: 'DRAFT',
        issueDate: new Date(issueDate),
        dueDate: new Date(dueDate),
        notes: notes ?? null,
        items: {
          create: items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        },
      },
      include: {
        client: {
          select: { id: true, name: true, company: true, email: true },
        },
        items: true,
      },
    })

    return {
      success: true,
      data: {
        ...invoice,
        totalPaise: computeTotal(invoice.items),
      },
    }
  } catch (err: unknown) {
    console.error('[createInvoice]', err)
    // Handle unique constraint violation (race condition on invoice number)
    if (
      err instanceof Error &&
      err.message.includes('Unique constraint')
    ) {
      return {
        success: false,
        error: 'Invoice number conflict — please try again.',
      }
    }
    return { success: false, error: 'Failed to create invoice. Please try again.' }
  }
}

// ─── updateInvoiceStatus ──────────────────────────────────────────────────────

/**
 * Updates the status of an invoice. Enforces ownership.
 * Used by the invoice detail page actions (Mark Sent, Mark Paid, etc.).
 */
export async function updateInvoiceStatus(
  id: string,
  status: string
): Promise<ActionResult<InvoiceDetail>> {
  const user = await requireUser()

  const statusResult = InvoiceStatusSchema.safeParse(status)
  if (!statusResult.success) {
    return { success: false, error: 'Invalid status value' }
  }

  const existing = await db.invoice.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Invoice not found' }
  }

  try {
    const invoice = await db.invoice.update({
      where: { id },
      data: { status: statusResult.data },
      include: {
        client: {
          select: { id: true, name: true, company: true, email: true },
        },
        items: true,
      },
    })
    return {
      success: true,
      data: {
        ...invoice,
        totalPaise: computeTotal(invoice.items),
      },
    }
  } catch (err) {
    console.error('[updateInvoiceStatus]', err)
    return {
      success: false,
      error: 'Failed to update invoice status. Please try again.',
    }
  }
}

// ─── deleteInvoice ────────────────────────────────────────────────────────────

export async function deleteInvoice(id: string): Promise<ActionResult> {
  const user = await requireUser()

  const existing = await db.invoice.findFirst({
    where: { id, ownerId: user.id },
  })
  if (!existing) {
    return { success: false, error: 'Invoice not found' }
  }

  try {
    await db.invoice.delete({ where: { id } })
    return { success: true, data: undefined }
  } catch (err) {
    console.error('[deleteInvoice]', err)
    return {
      success: false,
      error: 'Failed to delete invoice. Please try again.',
    }
  }
}
