'use server'
// ============================================================
// FlowDesk — AI Feature (Google Gemini via REST API)
//
// Two actions:
//   summarizeClientActivity(clientId)  → concise summary of client history
//   draftFollowUpEmail(clientId, goal?) → professional follow-up email draft
//
// GRACEFUL FALLBACK:
//   If GEMINI_API_KEY is missing/empty OR the API call fails,
//   we return a templated response built from REAL client data
//   with { demoMode: true }. The app is fully functional with no key.
//
// SECURITY:
//   Both functions verify the client belongs to the current user
//   before loading data or calling the API.
//   The API key is never sent to the client.
//
// SERVER-ONLY: this file uses 'use server' and must never be
//   imported into client components directly.
// ============================================================

import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { formatPaise } from '@/lib/payments'

// ─── Return types ─────────────────────────────────────────────────────────────

export type AIResult = {
  text: string
  demoMode: boolean
}

// ─── Gemini call (lazy; missing key just returns null → demo fallback) ────────

// Override with GEMINI_MODEL in .env if this model is ever retired
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash'

/**
 * Calls Google Gemini. Returns the generated text, or null when no key is set
 * or the request fails (the caller then falls back to a demo-mode template).
 */
async function callGemini(
  systemPrompt: string,
  userPrompt: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey || apiKey.trim() === '') return null

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey.trim()}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          // thinkingBudget: 0 keeps fast models from spending the token budget
          // on hidden reasoning so the full budget goes to the visible answer.
          generationConfig: {
            maxOutputTokens: 1200,
            temperature: 0.7,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
      }
    )

    if (!res.ok) {
      console.error('[gemini] HTTP', res.status, (await res.text()).slice(0, 300))
      return null
    }

    const data = await res.json()
    const text: string = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text ?? '')
      .join('')
      .trim()

    return text || null
  } catch (err) {
    console.error('[gemini] request error:', err)
    return null
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Loads full client context scoped to the current user. */
async function loadClientContext(clientId: string, userId: string) {
  return db.client.findFirst({
    where: { id: clientId, ownerId: userId },
    include: {
      deals: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      activities: {
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
    },
  })
}

/** Formats a date for use in prompts. */
function fmtDate(d: Date): string {
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// ─── summarizeClientActivity ──────────────────────────────────────────────────

/**
 * Summarizes a client's activity history using Gemini.
 * Falls back to a structured template if the API key is missing or the call fails.
 */
export async function summarizeClientActivity(
  clientId: string
): Promise<AIResult> {
  const user = await requireUser()

  const client = await loadClientContext(clientId, user.id)
  if (!client) {
    return {
      text: 'Client not found.',
      demoMode: true,
    }
  }

  // Build context string for the prompt
  const dealsSummary =
    client.deals.length > 0
      ? client.deals
          .map(
            (d) =>
              `• ${d.title} — ${formatPaise(d.valuePaise)} [${d.stage}]` +
              (d.expectedCloseDate
                ? ` (close: ${fmtDate(d.expectedCloseDate)})`
                : '')
          )
          .join('\n')
      : 'No deals on record.'

  const activitiesSummary =
    client.activities.length > 0
      ? client.activities
          .map(
            (a) =>
              `[${fmtDate(a.createdAt)}] ${a.type}: ${a.content.slice(0, 300)}${a.content.length > 300 ? '…' : ''}`
          )
          .join('\n')
      : 'No activities recorded.'

  const systemPrompt =
    'You are a CRM assistant helping a sales professional understand their client relationships. ' +
    'Provide clear, concise summaries based on the data provided. ' +
    'Be factual and professional. Do not invent information not present in the data.'

  const userPrompt = `
Client Profile:
Name: ${client.name}
Company: ${client.company ?? 'N/A'}
Email: ${client.email ?? 'N/A'}
Status: ${client.status}

Deals (most recent first):
${dealsSummary}

Activity Timeline (most recent first):
${activitiesSummary}

Please provide a concise 2-4 paragraph summary of this client relationship. Cover:
1. Who they are and their current status
2. Key deals and pipeline activity
3. Recent interactions and communication patterns
4. Any notable trends or next steps suggested by the data
Keep the summary professional, factual, and actionable.
`.trim()

  const aiText = await callGemini(systemPrompt, userPrompt)
  if (aiText) {
    return { text: aiText, demoMode: false }
  }

  // ── Demo mode fallback ──────────────────────────────────────────────────────
  const wonDeals = client.deals.filter((d) => d.stage === 'WON')
  const openDeals = client.deals.filter(
    (d) => !['WON', 'LOST'].includes(d.stage)
  )
  const lastActivity = client.activities[0]

  const demoText = [
    `**${client.name}** (${client.company ?? 'Individual'}) is currently marked as **${client.status}**.`,
    '',
    `**Pipeline:** ${client.deals.length} total deal(s) — ${openDeals.length} open, ${wonDeals.length} won. ` +
      (openDeals.length > 0
        ? `Open pipeline value: ${formatPaise(openDeals.reduce((s, d) => s + d.valuePaise, 0))}.`
        : 'No open deals at this time.'),
    '',
    `**Recent Activity:** ${client.activities.length} logged interaction(s). ` +
      (lastActivity
        ? `Most recent: ${lastActivity.type} on ${fmtDate(lastActivity.createdAt)} — "${lastActivity.content.slice(0, 150)}${lastActivity.content.length > 150 ? '…' : ''}"`
        : 'No interactions recorded yet.'),
    '',
    '*[Demo mode — add GEMINI_API_KEY to .env for live AI summaries]*',
  ].join('\n')

  return { text: demoText, demoMode: true }
}

// ─── draftFollowUpEmail ───────────────────────────────────────────────────────

/**
 * Drafts a professional follow-up email to a client using Gemini.
 * Falls back to a template if the API key is missing or the call fails.
 *
 * @param clientId - The client to draft the email for
 * @param goal     - Optional goal/context for the follow-up (e.g. "closing the proposal")
 */
export async function draftFollowUpEmail(
  clientId: string,
  goal?: string
): Promise<AIResult> {
  const user = await requireUser()

  const client = await loadClientContext(clientId, user.id)
  if (!client) {
    return {
      text: 'Client not found.',
      demoMode: true,
    }
  }

  const recentActivities = client.activities.slice(0, 5)
  const recentDeals = client.deals.slice(0, 3)

  const activitiesText =
    recentActivities.length > 0
      ? recentActivities
          .map(
            (a) =>
              `- ${a.type} (${fmtDate(a.createdAt)}): ${a.content.slice(0, 200)}${a.content.length > 200 ? '…' : ''}`
          )
          .join('\n')
      : 'No recent activities.'

  const dealsText =
    recentDeals.length > 0
      ? recentDeals
          .map(
            (d) =>
              `- "${d.title}" — ${formatPaise(d.valuePaise)} [${d.stage}]`
          )
          .join('\n')
      : 'No active deals.'

  const goalContext = goal
    ? `The specific goal for this follow-up: ${goal}`
    : 'General relationship nurturing and staying top of mind.'

  const systemPrompt =
    'You are a professional sales relationship manager. ' +
    'Draft concise, personalized follow-up emails that feel genuine, not generic. ' +
    'Reference specific details from the client history when available. ' +
    'Always include a clear subject line on the first line prefixed with "Subject:".'

  const userPrompt = `
Draft a professional follow-up email to this client.

Client: ${client.name} (${client.email ?? 'no email on file'})
Company: ${client.company ?? 'N/A'}
Status: ${client.status}
Sender (me): ${user.name}${user.company ? `, ${user.company}` : ''}

Active Deals:
${dealsText}

Recent Interactions:
${activitiesText}

Goal: ${goalContext}

Write a complete, professional email with subject line.
Keep it concise (3-4 short paragraphs max), warm but professional, and focused on adding value.
Format:
Subject: [subject line]

[email body]
`.trim()

  const aiText = await callGemini(systemPrompt, userPrompt)
  if (aiText) {
    return { text: aiText, demoMode: false }
  }

  // ── Demo mode fallback ──────────────────────────────────────────────────────
  const lastActivity = recentActivities[0]
  const primaryDeal = recentDeals[0]

  const greeting = `Hi ${client.name.split(' ')[0]},`
  const openingRef = lastActivity
    ? `I wanted to follow up on our recent ${lastActivity.type.toLowerCase()} regarding ${primaryDeal ? `the ${primaryDeal.title} project` : 'your account'}.`
    : `I hope this message finds you well. I wanted to reach out and check in on how things are going.`

  const bodyPara = primaryDeal
    ? `We've been making great progress on ${primaryDeal.title} (${formatPaise(primaryDeal.valuePaise)}) and I believe we're well-positioned to move forward. I'd love to schedule some time to discuss next steps and answer any questions you might have.`
    : `Your business is important to us and I'd love to explore how we can continue to support your goals. Do you have time for a brief call this week?`

  const closingPara = goal
    ? `Specifically, I'd like to discuss: ${goal}. Please let me know your availability.`
    : `Please don't hesitate to reach out if there's anything I can help with. I look forward to hearing from you.`

  const demoEmail = [
    `Subject: Follow-up — ${primaryDeal?.title ?? client.company ?? 'Checking In'}`,
    '',
    greeting,
    '',
    openingRef,
    '',
    bodyPara,
    '',
    closingPara,
    '',
    `Best regards,`,
    user.name,
    user.company ?? '',
    '',
    '*[Demo mode — add GEMINI_API_KEY to .env for live AI email drafts]*',
  ]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n')

  return { text: demoEmail, demoMode: true }
}
