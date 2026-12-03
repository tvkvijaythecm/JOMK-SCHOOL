import { locale } from './i18n.js'
export const money = value => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'MYR' }).format(value)
export const points = value => Number(value).toLocaleString(locale(), { maximumFractionDigits: 2 })
export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
export const workspaceStorageKey = 'jomkumpul-school-v1'
const demo = {
  parent: { name: 'Ramesh', email: 'aisyah@example.com', phone: '012-555 0142' },
  wallet: 85,
  children: [
    { id: 'JK-RAJAN', name: 'Saravanan', school: 'SJK Tamil Simpang Lima', classroom: '4 Bestari', balance: 15 },
    { id: 'JK-SOFIA', name: 'Pallavi', school: 'SJK Tamil Simpang Lima', classroom: '2 Cemerlang', balance: 10 },
  ],
  activity: [
    { title: 'Canteen purchase', detail: 'Saravanan · Nasi lemak', amount: -4, date: '2026-11-30T02:30:00Z', kind: 'sale' },
    { title: 'Points allocated', detail: 'Pallavi', amount: -10, date: '2026-11-29T07:00:00Z', kind: 'allocation' },
    { title: 'Wallet top-up', detail: 'QR payment', amount: 100, date: '2026-11-29T06:55:00Z', kind: 'topup' },
  ],
  sales: [{ id: 'SALE-DEMO', child: 'Saravanan', classroom: '4 Bestari', school: 'SJK Tamil Simpang Lima', parent: 'Ramesh', phone: '012-555 0142', items: [{ name: 'Nasi lemak', price: 4, quantity: 1 }], total: 4, date: '2026-11-30T02:30:00Z' }],
  pending: null,
  canteenMenuEnabled: true,
  canteenMenu: [
    { id: 'nasi-lemak', name: 'Nasi lemak', price: 4, category: 'Food', revision: 0 },
    { id: 'fried-noodles', name: 'Fried noodles', price: 4.5, category: 'Food', revision: 0 },
    { id: 'chicken-rice', name: 'Chicken rice', price: 5, category: 'Food', revision: 0 },
    { id: 'sandwich', name: 'Sandwich', price: 3, category: 'Food', revision: 0 },
    { id: 'milo', name: 'Milo', price: 2, category: 'Drinks', revision: 0 },
    { id: 'mineral-water', name: 'Mineral water', price: 1, category: 'Drinks', revision: 0 },
  ],
}
function loadData() {
  const saved = JSON.parse(localStorage.getItem(workspaceStorageKey))
  if (!saved) return structuredClone(demo)
  saved.canteenMenuEnabled ??= demo.canteenMenuEnabled
  saved.canteenMenu ??= structuredClone(demo.canteenMenu)
  for (const item of saved.canteenMenu) {
    item.category ??= demo.canteenMenu.find(entry => entry.id === item.id)?.category ?? 'Food'
  }
  if (saved.parent.name !== 'Nur Aisyah' || saved.parent.email !== demo.parent.email || saved.parent.phone !== demo.parent.phone) return saved

  const previousNames = new Map([['Adam Hakim', 'Saravanan'], ['Sofia Hana', 'Pallavi']])
  const school = name => name === 'SK Taman Melati' ? 'SJK Tamil Simpang Lima' : name
  saved.parent.name = demo.parent.name
  for (const child of saved.children) {
    const index = ['JK-ADAM', 'JK-SOFIA'].indexOf(child.id)
    if (index === -1) continue
    const replacement = demo.children[index]
    child.id = replacement.id
    child.name = previousNames.get(child.name) ?? child.name
    child.school = school(child.school)
  }
  for (const sale of saved.sales) {
    if (sale.parent !== 'Nur Aisyah' || sale.phone !== demo.parent.phone) continue
    sale.parent = demo.parent.name
    sale.child = previousNames.get(sale.child) ?? sale.child
    sale.school = school(sale.school)
  }
  for (const item of saved.activity) {
    if (item.kind !== 'sale' && item.kind !== 'allocation') continue
    const [name, ...details] = item.detail.split(' · ')
    item.detail = [previousNames.get(name) ?? name, ...details].join(' · ')
  }
  return saved
}

export let data = loadData()
export const currentParentAccountId = () => JSON.parse(localStorage.getItem(workspaceStorageKey))?.parent.id ?? 'demo-parent'
export const cardCode = child => child.qrCode ?? child.id

export function findStudentByCode(state, raw) {
  const code = raw.trim().toUpperCase()
  // The seeded card's earlier printed code is accepted until a replacement is issued.
  const current = code === 'JK-ADAM' ? demo.children[0].id : code
  return state.children.find(child => cardCode(child) === current)
}

export function refreshWorkspace() {
  data = loadData()
}

export async function update(change) {
  const commit = () => {
    const next = loadData()
    change(next)
    localStorage.setItem(workspaceStorageKey, JSON.stringify(next))
    data = next
  }
  // Use the same lock for QR review, checkout, and balance updates in separate portal tabs.
  if (navigator.locks) return navigator.locks.request(workspaceStorageKey, commit)
  commit()
}
export function log(state, kind, title, detail, amount, saleId) {
  state.activity.unshift({ kind, title, detail, amount, date: new Date().toISOString(), ...(saleId ? { saleId } : {}) })
}
export const dateLabel = date => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kuala_Lumpur' }).format(new Date(date))
export const round = value => Math.round(value * 100) / 100
