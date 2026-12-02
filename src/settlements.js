import { t } from './i18n.js'
import { groupSalesByDay } from './sales-reports.js'
import { dateLabel, escapeHtml as e, points, update } from './store.js'

const statuses = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' }

export const settlements = state => state.settlements ?? []

export function availableSalesDays(state) {
  const submitted = new Set(settlements(state)
    .filter(batch => batch.status !== 'rejected').flatMap(batch => batch.saleIds))
  return groupSalesByDay(state.sales.filter(sale => !submitted.has(sale.id)))
    .map(({ sales, ...day }) => ({ ...day, saleIds: sales.map(sale => sale.id) }))
}

const batchKey = batch => batch.saleIds.toSorted().join('|')
function batchSummary({ saleIds, cents }) {
  const count = saleIds.length
  return `${count} ${t(count === 1 ? 'sale' : 'sales')} · ${points(cents / 100)} ${cents === 100 ? 'pt' : t('pts')}`
}

export function submitSettlement(role, day, expectedSales) {
  if (role !== 'merchant') throw new Error(t('Only Merchant can submit sales points.'))
  return update(state => {
    const batch = availableSalesDays(state).find(item => item.day === day)
    if (!batch || batchKey(batch) !== expectedSales) {
      throw new Error(t('The available sales changed. Close this box and review the day before submitting again.'))
    }
    const records = state.settlements ??= []
    records.unshift({
      id: crypto.randomUUID(), date: batch.date, day: batch.day, saleIds: batch.saleIds,
      cents: batch.cents, status: 'pending', submittedAt: new Date().toISOString(),
    })
  })
}

export function reviewSettlement(role, id, status, note) {
  if (role !== 'admin') throw new Error(t('Only Jomkumpul can review submissions.'))
  if (!Object.hasOwn(statuses, status) || note.length > 500) throw new Error(t('Choose a status and keep the note to 500 characters.'))
  return update(state => {
    const batch = settlements(state).find(item => item.id === id)
    if (!batch || batch.status !== 'pending') throw new Error(t('This submission has already been decided.'))
    Object.assign(batch, { status, note, reviewedAt: new Date().toISOString() })
  })
}

export function availableSettlements(state) {
  const days = availableSalesDays(state)
  return `<section class="settlement-section" aria-labelledby="available-settlements-title">
    <div class="section-title"><div><h2 id="available-settlements-title">${t('Sales ready to submit')}</h2><p>${t('Completed sales are grouped by Malaysia date. Rejected sales can be submitted again.')}</p></div></div>
    ${days.length ? `<div class="settlement-list">${days.map(batch => `<article class="panel settlement-entry">
      <div class="settlement-row"><div><h3>${dateLabel(batch.date)}</h3><p>${batchSummary(batch)}</p></div>
        <div class="form-actions">
          <button type="button" class="button outline" data-action="view-sales-day" data-id="${e(batch.day)}">${t('View daily sales')}</button>
          <button type="button" class="button primary" data-action="submit-settlement" data-id="${e(batch.day)}">${t('Submit to Jomkumpul')}</button>
        </div>
      </div>
    </article>`).join('')}</div>` : `<div class="empty">${t('No sales ready to submit.')}</div>`}
  </section>`
}

export function settlementHistory(state, admin) {
  const batches = settlements(state)
  return `<section class="settlement-section" aria-labelledby="settlement-history-title">
    <div class="section-title"><h2 id="settlement-history-title">${t('Submission history')}</h2></div>
    ${batches.length ? `<div class="settlement-list">${batches.map(batch => `<article class="panel settlement-entry">
      <div class="settlement-row">
        <div><h3>${dateLabel(batch.date)}</h3><p>${batchSummary(batch)}</p></div>
        <span class="settlement-status ${e(batch.status)}">${t(statuses[batch.status])}</span>
      </div>
      <p class="settlement-date">${t('Submitted {0}{1}', [dateLabel(batch.submittedAt), batch.reviewedAt ? t(' · Updated {0}', [dateLabel(batch.reviewedAt)]) : ''])}</p>
      ${batch.note ? `<p class="settlement-note"><strong>Jomkumpul:</strong> ${e(batch.note)}</p>` : ''}
      ${admin && batch.status === 'pending' ? `<button type="button" class="button outline" data-action="review-settlement" data-id="${e(batch.id)}">${t('Review submission')}</button>` : ''}
    </article>`).join('')}</div>` : `<div class="empty">${t('No settlement submissions yet.')}</div>`}
  </section>`
}

export function settlementSubmitForm(batch) {
  return `<p>${t('Send {0} for {1} to Jomkumpul. You can track the status in Submission history.', [batchSummary(batch), dateLabel(batch.date)])}</p>
    <form id="submit-settlement-form" data-day="${e(batch.day)}" data-sales="${e(batchKey(batch))}">
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">${t('Submit points')}</button>
    </form>`
}

export function settlementReviewForm(batch) {
  return `<p>${dateLabel(batch.date)} · ${batchSummary(batch)}</p>
    <form id="review-settlement-form" data-id="${e(batch.id)}">
      <label>${t('Status')}<select name="status">
        ${Object.entries(statuses).map(([id, label]) => `<option value="${id}" ${id === batch.status ? 'selected' : ''}>${t(label)}</option>`).join('')}
      </select></label>
      <label>${t('Note to merchant (optional)')}<textarea name="note" rows="3" maxlength="500">${e(batch.note ?? '')}</textarea></label>
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">${t('Save status')}</button>
    </form>`
}
