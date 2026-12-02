import { cardCode, dateLabel, escapeHtml as e, update } from './store.js'

const statuses = {
  pending: 'Available for parent replacement',
  approved: 'Approved',
  declined: 'Declined',
  replaced: 'Replaced',
  superseded: 'Closed by replacement',
}
const reasons = ['Lost or misplaced', 'Damaged', 'Other']

export function replaceQr(role, { parentId, childId, previousCode, confirmed, reason, detail }) {
  if (role !== 'parent') throw new Error('Only Parents can replace their child’s QR.')
  if (!confirmed) throw new Error('Turn on the kill switch to confirm replacement.')
  if (!reasons.includes(reason) || detail.length > 500) throw new Error('Choose a reason and keep details to 500 characters.')
  return update(state => {
    if ((state.parent.id ?? 'demo-parent') !== parentId) throw new Error('The parent account changed. Open the form again.')
    const child = state.children.find(item => item.id === childId)
    if (!child) throw new Error('Choose a child with an existing QR card.')
    if (cardCode(child) !== previousCode) throw new Error('This QR has already changed. Open the child’s current QR.')

    const now = new Date().toISOString()
    child.qrCode = `JK-${crypto.randomUUID().toUpperCase()}`
    const history = state.replacementRequests ??= []
    for (const item of history) {
      if (item.childId === childId && item.status === 'pending') Object.assign(item, { status: 'superseded', replacedAt: now })
    }
    history.unshift({
      id: crypto.randomUUID(), childId, childName: child.name, reason, detail,
      status: 'replaced', replacedAt: now,
    })
  })
}

export function replacementSection(state, admin) {
  const items = state.replacementRequests ?? []
  const title = admin ? 'QR replacement history' : 'QR Lost/Replacement'
  const intro = admin ? 'See replacements and earlier requests for child accounts.'
    : 'Deactivate a lost or damaged QR and issue a new one for the same child account.'
  return `<section id="qr-replacements" aria-labelledby="replacements-title">
    <div class="section-title"><div><h2 id="replacements-title">${title}</h2><p>${intro}</p></div>
      ${!admin && state.children.length ? '<button type="button" class="button outline" data-action="replace-qr">Replace QR</button>' : ''}
    </div>
    ${items.length ? `<div class="replacement-list">${items.map(item => `<article class="panel replacement-item">
      <div class="replacement-header"><h3>${e(item.childName)}</h3><span class="replacement-status ${e(item.status)}">${statuses[item.status]}</span></div>
      <p>${e(item.reason)}${item.requestedAt ? ` · Requested ${dateLabel(item.requestedAt)}` : ''}</p>
      ${item.detail ? `<p class="replacement-note">${e(item.detail)}</p>` : ''}
      ${item.replacedAt ? `<p>Replaced ${dateLabel(item.replacedAt)}</p>` : ''}
      ${item.reviewedAt ? `<p>Reviewed ${dateLabel(item.reviewedAt)}</p>` : ''}
      ${item.note ? `<p class="replacement-note">Jomkumpul: ${e(item.note)}</p>` : ''}
      ${!admin && ['approved', 'replaced'].includes(item.status) ? `<button type="button" class="button outline" data-action="qr" data-id="${e(item.childId)}">View current QR</button>` : ''}
    </article>`).join('')}</div>` : '<div class="empty">No QR replacements yet.</div>'}
  </section>`
}

export function replacementForm(state, childId) {
  return `<p>Your child keeps the same account and balance.</p>
    <form id="replace-qr-form" data-parent-id="${e(state.parent.id ?? 'demo-parent')}">
      <label>Child<select name="child" required>
        <option value="" disabled ${childId ? '' : 'selected'}>Choose a child</option>
        ${state.children.map(child => `<option value="${e(child.id)}" data-code="${e(cardCode(child))}" ${child.id === childId ? 'selected' : ''}>${e(child.name)}</option>`).join('')}
      </select></label>
      <label>Reason<select name="reason">
        ${reasons.map(reason => `<option>${reason}</option>`).join('')}
      </select></label>
      <label>Details (optional)<textarea name="details" rows="2" maxlength="500"></textarea></label>
      <div class="qr-kill-switch">
        <label for="confirm-qr-replacement">Kill switch for old QR</label>
        <input id="confirm-qr-replacement" name="confirm" type="checkbox" role="switch" required aria-describedby="qr-replacement-warning">
        <p id="qr-replacement-warning">Turn this on, then select Replace QR. The old code and printed copies will stop working immediately.</p>
      </div>
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit" disabled>Replace QR</button>
    </form>`
}
