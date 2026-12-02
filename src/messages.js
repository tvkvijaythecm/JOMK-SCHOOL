import { locale, t } from './i18n.js'
import { escapeHtml as e, currentParentAccountId } from './store.js'

export const roles = { admin: 'Jomkumpul', parent: 'Parents', merchant: 'Merchant' }
export const messagePrefix = 'jomkumpul-school-message:'
export const messagePeers = role => Object.keys(roles).filter(peer => peer !== role)


export function getMessages(role, parentId) {
  return Object.keys(localStorage).filter(key => key.startsWith(messagePrefix))
    .map(key => JSON.parse(localStorage.getItem(key)))
    .filter(message => message && (message.from === role || message.to === role) &&
      (message.parentId === null || message.parentId === parentId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

export function sendMessage(from, to, kind, text) {
  if (!Object.hasOwn(roles, from) || !Object.hasOwn(roles, to) || from === to) throw new Error(t('Choose a recipient.'))
  if (kind !== 'message' && kind !== 'notification') throw new Error(t('Choose a message type.'))
  if (!text || text.length > 1000) throw new Error(t('Enter a message between 1 and 1,000 characters.'))
  const id = crypto.randomUUID()
  const parentId = from === 'parent' || to === 'parent' ? currentParentAccountId() : null
  localStorage.setItem(messagePrefix + id, JSON.stringify({
    id, from, to, kind, text, parentId, date: new Date().toISOString(), read: false,
  }))
}

export function markMessagesRead(messages, recipient) {
  for (const message of messages) {
    if (message.to !== recipient || message.read) continue
    // Each message has its own key so marking one read cannot overwrite another tab's send.
    localStorage.setItem(messagePrefix + message.id, JSON.stringify({ ...message, read: true }))
    message.read = true
  }
}

export function renderThread(messages, role) {
  if (!messages.length) return `<p class="thread-empty">${t('No messages yet. Send the first message below.')}</p>`
  const dateTime = new Intl.DateTimeFormat(locale(), {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kuala_Lumpur',
  })
  return messages.map(message => `<article class="mail-item ${message.from === role ? 'outgoing' : ''} ${message.kind === 'notification' ? 'mail-notification' : ''}">
    <div class="mail-meta"><strong>${message.from === role ? t('You') : t(roles[message.from])}</strong>
      ${message.kind === 'notification' ? `<span class="mail-type">${t('Notification')}</span>` : ''}
    </div>
    <p>${e(message.text)}</p>
    <time datetime="${e(message.date)}">${dateTime.format(new Date(message.date))}</time>
  </article>`).join('')
}
