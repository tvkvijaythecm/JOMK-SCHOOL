import { dateLabel, escapeHtml as e, update } from './store.js'

const statuses = { pending: 'Pending review', approved: 'Approved', declined: 'Declined' }
const reasons = ['Lost or misplaced', 'Damaged', 'Other']

export const replacementRequests = state => state.replacementRequests ?? []

export function requestReplacement(role, parentId, childId, reason, detail) {
  if (role !== 'parent') throw new Error('Only Parents can submit replacement requests.')
  if (!reasons.includes(reason) || detail.length > 500) throw new Error('Choose a reason and keep details to 500 characters.')
  return update(state => {
    if ((state.parent.id ?? 'demo-parent') !== parentId) throw new Error('The parent account changed. Open the form again.')
    const child = state.children.find(item => item.id === childId)
    if (!child) throw new Error('Choose a child with an existing QR card.')
    const requests = state.replacementRequests ??= []
    if (requests.some(item => item.childId === childId && item.status === 'pending')) {
      throw new Error('A replacement request for this child is already pending.')
    }
    requests.unshift({
      id: crypto.randomUUID(), childId, childName: child.name, reason, detail,
      status: 'pending', requestedAt: new Date().toISOString(),
    })
  })
}

export function reviewReplacement(role, id, decision, note) {
  if (role !== 'admin') throw new Error('Only Jomkumpul can review QR replacements.')
  if (!['approved', 'declined'].includes(decision) || note.length > 500) throw new Error('Choose a decision and keep any note to 500 characters.')
  return update(state => {
    const request = replacementRequests(state).find(item => item.id === id)
    if (!request || request.status !== 'pending') throw new Error('This request is no longer pending.')
    const child = state.children.find(item => item.id === request.childId)
    if (!child) throw new Error('The child account is no longer available.')
    if (decision === 'approved') child.qrCode = `JK-${crypto.randomUUID().toUpperCase()}`
    Object.assign(request, { status: decision, note, reviewedAt: new Date().toISOString() })
  })
}

export function replacementSection(state, admin) {
  const items = replacementRequests(state)
  const title = admin ? 'QR replacement requests' : 'QR Lost/Replacement'
  const intro = admin ? 'Review requests and issue replacements for existing child accounts.'
    : 'Report a lost or damaged QR. Jomkumpul reviews the request.'
  return `<section id="qr-replacements" aria-labelledby="replacements-title">
    <div class="section-title"><div><h2 id="replacements-title">${title}</h2><p>${intro}</p></div>
      ${!admin && state.children.length ? '<button type="button" class="button outline" data-action="request-qr">Request replacement</button>' : ''}
    </div>
    ${items.length ? `<div class="replacement-list">${items.map(item => `<article class="panel replacement-item">
      <div class="replacement-header"><h3>${e(item.childName)}</h3><span class="replacement-status ${item.status}">${statuses[item.status]}</span></div>
      <p>${e(item.reason)} · Requested ${dateLabel(item.requestedAt)}</p>
      ${item.detail ? `<p class="replacement-note">${e(item.detail)}</p>` : ''}
      ${item.reviewedAt ? `<p>Reviewed ${dateLabel(item.reviewedAt)}</p>` : ''}
      ${item.note ? `<p class="replacement-note">Jomkumpul: ${e(item.note)}</p>` : ''}
      ${admin && item.status === 'pending' ? `<button type="button" class="button outline" data-action="review-qr" data-id="${e(item.id)}">Review request</button>` : ''}
      ${!admin && item.status === 'approved' ? `<button type="button" class="button outline" data-action="qr" data-id="${e(item.childId)}">View current QR</button>` : ''}
    </article>`).join('')}</div>` : '<div class="empty">No QR replacement requests yet.</div>'}
  </section>`
}

export function replacementForm(state, childId) {
  return `<p>Your child keeps the same account and balance. The current QR is replaced after approval.</p>
    <form id="request-qr-form" data-parent-id="${e(state.parent.id ?? 'demo-parent')}">
      <label>Child<select name="child" required>
        <option value="" disabled ${childId ? '' : 'selected'}>Choose a child</option>
        ${state.children.map(child => `<option value="${e(child.id)}" ${child.id === childId ? 'selected' : ''}>${e(child.name)}</option>`).join('')}
      </select></label>
      <label>Reason<select name="reason" required>
        <option value="" selected disabled>Choose a reason</option>
        ${reasons.map(reason => `<option>${reason}</option>`).join('')}
      </select></label>
      <label>Details (optional)<textarea name="details" rows="3" maxlength="500"></textarea></label>
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">Send request</button>
    </form>`
}

export function reviewForm(item) {
  return `<p>${e(item.childName)} · ${e(item.reason)}</p>
    ${item.detail ? `<p class="replacement-note">${e(item.detail)}</p>` : ''}
    <p>Approval issues a new QR and immediately invalidates the previous code.</p>
    <form id="review-qr-form" data-id="${e(item.id)}">
      <label>Decision<select name="decision" required>
        <option value="" selected disabled>Choose a decision</option>
        <option value="approved">Approve and replace QR</option>
        <option value="declined">Decline request</option>
      </select></label>
      <label>Note to parent (optional)<textarea name="note" rows="3" maxlength="500"></textarea></label>
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">Save decision</button>
    </form>`
}
