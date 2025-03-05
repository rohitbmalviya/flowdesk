// ============================================================
// FlowDesk — Database Seed
//
// Run: pnpm db:seed
//
// Creates:
//   1 demo user
//   8 clients (across LEAD / ACTIVE / INACTIVE statuses)
//  12 deals  (spread across all 5 stages with varied valuePaise)
//  25 activities (NOTE, CALL, EMAIL, MEETING — realistic content)
//   8 invoices (across DRAFT/SENT/PAID/OVERDUE with 2-4 line items each)
//
// Demo credentials:
//   email:    demo@flowdesk.app
//   password: FlowDesk2025!
// ============================================================

import 'dotenv/config'
import path from 'node:path'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient } from '../src/generated/prisma/client'
import bcrypt from 'bcryptjs'

// ── Build absolute SQLite URL (mirrors src/lib/db.ts) ──────────────────────

function buildLibSQLUrl(): string {
  const raw = process.env.DATABASE_URL ?? 'file:./prisma/dev.db'
  if (!raw.startsWith('file:')) return raw
  const filePart = raw.slice('file:'.length)
  const absPath = path.isAbsolute(filePart)
    ? filePart
    : path.resolve(process.cwd(), filePart)
  return `file:${absPath}`
}

const adapter = new PrismaLibSql({ url: buildLibSQLUrl() })
const db = new PrismaClient({ adapter, log: ['error'] })

// ── Helpers ────────────────────────────────────────────────────────────────

/** paise from rupees (1 INR = 100 paise) */
const inr = (rupees: number) => Math.round(rupees * 100)

/** ISO date string n days from today */
function daysFromNow(n: number): Date {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return d
}

