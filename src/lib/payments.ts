// ============================================================
// FlowDesk — Money formatting helper
//
// Money is stored as Int in paise (100 paise = 1 INR).
// Display all monetary values through formatPaise().
// ============================================================

/**
 * Formats paise as a human-readable rupee string.
 * e.g. 150000 → "₹1,500"
 */
export function formatPaise(paise: number): string {
  const rupees = paise / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rupees)
}
