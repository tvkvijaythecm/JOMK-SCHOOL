import { spendingDay } from './daily-limits.js'
import { escapeHtml as e, money, round } from './store.js'

const malaysiaDateTime = new Intl.DateTimeFormat('en-MY', {
  timeZone: 'Asia/Kuala_Lumpur', dateStyle: 'medium', timeStyle: 'short',
})

export const saleDateTime = date => malaysiaDateTime.format(new Date(date))

export function groupSalesByDay(sales) {
  const days = new Map()
  for (const sale of sales) {
    const date = Date.parse(sale.date)
    if (!Number.isFinite(date)) continue
    const day = spendingDay(date)
    if (!days.has(day)) days.set(day, { day, date: sale.date, sales: [], cents: 0 })
    const group = days.get(day)
    group.sales.push(sale)
    group.cents += Math.round(sale.total * 100)
  }
  return [...days.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
}

export function saleReceipt(sale) {
  return `<div class="sale-receipt">
    <div class="receipt-reference"><time datetime="${e(sale.date)}">${saleDateTime(sale.date)} MYT</time><small>Order ${e(sale.id)}</small></div>
    <dl class="receipt-details">
      <div><dt>Student</dt><dd>${e(sale.child)}</dd><dd><small>${e(sale.classroom)} · ${e(sale.school)}</small></dd></div>
      <div><dt>Parent</dt><dd>${e(sale.parent)}</dd><dd><small>${e(sale.phone)}</small></dd></div>
    </dl>
    <ul class="receipt-lines" aria-label="Order items">
      ${sale.items.map(item => `<li><span><strong>${e(item.name)}</strong><small>${item.quantity} × ${money(item.price)}</small></span><span>${money(round(item.price * item.quantity))}</span></li>`).join('')}
    </ul>
    <div class="receipt-total"><strong>Total paid</strong><strong>${money(sale.total)}</strong></div>
  </div>`
}