/** ISO date string n days before today */
function daysAgo(n: number): Date {
  return daysFromNow(-n)
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('Seeding FlowDesk database…')

  // ── 1. Wipe existing seed data (idempotent re-runs) ──────────────────────
  // Order matters: leaf tables first to satisfy FK constraints.
  await db.invoiceItem.deleteMany()
  await db.invoice.deleteMany()
  await db.activity.deleteMany()
  await db.deal.deleteMany()
  await db.client.deleteMany()
  await db.user.deleteMany()

  // ── 2. Demo User ─────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash('FlowDesk2025!', 12)

  const user = await db.user.create({
    data: {
      email: 'demo@flowdesk.app',
      passwordHash,
      name: 'Alex Rivera',
      company: 'Rivera Consulting',
    },
  })

  console.log(`  Created user: ${user.email}`)

  // ── 3. Clients ────────────────────────────────────────────────────────────
  // 8 clients: 3 ACTIVE, 3 LEAD, 2 INACTIVE
  const [
    acme,
    brightwave,
    crestTech,
    deltaForge,
    elevate,
    fostera,
    groveMedia,
    horizonAI,
  ] = await Promise.all([
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Priya Nair',
        company: 'Acme Corp',
        email: 'priya.nair@acmecorp.com',
        phone: '+91 98201 11234',
        status: 'ACTIVE',
        notes: 'Key account — handles all procurement decisions. Prefers email communication.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'James Whitfield',
        company: 'Brightwave Digital',
        email: 'james@brightwave.io',
        phone: '+91 98765 44321',
        status: 'ACTIVE',
        notes: 'Fast-growing startup. Budget flexible if ROI is clear.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Sunita Patel',
        company: 'CrestTech Solutions',
        email: 'sunita.patel@cresttech.in',
        phone: '+91 91234 56789',
        status: 'ACTIVE',
        notes: 'Long-term client since 2023. Reliable payer, pays within 15 days.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Marco Esposito',
        company: 'DeltaForge Manufacturing',
        email: 'marco.e@deltaforge.com',
        phone: '+91 99001 77654',
        status: 'LEAD',
        notes: 'Met at SaaS Summit 2025. Interested in process automation consulting.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Fatima Al-Hassan',
        company: 'Elevate Health',
        email: 'fatima@elevatehealth.co',
        phone: '+91 70012 88901',
        status: 'LEAD',
        notes: 'Referral from CrestTech. Healthcare domain — compliance requirements are strict.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Rohan Mehta',
        company: 'Fostera Ventures',
        email: 'rohan.mehta@fostera.vc',
        phone: '+91 88007 33412',
        status: 'LEAD',
        notes: 'VC contact who needs financial dashboard consulting for portfolio companies.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'Clara Jensen',
        company: 'Grove Media',
        email: 'clara@grovemedia.dk',
        phone: '+45 2312 4567',
        status: 'INACTIVE',
        notes: 'Project concluded in Q3 2024. May return for Phase 2 expansion.',
      },
    }),
    db.client.create({
      data: {
        ownerId: user.id,
        name: 'David Okonkwo',
        company: 'Horizon AI Labs',
        email: 'david.o@horizonai.ng',
        phone: '+234 802 345 6789',
        status: 'INACTIVE',
        notes: 'Paused engagement pending Series A fundraising close.',
      },
    }),
  ])

  console.log(`  Created 8 clients`)

  // ── 4. Deals ──────────────────────────────────────────────────────────────
  // 12 deals spread across all 5 stages with varied valuePaise
  const deals = await Promise.all([
    // LEAD stage (2 deals)
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: deltaForge.id,
        title: 'Process Automation Audit',
        valuePaise: inr(185000),
        stage: 'LEAD',
        expectedCloseDate: daysFromNow(45),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: fostera.id,
        title: 'Portfolio Dashboard MVP',
        valuePaise: inr(320000),
        stage: 'LEAD',
        expectedCloseDate: daysFromNow(60),
      },
    }),

    // QUALIFIED stage (2 deals)
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: elevate.id,
        title: 'Compliance Workflow System',
        valuePaise: inr(475000),
        stage: 'QUALIFIED',
        expectedCloseDate: daysFromNow(30),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        title: 'Analytics Platform Integration',
        valuePaise: inr(250000),
        stage: 'QUALIFIED',
        expectedCloseDate: daysFromNow(21),
      },
    }),

    // PROPOSAL stage (3 deals)
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        title: 'ERP Data Migration & Cleanup',
        valuePaise: inr(620000),
        stage: 'PROPOSAL',
        expectedCloseDate: daysFromNow(14),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        title: 'Customer Portal Phase 2',
        valuePaise: inr(390000),
        stage: 'PROPOSAL',
        expectedCloseDate: daysFromNow(10),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        title: 'Brand Strategy Consulting',
        valuePaise: inr(150000),
        stage: 'PROPOSAL',
        expectedCloseDate: daysFromNow(7),
      },
    }),

    // WON stage (3 deals)
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        title: 'Customer Portal Phase 1',
        valuePaise: inr(340000),
        stage: 'WON',
        expectedCloseDate: daysAgo(15),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        title: 'Q3 Data Reporting Suite',
        valuePaise: inr(215000),
        stage: 'WON',
        expectedCloseDate: daysAgo(30),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: groveMedia.id,
        title: 'Content Management System',
        valuePaise: inr(280000),
        stage: 'WON',
        expectedCloseDate: daysAgo(90),
      },
    }),

    // LOST stage (2 deals)
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: horizonAI.id,
        title: 'AI Infrastructure Audit',
        valuePaise: inr(500000),
        stage: 'LOST',
        expectedCloseDate: daysAgo(45),
      },
    }),
    db.deal.create({
      data: {
        ownerId: user.id,
        clientId: deltaForge.id,
        title: 'Legacy System Migration',
        valuePaise: inr(750000),
        stage: 'LOST',
        expectedCloseDate: daysAgo(60),
      },
    }),
  ])

  console.log(`  Created ${deals.length} deals`)

  // ── 5. Activities ─────────────────────────────────────────────────────────
  // 25 activities of mixed types with realistic, specific content
  // Heavy on acme and crestTech so AI summary has rich material
  const activities = await Promise.all([
    // ── Acme Corp activities (7 entries) ──────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'MEETING',
        content:
          'Kickoff call with Priya and the Acme procurement team. Discussed the ERP migration scope — they are running SAP R/3 and want to move transactional data to a new cloud ERP by Q1 next year. Their main pain point is duplicated customer records (~18% of 200k rows). Agreed on a phased approach: audit → dedup → migrate. Priya confirmed a budget ceiling of ₹6.5L.',
        createdAt: daysAgo(62),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'EMAIL',
        content:
          'Sent the Data Audit Framework document (v1.0) covering duplicate detection methodology, data profiling scripts, and a sample migration runbook. Priya acknowledged receipt and forwarded it to their IT lead, Vikram Sinha.',
        createdAt: daysAgo(55),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'CALL',
        content:
          'Follow-up call with Priya — 25 minutes. Vikram has reviewed the framework and has concerns about the dedup algorithm handling Hindi/English name variants. Agreed to add a fuzzy-match pass using phonetic encoding. Priya asked for a revised timeline by next Friday.',
        createdAt: daysAgo(48),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'NOTE',
        content:
          'Vikram Sinha is the internal technical champion. He prefers Slack for quick questions — added him to the project Slack channel. Note: Acme\'s IT freeze is Dec 15–Jan 10, so the migration window must land before Dec 12 or after Jan 13.',
        createdAt: daysAgo(47),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'EMAIL',
        content:
          'Sent the formal proposal for "ERP Data Migration & Cleanup" — ₹6.2L fixed price over 3 milestones: (1) audit & dedup ₹1.8L, (2) test migration ₹2.2L, (3) production cutover ₹2.2L. Payment 30-day net on each milestone. Included SLA for data integrity: <0.1% record loss.',
        createdAt: daysAgo(20),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'CALL',
        content:
          'Priya called to discuss the proposal. Wants to reduce milestone 1 price by ₹20k. Counter-offered: keep price but extend dedup coverage to include phone number dedup at no extra cost. She seemed receptive — said she would discuss with finance and revert by EOW.',
        createdAt: daysAgo(12),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'MEETING',
        content:
          'Presentation of revised proposal to Priya and CFO Ravi Menon. Walked through the ROI calculation: dedup will reduce storage costs ~22% and improve marketing deliverability. CFO raised a question about data residency — confirmed all processing is on-prem. Ravi gave a verbal positive signal; formal sign-off expected next week.',
        createdAt: daysAgo(5),
      },
    }),

    // ── CrestTech activities (6 entries) ──────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'MEETING',
        content:
          'Phase 1 retrospective with Sunita and her dev lead Arjun. Customer Portal Phase 1 delivered on time and under budget by ₹12k. Users reported 40% reduction in support tickets after self-service portal launch. Discussed Phase 2 scope: adding an invoice portal and document upload feature.',
        createdAt: daysAgo(40),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'EMAIL',
        content:
          'Sent Phase 2 scoping questionnaire covering: expected document types (PDFs, Excel), max file size, retention policy, user role requirements, and integration needs (they use Zoho CRM). Sunita responded within a day — they expect ~500 document uploads/month and need role-based access (admin, manager, viewer).',
        createdAt: daysAgo(35),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'NOTE',
        content:
          'CrestTech has a Zoho CRM integration requirement for Phase 2 — need to research Zoho API webhooks for contact sync. Sunita mentioned their Zoho license is Professional tier. Budget for Phase 2 pre-approved at ₹4L internally.',
        createdAt: daysAgo(32),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'CALL',
        content:
          'Technical scoping call with Arjun (35 min). Decided on Next.js + S3-compatible storage (they have MinIO on-prem). Arjun will expose a staging Zoho sandbox for integration testing. Agreed on 8-week delivery timeline. Arjun requested weekly async standups over Slack.',
        createdAt: daysAgo(25),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'EMAIL',
        content:
          'Sent Phase 2 proposal — ₹3.9L covering: document portal (₹1.6L), invoice self-service (₹1.4L), Zoho sync (₹0.9L). Milestones tied to feature delivery. Sunita reviewed and approved without changes — a testament to the trust built in Phase 1. PO expected this week.',
        createdAt: daysAgo(10),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: crestTech.id,
        type: 'NOTE',
        content:
          'PO #CST-2025-118 received for Phase 2. Work starts Monday. Sunita mentioned she will refer us to two colleagues at their parent company — Infra Holdings — who need similar portals.',
      },
    }),

    // ── Brightwave activities (4 entries) ──────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        type: 'MEETING',
        content:
          'Intro meeting with James and Head of Growth, Sophie Clarke. Brightwave wants to unify data from Google Analytics, Mixpanel, and their Postgres event store into a single analytics dashboard. James emphasized speed — they want an MVP in 6 weeks. Discussed using Metabase or a custom React dashboard.',
        createdAt: daysAgo(28),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        type: 'CALL',
        content:
          'Call with Sophie to narrow the analytics scope. She wants five KPI widgets for the MVP: DAU/MAU, funnel conversion, revenue MoM, top acquisition channels, and feature adoption heatmap. Decided against Metabase — custom React with Recharts to match their brand. Sophie needs a staging demo by week 4.',
        createdAt: daysAgo(21),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        type: 'EMAIL',
        content:
          'Sent the analytics integration proposal for ₹2.5L with a 6-week timeline. Also attached a separate proposal for the Brand Strategy engagement (₹1.5L, 4 weeks) since James asked for a quote after our last call. James responded that the analytics deal is very likely; will loop in CFO for brand strategy.',
        createdAt: daysAgo(14),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: brightwave.id,
        type: 'NOTE',
        content:
          'James confirmed verbally that analytics deal is moving forward — waiting for CFO approval on brand strategy (lower priority). Analytics contract to be signed this week. Note: Brightwave pays via wire transfer, 30-day net.',
        createdAt: daysAgo(7),
      },
    }),

    // ── DeltaForge (lead — 2 entries) ──────────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: deltaForge.id,
        type: 'MEETING',
        content:
          'First meeting with Marco at SaaS Summit booth. DeltaForge manufactures industrial parts; their production scheduling is still managed in Excel and they lose ~8 hours/week to manual cross-checks. Marco is evaluating automation consulting vendors. Sent him our case study deck post-meeting.',
        createdAt: daysAgo(21),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: deltaForge.id,
        type: 'EMAIL',
        content:
          'Sent discovery questionnaire: current ERP system (they use SAP B1), team size, volume of production orders/month (~3,000), and specific pain points. Marco responded promptly — main bottleneck is inter-department sign-off on change orders, currently done via email chains. Looks like a good fit for a workflow automation layer.',
        createdAt: daysAgo(14),
      },
    }),

    // ── Fostera (lead — 1 entry) ───────────────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: fostera.id,
        type: 'CALL',
        content:
          'Introductory call with Rohan from Fostera Ventures (30 min). They have 12 portfolio companies and currently track KPIs in scattered Google Sheets. Rohan wants a unified investor dashboard pulling metrics from each portfolio company\'s systems via API. Initial budget discussion: ₹3–4L for the MVP. Will need NDAs before accessing portfolio company data.',
        createdAt: daysAgo(10),
      },
    }),

    // ── Elevate Health (lead — 2 entries) ──────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: elevate.id,
        type: 'NOTE',
        content:
          'Fatima was referred by Sunita at CrestTech. Elevate Health runs outpatient clinics and needs a patient workflow compliance system — appointment tracking, consent form management, and HIPAA-adjacent audit logging. They are evaluating 3 vendors. Our differentiator: prior healthcare portal work for MediBook.',
        createdAt: daysAgo(18),
      },
    }),
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: elevate.id,
        type: 'MEETING',
        content:
          'Discovery call with Fatima and their compliance officer, Dr. Anwar Hossain (45 min). Detailed requirements: appointment workflow (5 steps, approval gates), consent forms with digital signature (DocuSign API), and a 7-year audit log with field-level change tracking. They want a PoC in 3 weeks before committing. Agreed to deliver a simple prototype of the audit log module.',
        createdAt: daysAgo(10),
      },
    }),

    // ── Grove Media (inactive — 1 entry) ───────────────────────────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: groveMedia.id,
        type: 'NOTE',
        content:
          'Project closure note: CMS delivered and signed off by Clara on Aug 14 2024. All deliverables met. Final invoice INV-005 paid promptly. Clara mentioned potential Phase 2 (e-commerce integration) pending board approval for 2025 expansion budget. Keeping warm — send a check-in email in Q1 2026.',
        createdAt: daysAgo(120),
      },
    }),

    // ── Additional Acme entry to enrich AI summary material ───────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: acme.id,
        type: 'NOTE',
        content:
          'Internal note: Ravi Menon (CFO) is data-security focused — highlighted SOC 2 compliance in his questions. If we include a brief compliance posture statement in the final contract cover letter it will likely accelerate sign-off. Also: Priya has an upcoming leave Oct 3–14; all communications should route through Vikram during that window. Target contract signature by Sep 30.',
        createdAt: daysAgo(4),
      },
    }),

    // ── Additional Elevate entry to enrich AI summary material ────────────
    db.activity.create({
      data: {
        ownerId: user.id,
        clientId: elevate.id,
        type: 'EMAIL',
        content:
          'Sent the PoC audit log prototype to Dr. Anwar Hossain for review. The prototype demonstrates field-level change tracking with before/after snapshots stored in an immutable append-only log table, a 7-year retention policy enforced via a pg_cron job, and a simple admin UI to query the audit trail. Requested a review meeting within the week. Also attached an updated proposal with DocuSign integration scoped as Phase 2 to de-risk the initial contract.',
        createdAt: daysAgo(6),
      },
    }),
  ])

  console.log(`  Created ${activities.length} activities`)

  // ── 6. Invoices + InvoiceItems ────────────────────────────────────────────
  // 8 invoices across DRAFT / SENT / PAID / OVERDUE with 2-4 items each

  // Helper: create invoice + items in one step
  async function createInvoice(data: {
    clientId: string
    number: string
    status: 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE'
    issueDate: Date
    dueDate: Date
    notes?: string
    items: Array<{ description: string; quantity: number; unitPrice: number }>
  }) {
    return db.invoice.create({
      data: {
        ownerId: user.id,
        clientId: data.clientId,
        number: data.number,
        status: data.status,
        issueDate: data.issueDate,
        dueDate: data.dueDate,
        notes: data.notes,
        items: {
          create: data.items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
          })),
        },
      },
      include: { items: true },
    })
  }

  const invoices = await Promise.all([
    // INV-001 — CrestTech Phase 1 Milestone 1 — PAID
    createInvoice({
      clientId: crestTech.id,
      number: 'INV-001',
      status: 'PAID',
      issueDate: daysAgo(120),
      dueDate: daysAgo(90),
      notes: 'Customer Portal Phase 1 — Milestone 1: Discovery & Design',
      items: [
        { description: 'UX Research & Wireframes', quantity: 1, unitPrice: inr(45000) },
        { description: 'Technical Architecture Document', quantity: 1, unitPrice: inr(25000) },
        { description: 'Project Management (8 weeks)', quantity: 8, unitPrice: inr(5000) },
      ],
    }),

    // INV-002 — CrestTech Phase 1 Milestone 2 — PAID
    createInvoice({
      clientId: crestTech.id,
      number: 'INV-002',
      status: 'PAID',
      issueDate: daysAgo(80),
      dueDate: daysAgo(50),
      notes: 'Customer Portal Phase 1 — Milestone 2: Development',
      items: [
        { description: 'Frontend Development (React/Next.js)', quantity: 1, unitPrice: inr(110000) },
        { description: 'Backend API Development', quantity: 1, unitPrice: inr(95000) },
        { description: 'QA & Testing', quantity: 1, unitPrice: inr(35000) },
      ],
    }),

    // INV-003 — Acme Q3 Reporting Suite — PAID
    createInvoice({
      clientId: acme.id,
      number: 'INV-003',
      status: 'PAID',
      issueDate: daysAgo(60),
      dueDate: daysAgo(30),
      notes: 'Q3 Data Reporting Suite — full project delivery',
      items: [
        { description: 'Data Pipeline Setup (ETL)', quantity: 1, unitPrice: inr(75000) },
        { description: 'Dashboard Development (5 views)', quantity: 5, unitPrice: inr(18000) },
        { description: 'User Training Session', quantity: 2, unitPrice: inr(12000) },
        { description: 'Documentation & Handover', quantity: 1, unitPrice: inr(20000) },
      ],
    }),

    // INV-004 — Grove Media CMS — PAID
    createInvoice({
      clientId: groveMedia.id,
      number: 'INV-004',
      status: 'PAID',
      issueDate: daysAgo(130),
      dueDate: daysAgo(100),
      notes: 'Content Management System — final delivery',
      items: [
        { description: 'CMS Development (Headless WordPress)', quantity: 1, unitPrice: inr(120000) },
        { description: 'Content Migration (200 articles)', quantity: 200, unitPrice: inr(250) },
        { description: 'Admin Training & Documentation', quantity: 1, unitPrice: inr(15000) },
      ],
    }),

    // INV-005 — Brightwave Analytics — SENT (awaiting payment)
    createInvoice({
      clientId: brightwave.id,
      number: 'INV-005',
      status: 'SENT',
      issueDate: daysAgo(20),
      dueDate: daysFromNow(10),
      notes: 'Analytics Platform Integration — Milestone 1: Data connectors & API layer',
      items: [
        { description: 'Google Analytics & Mixpanel Connector', quantity: 1, unitPrice: inr(55000) },
        { description: 'Postgres Event Store Integration', quantity: 1, unitPrice: inr(45000) },
        { description: 'API Design & Documentation', quantity: 1, unitPrice: inr(25000) },
      ],
    }),

    // INV-006 — Acme ERP Audit — SENT (awaiting signature + deposit)
    createInvoice({
      clientId: acme.id,
      number: 'INV-006',
      status: 'SENT',
      issueDate: daysAgo(10),
      dueDate: daysFromNow(20),
      notes: 'ERP Data Migration — Milestone 1 deposit (50% of ₹1.8L)',
      items: [
        { description: 'Data Audit & Profiling (50% deposit)', quantity: 1, unitPrice: inr(90000) },
      ],
    }),

    // INV-007 — Elevate Health PoC — OVERDUE
    createInvoice({
      clientId: elevate.id,
      number: 'INV-007',
      status: 'OVERDUE',
      issueDate: daysAgo(50),
      dueDate: daysAgo(20),
      notes: 'Compliance Workflow PoC — audit log module prototype. Payment overdue — follow up.',
      items: [
        { description: 'Audit Log Module Prototype (PoC)', quantity: 1, unitPrice: inr(35000) },
        { description: 'PoC Review Meeting & Report', quantity: 1, unitPrice: inr(12000) },
      ],
    }),

    // INV-008 — CrestTech Phase 2 — DRAFT
    createInvoice({
      clientId: crestTech.id,
      number: 'INV-008',
      status: 'DRAFT',
      issueDate: new Date(),
      dueDate: daysFromNow(30),
      notes: 'Customer Portal Phase 2 — Milestone 1: Document Portal',
      items: [
        { description: 'Document Upload & Storage Module', quantity: 1, unitPrice: inr(80000) },
        { description: 'Role-Based Access Control (RBAC)', quantity: 1, unitPrice: inr(45000) },
        { description: 'MinIO Storage Integration', quantity: 1, unitPrice: inr(20000) },
        { description: 'UI Components & Design System Integration', quantity: 1, unitPrice: inr(15000) },
      ],
    }),
  ])

  console.log(`  Created ${invoices.length} invoices`)

  // ── 7. Verification counts ────────────────────────────────────────────────
  const [
    userCount,
    clientCount,
    dealCount,
    activityCount,
    invoiceCount,
    invoiceItemCount,
  ] = await Promise.all([
    db.user.count(),
    db.client.count(),
    db.deal.count(),
    db.activity.count(),
    db.invoice.count(),
    db.invoiceItem.count(),
  ])

  console.log('\nSeed complete. Verification counts:')
  console.log(`  Users:         ${userCount}`)
  console.log(`  Clients:       ${clientCount}`)
  console.log(`  Deals:         ${dealCount}`)
  console.log(`  Activities:    ${activityCount}`)
  console.log(`  Invoices:      ${invoiceCount}`)
  console.log(`  Invoice Items: ${invoiceItemCount}`)
  console.log('\nDemo credentials:')
  console.log('  Email:    demo@flowdesk.app')
  console.log('  Password: FlowDesk2025!')

  // Counts check — alert if anything is zero
  const allNonZero = [userCount, clientCount, dealCount, activityCount, invoiceCount, invoiceItemCount]
    .every((n) => n > 0)
  if (!allNonZero) {
    throw new Error('One or more tables have zero rows — seed incomplete.')
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
