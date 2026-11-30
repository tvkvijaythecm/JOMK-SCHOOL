export const money = value => new Intl.NumberFormat('en-MY', { style: 'currency', currency: 'MYR' }).format(value)
export const points = value => Number(value).toLocaleString('en-MY', { maximumFractionDigits: 2 })
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
const key = 'jomkumpul-school-v1'
const demo = {
  parent: { name: 'Nur Aisyah', email: 'aisyah@example.com', phone: '012-555 0142' },
  wallet: 85,
  children: [
    { id: 'JK-ADAM', name: 'Adam Hakim', school: 'SK Taman Melati', classroom: '4 Bestari', balance: 15 },
    { id: 'JK-SOFIA', name: 'Sofia Hana', school: 'SK Taman Melati', classroom: '2 Cemerlang', balance: 10 },
  ],
  activity: [
    { title: 'Canteen purchase', detail: 'Adam Hakim · Nasi lemak', amount: -4, date: '2026-11-30T02:30:00Z', kind: 'sale' },
    { title: 'Points allocated', detail: 'Sofia Hana', amount: -10, date: '2026-11-29T07:00:00Z', kind: 'allocation' },
    { title: 'Wallet top-up', detail: 'QR payment', amount: 100, date: '2026-11-29T06:55:00Z', kind: 'topup' },
  ],
  sales: [{ id: 'SALE-DEMO', child: 'Adam Hakim', classroom: '4 Bestari', school: 'SK Taman Melati', parent: 'Nur Aisyah', phone: '012-555 0142', items: [{ name: 'Nasi lemak', price: 4, quantity: 1 }], total: 4, date: '2026-11-30T02:30:00Z' }],
  pending: null,
}
export let data = JSON.parse(localStorage.getItem(key)) || structuredClone(demo)
export function update(change) {
  const next = structuredClone(data)
  change(next)
  localStorage.setItem(key, JSON.stringify(next))
  data = next
}
export function log(state, kind, title, detail, amount) {
  state.activity.unshift({ kind, title, detail, amount, date: new Date().toISOString() })
}
export const dateLabel = date => new Intl.DateTimeFormat('en-MY', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' }).format(new Date(date))
export const round = value => Math.round(value * 100) / 100
