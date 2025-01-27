'use server'
// ============================================================
// FlowDesk — Dashboard Server Actions
//
// MULTI-TENANCY: every query filters by ownerId = current user.
// All monetary values returned in paise (Int).
// ============================================================

import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'

// ─── Return types ─────────────────────────────────────────────────────────────

export type DashboardStats = {
  clientCount: number
  openPipelineValuePaise: number   // sum of valuePaise where stage NOT IN (WON, LOST)
  wonThisMonthPaise: number        // sum of valuePaise for WON deals this calendar month
  outstandingInvoicesPaise: number // sum of totals for SENT + OVERDUE invoices
}

export type RevenueSeriesPoint = {
  label: string       // e.g. "Jan", "Feb" or stage name
  valuePaise: number
}

export type RecentActivityItem = {
  id: string
  type: string
  content: string
  createdAt: Date
  client: {
    id: string
    name: string
  }
}

// ─── getDashboardStats ────────────────────────────────────────────────────────

export async function getDashboardStats(): Promise<DashboardStats> {
  const user = await requireUser()

  // 1. Client count
  const clientCount = await db.client.count({
    where: { ownerId: user.id },
  })

  // 2. Open pipeline value (LEAD, QUALIFIED, PROPOSAL — exclude WON/LOST)
  const openDeals = await db.deal.findMany({
    where: {
      ownerId: user.id,
      stage: { notIn: ['WON', 'LOST'] },
    },
    select: { valuePaise: true },
  })
  const openPipelineValuePaise = openDeals.reduce(
    (sum, d) => sum + d.valuePaise,
    0
  )

  // 3. Won this month
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999)

  const wonThisMonth = await db.deal.findMany({
    where: {
      ownerId: user.id,
      stage: 'WON',
      updatedAt: { gte: monthStart, lte: monthEnd },
    },
    select: { valuePaise: true },
  })
  const wonThisMonthPaise = wonThisMonth.reduce(
    (sum, d) => sum + d.valuePaise,
    0
  )

  // 4. Outstanding invoices (SENT + OVERDUE) — must load items to compute totals
  const outstandingInvoices = await db.invoice.findMany({
    where: {
      ownerId: user.id,
      status: { in: ['SENT', 'OVERDUE'] },
    },
    include: { items: { select: { quantity: true, unitPrice: true } } },
  })
  const outstandingInvoicesPaise = outstandingInvoices.reduce((sum, inv) => {
    const total = inv.items.reduce(
      (s, item) => s + item.quantity * item.unitPrice,
      0
    )
    return sum + total
  }, 0)

  return {
    clientCount,
    openPipelineValuePaise,
    wonThisMonthPaise,
    outstandingInvoicesPaise,
  }
}

// ─── getRevenueOrPipelineSeries ───────────────────────────────────────────────

/**
 * Returns won deal value grouped by month for the last 6 months.
 * Suitable for a recharts BarChart / LineChart on the dashboard.
 * Labels are short month names: "Jan", "Feb", etc.
 */
export async function getRevenueOrPipelineSeries(): Promise<
  RevenueSeriesPoint[]
> {
  const user = await requireUser()

  // Build 6 month buckets (current month + 5 prior)
  const now = new Date()
  const buckets: Array<{
    label: string
    year: number
    month: number // 0-based
    start: Date
    end: Date
  }> = []

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    buckets.push({
      label: d.toLocaleString('en-US', { month: 'short' }),
      year: d.getFullYear(),
      month: d.getMonth(),
      start: new Date(d.getFullYear(), d.getMonth(), 1),
      end: new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999),
    })
  }

  // Fetch all WON deals with an updatedAt in our range
  const rangeStart = buckets[0].start
  const rangeEnd = buckets[buckets.length - 1].end

  const wonDeals = await db.deal.findMany({
    where: {
      ownerId: user.id,
      stage: 'WON',
      updatedAt: { gte: rangeStart, lte: rangeEnd },
    },
    select: { valuePaise: true, updatedAt: true },
  })

  // Aggregate into buckets
  const series: RevenueSeriesPoint[] = buckets.map((bucket) => {
    const valuePaise = wonDeals
      .filter((d) => {
        const ud = d.updatedAt
        return ud >= bucket.start && ud <= bucket.end
      })
      .reduce((sum, d) => sum + d.valuePaise, 0)
    return { label: bucket.label, valuePaise }
  })

  return series
}

// ─── getRecentActivity ────────────────────────────────────────────────────────

/**
 * Returns the most recent activities across all clients for this user.
 * Used for the dashboard activity feed.
 */
export async function getRecentActivity(
  limit = 10
): Promise<RecentActivityItem[]> {
  const user = await requireUser()

  const activities = await db.activity.findMany({
    where: { ownerId: user.id },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      client: { select: { id: true, name: true } },
    },
  })

  return activities.map((a) => ({
    id: a.id,
    type: a.type,
    content: a.content,
    createdAt: a.createdAt,
    client: a.client,
  }))
}
