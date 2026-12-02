import { t } from './i18n.js'
import { round, update } from './store.js'

const malaysiaDay = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: 'numeric', day: 'numeric',
})

export const spendingDay = now => malaysiaDay.format(now)

export function dailySpending(child, sales, now = new Date()) {
  const today = spendingDay(now)
  const cents = sales.reduce((sum, sale) => {
    const matches = sale.childId == null ? sale.child === child.name : sale.childId === child.id
    if (!matches) return sum
    const date = Date.parse(sale.date)
    return Number.isFinite(date) && spendingDay(date) === today ? sum + Math.round(sale.total * 100) : sum
  }, 0)
  const remaining = child.dailyLimit == null ? null : Math.max(0, Math.round(child.dailyLimit * 100) - cents) / 100
  return { spent: cents / 100, remaining }
}

export function saveDailyLimit(role, { parentId, childId, rawLimit }) {
  if (role !== 'parent') throw new Error(t('Only Parents can set a daily spending limit.'))
  const limit = rawLimit === '' ? null : Number(rawLimit)
  if (limit !== null && (limit < 0 || !Number.isSafeInteger(Math.round(limit * 100)) || limit !== round(limit))) {
    throw new Error(t('Enter a non-negative amount with up to two decimal places.'))
  }
  return update(state => {
    if ((state.parent.id ?? 'demo-parent') !== parentId) throw new Error(t('The parent account changed. Open the form again.'))
    const child = state.children.find(item => item.id === childId)
    if (!child) throw new Error(t('The child account is no longer available.'))
    child.dailyLimit = limit
  })
}
