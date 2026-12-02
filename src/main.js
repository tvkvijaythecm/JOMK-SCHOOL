import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { createIcons,
  QrCode, UsersRound, ReceiptText, Store, ScanLine, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Camera, Check, ChevronRight, UserRound, X, Download, Printer, LogOut, MessageSquare, Bell, Send, ClipboardCheck, Settings,
} from 'lucide'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/manrope/wght.css'
import { data, update, log, money, points, dateLabel, round, cardCode, findStudentByCode, refreshWorkspace, workspaceStorageKey, currentParentAccountId, escapeHtml as e } from './store.js'
import { roles, messagePrefix, messagePeers, getMessages, sendMessage, markMessagesRead, renderThread } from './messages.js'
import { replaceQr, replacementSection, replacementForm } from './qr-replacements.js'
import {
  checkoutMenu, foodItem, manualFoodForm, menuItemForm, menuList, removeMenuItem,
  removeMenuItemForm, saveMenuItem, setMenuEnabled,
} from './canteen-menu.js'
import { printQr, downloadQrPng, downloadQrPdf } from './qr-output.js'
import { dailySpending, saveDailyLimit, spendingDay } from './daily-limits.js'
import {
  availableSalesDays, settlements, submitSettlement, reviewSettlement, availableSettlements,
  settlementHistory, settlementSubmitForm, settlementReviewForm,
} from './settlements.js'
import { downloadSsm, getMerchantRegistration, registerMerchant } from './merchant-registration.js'
import { groupSalesByDay, saleReceipt } from './sales-reports.js'
import { schoolField, setupSchoolPicker } from './school-picker.js'
import { supportChatMarkup, setupSupportChat } from './support-chat.js'
import { isHelpRole } from './support-guide.js'
import './style.css'
import liquidGlassStyles from './liquid-glass.css?inline'
import neumorphismStyles from './neumorphism.css?inline'

const styleKey = 'jomkumpul-school-style'
const styles = { neumorphism: 'Neumorphism', glass: 'Liquid Glass', brutalism: 'Neobrutalism' }
const themeCss = { neumorphism: neumorphismStyles, glass: liquidGlassStyles, brutalism: '' }
const savedStyle = localStorage.getItem(styleKey)
let selectedStyle = Object.hasOwn(styles, savedStyle) ? savedStyle : 'neumorphism'
const themeSheet = document.createElement('style')
themeSheet.textContent = themeCss[selectedStyle]
document.head.append(themeSheet)

const portalClockFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})
const app = document.querySelector('#app')
const dialog = document.querySelector('#dialog')
const roleKey = 'jomkumpul-school-role'
const lowWalletThreshold = 49
const pendingForms = new WeakSet()
let portal = null
let loginRole = ''
let merchantAccount = null
let page
let salesReportDay = ''
let parentSearchTerm = ''
let messagePeer
const messageDrafts = new Map()
let messageParentId
let loading = true
let scannedCode = ''
const orderCart = new Map()
let stream
let frame
let toastTimer
let lastSpendingDay
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const btn = (label, action, glyph, style = 'primary', id = '') => `<button type="button" class="button ${style}" data-action="${action}" ${id ? `data-id="${e(id)}"` : ''}>${glyph ? icon(glyph) : ''}${label}</button>`
const photo = (child, cls = 'avatar') => child.photo ? `<img class="${cls}" src="${e(child.photo)}" alt="">` : `<span class="${cls} initials">${e(child.name.slice(0, 1))}</span>`
const nav = {
  admin: [['dashboard', 'layout-dashboard', 'Dashboard'], ['accounts', 'users-round', 'Accounts'], ['transactions', 'wallet', 'Transactions'], ['records', 'receipt-text', 'Sales records'], ['settlements', 'clipboard-check', 'Settlements']],
  parent: [['overview', 'layout-dashboard', 'Overview'], ['wallet', 'wallet', 'My wallet'], ['children', 'users-round', 'My children'], ['activity', 'history', 'Activity']],
  merchant: [['checkout', 'scan-line', 'Checkout'], ['settings', 'settings', 'Settings'], ['records', 'receipt-text', 'Sales records'], ['settlements', 'clipboard-check', 'Settlements']],
}
const messagesNav = ['messages', 'message-square', 'Messages']
const icons = {
  QrCode, UsersRound, ReceiptText, Store, ScanLine, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Camera, Check, ChevronRight, UserRound, X, Download, Printer, LogOut, MessageSquare, Bell, Send, ClipboardCheck, Settings,
}
const paintIcons = () => createIcons({ icons })
function refreshDailySpending(now = new Date()) {
  for (const label of app.querySelectorAll('[data-daily-child]')) {
    const child = data.children.find(item => item.id === label.dataset.dailyChild)
    label.hidden = !child || (portal === 'merchant' && child.dailyLimit == null)
    if (label.hidden) continue
    const { spent, remaining } = dailySpending(child, data.sales, now)
    if (portal === 'merchant') {
      label.textContent = `${points(remaining)} pts left under today’s limit`
    } else if (remaining === null) {
      label.textContent = `${points(spent)} pts used today · No daily limit`
    } else {
      label.textContent = `${points(spent)} of ${points(child.dailyLimit)} pts used today · ${points(remaining)} pts left`
    }
  }
}
function updatePortalClock() {
  const clock = app.querySelector('#portal-clock')
  if (!clock) return
  const now = new Date()
  clock.dateTime = now.toISOString()
  clock.textContent = `${portalClockFormat.format(now)} MYT`
  const day = spendingDay(now)
  if (day !== lastSpendingDay) {
    lastSpendingDay = day
    refreshDailySpending(now)
  }
}
function notify(message) {
  const toast = document.querySelector('#toast')
  toast.textContent = message
  toast.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200)
}
function navigate(nextPortal, nextPage) {
  stopCamera()
  if (portal !== nextPortal) {
    messagePeer = undefined
    messageDrafts.clear()
    salesReportDay = ''
    parentSearchTerm = ''
  }
  if (nextPortal !== 'merchant' || nextPage !== 'checkout') orderCart.clear()
  portal = nextPortal
  page = nextPage
  if (portal) refreshWorkspace()
  render()
  window.scrollTo(0, 0)
}
function heading(kicker, title, subtitle, button = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${subtitle}</p></div>${button}</div>`
}
function lowWalletAlert() {
  return `<aside id="low-wallet-alert" aria-label="Wallet alert" hidden>
    <span class="activity-icon topup">${icon('bell')}</span>
    <div class="wallet-alert-copy"><strong>Low points</strong><p role="status">Your wallet has <strong data-wallet-balance></strong> points, below ${lowWalletThreshold}.</p></div>
    ${btn('Top up wallet', 'buy', 'plus', 'outline')}
  </aside>`
}

function refreshLowWalletAlert() {
  const alert = app.querySelector('#low-wallet-alert')
  if (!alert) return
  alert.hidden = data.wallet >= lowWalletThreshold
  if (!alert.hidden) alert.querySelector('[data-wallet-balance]').textContent = points(data.wallet)
}
function walletCard() {
  return `<article class="wallet-card"><div class="wallet-decoration" aria-hidden="true">${icon('wallet')}</div><div class="wallet-content">
    <div class="wallet-label"><span class="wallet-icon">${icon('wallet')}</span> Jomkumpul wallet</div>
    <div class="balance-caption">AVAILABLE BALANCE</div><div class="balance">${points(data.wallet)} <span>pts</span></div>
    <div class="wallet-bottom">${btn('Buy points', 'buy', 'plus', 'white')}<span>1 point = RM1</span></div>
  </div></article>`
}
function childCards(canAllocate = true) {
  if (!data.children.length) return `<div class="empty">${canAllocate ? 'Add a child to create their school QR card.' : 'No child cards to display.'}</div>`
  return `<div class="child-grid">${data.children.map(child => `<article class="child-card">
    <div class="child-head">${photo(child)}<div><h3>${e(child.name)}</h3><p>${e(child.classroom)} · ${e(child.school)}</p></div></div>
    <div class="child-balance"><span>Card balance</span><strong>${points(child.balance)} <small>pts</small></strong></div>
    ${canAllocate ? `<p class="daily-spending" data-daily-child="${e(child.id)}"></p>` : ''}
    <div class="child-actions">${btn('View QR', 'qr', 'qr-code', 'outline', child.id)}${canAllocate ? btn('Allocate', 'allocate', 'arrow-up-right', 'soft', child.id) + btn('Daily limit', 'daily-limit', '', 'outline', child.id) : ''}</div>
  </article>`).join('')}</div>`
}
function activity(limit = Infinity, entries = data.activity) {
  const activityIcons = { sale: 'shopping-bag', allocation: 'arrow-up-right', topup: 'plus' }
  if (!entries.length) return '<div class="empty">No transactions to display.</div>'
  return `<div class="activity-list">${entries.slice(0, limit).map(item => `<div class="activity-item">
    <span class="activity-icon ${item.kind}">${icon(activityIcons[item.kind])}</span><div><strong>${e(item.title)}</strong><small>${e(item.detail)}</small></div>
    <span class="activity-date">${dateLabel(item.date)}</span><strong class="amount ${item.amount > 0 ? 'positive' : ''}">${item.amount > 0 ? '+' : item.amount < 0 ? '−' : ''}${points(Math.abs(item.amount))} pts</strong>
  </div>`).join('')}</div>`
}
function overview() {
  return heading('PARENT DASHBOARD', `Hello, ${e(data.parent.name)}!`, 'Manage school spending and keep your children ready for the canteen.') +
    `<div class="top-grid">${walletCard()}<article class="guide">
      <span class="guide-icon">${icon('sparkles')}</span><h2>How it works</h2>
      <ol><li><span>1</span> Buy points for your wallet</li><li><span>2</span> Allocate points to a child’s QR card</li><li><span>3</span> Scan the card at the canteen</li></ol>
    </article></div>
    <section><div class="section-title"><div><h2>My children</h2><p>Manage QR cards and school spending balances.</p></div>${btn('Add child', 'child', 'plus', 'outline')}</div>${childCards()}</section>
    <section><div class="section-title"><h2>Recent activity</h2>${btn('View all', 'nav', 'arrow-right', 'text', 'activity')}</div>${activity(3)}</section>`
}
function checkout() {
  const child = findStudentByCode(data, scannedCode)
  return heading('MERCHANT DASHBOARD', 'Canteen checkout', 'Scan a student’s QR card and record their food purchase.') +
    `<div class="merchant-grid"><article class="panel"><h2>Student QR card</h2>
    <form id="scan-form"><label>Card code<input name="code" placeholder="e.g. JK-RAJAN" required value="${e(scannedCode)}"></label><div class="form-actions"><button class="button primary">${icon('scan-line')} Find card</button>${btn('Use camera', 'camera', 'camera', 'outline')}</div></form>
    <div id="camera-area" hidden><video playsinline muted></video></div>
    <label class="upload-label">Scan a QR image<input id="scan-file" type="file" accept="image/*"></label>
    ${child ? `<div class="student">${photo(child)}<div><h3>${e(child.name)}</h3><p>${e(child.classroom)} · ${e(child.school)}</p><strong>${points(child.balance)} pts available</strong><p class="daily-spending" data-daily-child="${e(child.id)}" hidden></p></div></div>` : ''}</article>
    <article class="panel">
      <h2>${data.canteenMenuEnabled ? 'Food menu' : 'Enter an item'}</h2>
      ${data.canteenMenuEnabled ? checkoutMenu(data.canteenMenu) : manualFoodForm()}
      <form id="order-form">
        <h3>Current order</h3><div id="order-items"></div>
        <div class="order-total"><strong>Total</strong><strong id="order-total" role="status">RM0.00</strong></div>
        <button id="order-submit" class="button primary full" type="submit" disabled>${icon('check')} Complete purchase</button>
      </form>
    </article></div>`
}
function settingsPage() {
  return heading('MERCHANT DASHBOARD', 'Settings', 'Choose how to enter food items at checkout.') +
    `<section class="panel menu-settings">
      <div class="menu-toggle">
        <label for="canteen-menu-toggle">Enable food menu</label>
        <input id="canteen-menu-toggle" type="checkbox" role="switch" aria-describedby="menu-toggle-hint" ${data.canteenMenuEnabled ? 'checked' : ''}>
      </div>
      <p id="menu-toggle-hint">When the menu is off, enter items and prices manually at checkout.</p>
    </section>` +
    (data.canteenMenuEnabled ? `<section aria-labelledby="settings-menu-title"><div class="section-title"><h2 id="settings-menu-title">Canteen menu</h2>${btn('Add item', 'add-menu-item', 'plus')}</div>${menuList(data.canteenMenu)}</section>` : '')
}

function records() {
  const admin = portal === 'admin'
  const days = groupSalesByDay(data.sales)
  if (salesReportDay !== 'all' && !days.some(day => day.day === salesReportDay)) {
    salesReportDay = admin ? 'all' : days[0]?.day ?? 'all'
  }
  const report = days.find(day => day.day === salesReportDay)
  const sales = report?.sales ?? data.sales
  return heading(admin ? 'JOMKUMPUL PORTAL' : 'MERCHANT DASHBOARD', 'Sales records', 'Choose a date or open an order to view its receipt.') +
    (days.length ? `<div class="panel sales-report-controls">
      <label>Sales date<select id="sales-report-day">
        <option value="all" ${salesReportDay === 'all' ? 'selected' : ''}>All dates</option>
        ${days.map(day => `<option value="${e(day.day)}" ${day.day === salesReportDay ? 'selected' : ''}>${dateLabel(day.date)}</option>`).join('')}
      </select></label>
      ${report ? `<p>${report.sales.length} ${report.sales.length === 1 ? 'order' : 'orders'} · <strong>${money(report.cents / 100)}</strong></p>` : ''}
      ${!admin && report ? btn('Download PDF', 'download-sales-report', 'download', 'primary', report.day) : ''}
    </div>` : '') +
    (sales.length ? `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Food order</th><th>Parent contact</th><th>Date</th><th>Total</th><th>Receipt</th></tr></thead><tbody>
      ${sales.map(sale => `<tr><td data-label="Student"><strong>${e(sale.child)}</strong><small>${e(sale.classroom)} · ${e(sale.school)}</small></td>
        <td data-label="Food order">${sale.items.map(item => `<div>${item.quantity} × ${e(item.name)} <small>${money(item.price)} each</small></div>`).join('')}</td>
        <td data-label="Parent contact"><div>${e(sale.parent)}<small>${e(sale.phone)}</small></div></td>
        <td data-label="Date"><span>${dateLabel(sale.date)}</span></td><td data-label="Total"><strong>${money(sale.total)}</strong></td>
        <td data-label="Receipt">${btn('View', 'view-sale', '', 'outline', sale.id)}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">Completed purchases will appear here.</div>')
}
function settlementsPage() {
  const admin = portal === 'admin'
  const subtitle = admin ? 'Review daily sales points submitted by Merchant.' : 'Submit completed daily sales points to Jomkumpul and track each decision.'
  return heading(admin ? 'JOMKUMPUL PORTAL' : 'MERCHANT DASHBOARD', 'Daily settlements', subtitle) +
    (admin ? '' : availableSettlements(data)) + settlementHistory(data, admin)
}
const brandAssets = import.meta.glob('./brand/*.png', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})
const officialIcon = brandAssets['./brand/jomkumpul-icon.png']
const officialWordmark = brandAssets['./brand/jomkumpul-wordmark.png']
const brandLogo = officialIcon ? `<img class="brand-mark" src="${e(officialIcon)}" alt="">` : ''
const wordmark = officialWordmark
  ? `<img class="official-wordmark" src="${e(officialWordmark)}" alt="Jomkumpul">`
  : '<span>Jomkumpul</span>'

if (officialIcon) {
  const favicon = document.createElement('link')
  favicon.rel = 'icon'
  favicon.type = 'image/png'
  favicon.href = officialIcon
  document.head.append(favicon)
}

function entryArtwork(name, className, alt = '') {
  const source = brandAssets[`./brand/${name}.png`]
  return source ? `<img class="${className}" src="${e(source)}" alt="${alt}">` : ''
}

function registeredEmail(role) {
  if (role === 'parent' && data.parent.id) return data.parent.email
  if (role === 'merchant') return merchantAccount?.email
}

function updateLoginControls() {
  const form = app.querySelector('#login-form')
  if (!form) return
  const role = form.elements.role.value
  const needsEmail = Boolean(registeredEmail(role))
  form.querySelector('#login-email-field').classList.toggle('login-field-hidden', !needsEmail)
  form.elements.email.disabled = !needsEmail
  form.elements.email.required = needsEmail
  form.querySelector('#login-submit-label').textContent = !role ? 'Continue' :
    role === 'admin' || needsEmail ? 'Log in' : role === 'parent' ? 'Register parent' : 'Register merchant'
}

async function refreshMerchantAccount() {
  try {
    merchantAccount = await getMerchantRegistration()
  } catch {
    merchantAccount = null
  }
}

function merchantRegistrationDetails() {
  if (!merchantAccount) return '<p>No merchant registration on this browser.</p>'
  return `<strong>${e(merchantAccount.company)}</strong>
    <p>${e(merchantAccount.email)} · ${e(merchantAccount.phone)}</p>
    <p>SSM submitted ${dateLabel(merchantAccount.registeredAt)} · ${e(merchantAccount.document.name)}</p>
    ${btn('Download SSM', 'download-ssm', 'download', 'outline')}`
}

function entryScreen() {
  if (loading) return `<main class="splash">${entryArtwork('running-mascot', 'running-mascot') || brandLogo}<h1>Jomkumpul School</h1><div class="loading-track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><p role="status">Loading your workspace…</p></main>`
  return `<div class="entry"><header class="entry-brand brand">${wordmark}<div class="entry-header-tools"><span class="entry-portal-label">School portal</span>
    <select id="style-version" aria-label="Style">${Object.entries(styles).map(([id, label]) => `<option value="${id}" ${selectedStyle === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div></header>
    <main class="entry-content"><section class="entry-art">
      <div class="eyebrow">JOMKUMPUL SCHOOL</div>
      <h1>${entryArtwork('wallet-to-canteen', 'entry-lettering', 'From Wallet to Canteen') || '<span class="entry-headline">From Wallet<br>to Canteen</span>'}</h1>
      ${entryArtwork('schoolboy-mascots', 'entry-mascots', 'Four schoolboy mascots sharing a QR card')}
    </section>
    <section class="entry-card"><h2>Sign in</h2><p>Select a portal to register or log in.</p>
    <form id="login-form"><label>Login as<select name="role" required><option value="" disabled ${loginRole ? '' : 'selected'}>Select a role</option>${Object.entries(roles).map(([id, label]) => `<option value="${id}" ${loginRole === id ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
    <label id="login-email-field" class="login-field-hidden">Registered email<input id="login-email" name="email" type="email" maxlength="120" autocomplete="email" disabled></label>
    <p class="error" role="alert"></p>
    <button class="button primary full" type="submit"><span id="login-submit-label">Continue</span> ${icon('arrow-right')}</button></form>
    <small>Demo access · registrations stay in this browser</small></section></main></div>`
}

function parentSearch() {
  return `<section class="panel parent-search" aria-labelledby="parent-search-title">
    <h2 id="parent-search-title">Find a parent</h2>
    <label for="parent-search-query">Name or phone number</label>
    <input id="parent-search-query" type="search" autocomplete="off" value="${e(parentSearchTerm)}" aria-controls="parent-search-results">
    <div id="parent-search-results" aria-live="polite"></div>
  </section>`
}

function refreshParentSearch() {
  const result = app.querySelector('#parent-search-results')
  if (!result) return
  const query = normalizedName(parentSearchTerm)
  if (!query) {
    result.innerHTML = ''
    return
  }

  const digits = query.replace(/\D/g, '')
  const phone = data.parent.phone.replace(/\D/g, '')
  const localPhone = phone.replace(/^60/, '0')
  const matchesPhone = digits && /^[\d+()\s-]+$/.test(query) &&
    [phone, localPhone, localPhone.replace(/^0/, '60')].some(number => number.includes(digits))
  if (!normalizedName(data.parent.name).includes(query) && !matchesPhone) {
    result.innerHTML = '<p>No matching parent found.</p>'
    return
  }

  result.innerHTML = `<article class="parent-search-result">
    <h3>${e(data.parent.name)}</h3><p>${e(data.parent.phone)} · ${e(data.parent.email)}</p>
    <p>${points(data.wallet)} pts available in wallet</p>
    <h4>Child QR cards</h4>${childCards(false)}
  </article>`
}

function adminDashboard() {
  const stats = [
    ['Parent wallet', `${points(data.wallet)} pts`, 'wallet'],
    ['Child QR cards', data.children.length, 'qr-code'],
    ['Confirmed top-ups', money(data.activity.filter(item => item.kind === 'topup').reduce((sum, item) => sum + item.amount, 0)), 'arrow-up-right'],
    ['Canteen sales', money(data.sales.reduce((sum, sale) => sum + sale.total, 0)), 'receipt-text'],
  ]
  return heading('JOMKUMPUL PORTAL', 'Operations dashboard', 'Monitor the parent wallet, student cards, and merchant sales in this demo.') +
    `<div class="stat-grid">${stats.map(([label, value, glyph]) => `<article class="panel stat"><span class="activity-icon">${icon(glyph)}</span><p>${label}</p><strong>${value}</strong></article>`).join('')}</div>
    ${parentSearch()}
    <section><div class="section-title"><h2>Recent transactions</h2>${btn('View all', 'nav', 'arrow-right', 'text', 'transactions')}</div>${activity(4)}</section>`
}

function adminAccounts() {
  return heading('JOMKUMPUL PORTAL', 'Accounts', 'Search for a parent and their linked student cards.') +
    parentSearch() + `<section class="panel account-panel"><h2>Merchant workspace</h2><div id="merchant-registration-details">${merchantRegistrationDetails()}</div><p>${data.sales.length} completed orders</p>${btn('Sales records', 'nav', 'receipt-text', 'outline', 'records')}</section>` +
    replacementSection(data, true)
}

function adminTransactions() {
  return heading('JOMKUMPUL PORTAL', 'Transactions', 'Review top-ups, allocations, and canteen purchases.') +
    `<article class="panel account-panel"><h2>Pending QR payments</h2><p>${data.pending ? `${money(data.pending.amount)} · ${points(data.pending.amount)} pts · Awaiting confirmation` : 'No payment is awaiting confirmation.'}</p></article>
    <section><div class="section-title transaction-heading"><h2>Transaction history</h2><label class="filter-control">Filter<select id="transaction-filter"><option value="all">All transactions</option><option value="topup">Top-ups</option><option value="allocation">Allocations</option><option value="sale">Canteen purchases</option></select></label></div><div id="transaction-results">${activity()}</div></section>`
}

function messagesPage() {
  return heading(`${roles[portal].toUpperCase()} PORTAL`, 'Messages', 'Talk with another portal and send notifications.') +
    `<div class="messages-layout">
      <aside class="panel message-contacts" aria-label="Conversations">
        <h2>Conversations</h2>
        <div class="message-peers">${messagePeers(portal).map(peer => `
          <button type="button" class="nav-button message-peer" data-action="message-peer" data-id="${peer}" aria-pressed="false">
            <span>${roles[peer]}</span><span class="message-badge" data-peer-unread hidden></span>
          </button>`).join('')}
        </div>
      </aside>
      <section class="panel message-conversation" aria-labelledby="thread-title">
        <h2 id="thread-title"></h2>
        <div class="message-thread" role="region" aria-label="Conversation history" tabindex="0"></div>
        <form id="message-form">
          <label>Write a message<textarea name="message" rows="3" maxlength="1000" required></textarea></label>
          <p class="error" role="alert"></p>
          <div class="form-actions">
            <button class="button primary" type="submit" name="kind" value="message">${icon('send')} Send message</button>
            <button class="button outline" type="submit" name="kind" value="notification">${icon('bell')} Send notification</button>
          </div>
        </form>
      </section>
    </div>`
}

function refreshMessages({ resetScroll = false } = {}) {
  if (!portal) return
  messageParentId = currentParentAccountId()
  const messages = getMessages(portal, messageParentId)
  if (page === 'messages') {
    messagePeer ??= messages.findLast(message => message.to === portal && !message.read)?.from ?? messagePeers(portal)[0]
    const thread = messages.filter(message => message.from === messagePeer || message.to === messagePeer)
    if (!document.hidden) markMessagesRead(thread, portal)
    app.querySelector('#thread-title').textContent = roles[messagePeer]
    const history = app.querySelector('.message-thread')
    const pinned = history.scrollHeight - history.scrollTop - history.clientHeight < 32
    history.innerHTML = renderThread(thread, portal)
    if (resetScroll || pinned) history.scrollTop = history.scrollHeight

    for (const button of app.querySelectorAll('.message-peer')) {
      const peer = button.dataset.id
      button.setAttribute('aria-pressed', String(messagePeer === peer))
      const count = messages.filter(message => message.from === peer && message.to === portal && !message.read).length
      updateUnreadBadge(button.querySelector('[data-peer-unread]'), count)
    }
  }
  const total = messages.filter(message => message.to === portal && !message.read).length
  updateUnreadBadge(app.querySelector('[data-message-unread]'), total)
  app.querySelector('#message-unread-label').textContent = total ? `${total} unread` : 'No unread messages'
}

function updateUnreadBadge(badge, count) {
  badge.hidden = count === 0
  badge.textContent = count > 99 ? '99+' : String(count)
}

function render() {
  app.classList.toggle('entry-shell', !portal)
  if (!portal) {
    app.innerHTML = entryScreen()
    updateLoginControls()
    paintIcons()
    return
  }
  const pages = {
    overview,
    wallet: () => heading('PARENT PORTAL', 'My wallet', 'Buy Jomkumpul points and review your wallet transactions.') + `<div class="wallet-page">${walletCard()}</div><section><div class="section-title"><h2>Wallet activity</h2></div>${activity()}</section>`,
    children: () => heading('PARENT PORTAL', 'My children', 'Create a static school QR card for each child.', btn('Add child', 'child', 'plus')) + childCards() + replacementSection(data, false),
    activity: () => heading('PARENT PORTAL', 'Activity', 'Track top-ups, allocations, and canteen purchases.') + activity(),
    checkout, settings: settingsPage, records, settlements: settlementsPage, dashboard: adminDashboard, accounts: adminAccounts, transactions: adminTransactions, messages: messagesPage,
  }
  const role = roles[portal]
  const pagesForRole = [...nav[portal], messagesNav]
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#" data-action="home">${wordmark}</a>
    <div class="nav-group"><div class="nav-label">${role.toUpperCase()} PORTAL</div><nav aria-label="${role} navigation">${pagesForRole.map(([id, glyph, label]) => `<button class="nav-button ${page === id ? 'active' : ''}" data-action="nav" data-id="${id}" ${page === id ? 'aria-current="page"' : ''} ${id === 'messages' ? 'aria-describedby="message-unread-label"' : ''}>
      ${icon(glyph)}<span>${label}</span>${id === 'messages' ? '<span class="message-badge" data-message-unread aria-hidden="true" hidden></span>' : ''}
    </button>`).join('')}</nav><span id="message-unread-label" class="visually-hidden"></span></div>
    <div class="sidebar-bottom"><div class="side-profile"><span class="profile-icon">${icon('user-round')}</span><div><strong>${e(portal === 'parent' ? data.parent.name : portal === 'merchant' ? merchantAccount?.company ?? role : role)}</strong><small>Demo account</small></div></div></div>
  </aside><div class="workspace"><header class="topbar"><div class="breadcrumbs">${role} portal ${icon('chevron-right')} <strong>${pagesForRole.find(([id]) => id === page)[2]}</strong></div>
    <div class="portal-tools">${isHelpRole(portal) ? btn('Help chat', 'help-chat', 'message-square', 'soft') : ''}
    ${btn('Switch account', 'logout', 'log-out', 'outline')}</div></header>
    <main>${portal === 'parent' ? lowWalletAlert() : ''}${pages[page]()}</main><footer><span>Jomkumpul School</span><time id="portal-clock"></time></footer></div>`
  updatePortalClock()
  refreshDailySpending()
  if (page === 'checkout') paintCart()
  refreshLowWalletAlert()
  refreshParentSearch()
  paintIcons()
  refreshMessages({ resetScroll: true })
  if (page === 'messages') app.querySelector('#message-form').elements.message.value = messageDrafts.get(messagePeer) ?? ''
}

function modal(title, body) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" class="icon-button" data-action="close" aria-label="Close">${icon('x')}</button></div>${body}`
  if (!dialog.open) dialog.showModal()
  paintIcons()
}
const field = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" required ${extra}></label>`
const submit = label => `<p class="error" role="alert"></p><button class="button primary full" type="submit">${label}</button>`
function openRegistration(role) {
  const contact = field('Email', 'email', 'email', 'maxlength="120" autocomplete="email"') +
    field('Phone number', 'phone', 'tel', 'maxlength="25" autocomplete="tel"')
  if (role === 'parent') {
    return modal('Register parent', `<p>Create a parent account before signing in.</p>
      <form id="register-form">${field('Full name', 'name', 'text', 'maxlength="80" autocomplete="name"')}${contact}${submit('Create parent account')}</form>`)
  }
  return modal('Register merchant', `<p>Register the company and submit its SSM document before signing in.</p>
    <form id="register-merchant-form">
      ${field('Company name', 'company', 'text', 'maxlength="120" autocomplete="organization"')}${contact}
      ${field('SSM document', 'ssm', 'file', 'accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" aria-describedby="ssm-format-hint"')}
      <p id="ssm-format-hint">PDF or JPEG, under 5 MB. Use a sample document in this demo.</p>
      ${submit('Create merchant account')}
    </form>`)
}

function registrationContact(name, email, phone) {
  if (!name || !email || !/^\d{7,15}$/.test(phone.replace(/[\s+()-]/g, ''))) {
    throw new Error('Enter a name, email, and valid phone number.')
  }
  return { email, phone }
}

function buy() {
  if (data.pending) return showPayment(data.pending)
  modal('Buy Jomkumpul points', `<p>1 point = RM1. Enter how many points to add to your wallet.</p><form id="buy-form">${field('Points', 'points', 'number', 'min="1" max="10000" step="1" value="10"')}<div class="order-total"><span>Payment amount</span><strong id="pay-amount">${money(10)}</strong></div>${submit('Generate payment QR')}</form>`)
}
async function showPayment(payment) {
  modal('Pay by QR', `<p>This is a simulated payment. No money is charged.</p><div class="qr-block"><canvas id="payment-qr" aria-label="Simulated payment QR"></canvas><strong>${money(payment.amount)}</strong><small>${points(payment.amount)} Jomkumpul points</small></div><div class="form-actions">${btn('Cancel payment', 'cancel-payment', '', 'outline', payment.id)}${btn('Simulate payment', 'pay', 'check', 'primary', payment.id)}</div>`)
  await QRCode.toCanvas(document.querySelector('#payment-qr'), `JOMKUMPUL-DEMO-PAYMENT:${payment.id}:MYR:${payment.amount}`, { width: 190 })
}
async function showCard(child) {
  const code = cardCode(child)
  const actions = `${btn('Print', 'print-qr', 'printer', 'outline', child.id)}
    <details class="qr-download">
      <summary class="button outline">${icon('download')} Download</summary>
      <div class="qr-download-options">
        <button type="button" class="button soft" data-action="download" data-id="${e(child.id)}" aria-label="Download PNG">PNG</button>
        <button type="button" class="button soft" data-action="download-pdf" data-id="${e(child.id)}" aria-label="Download PDF">PDF</button>
      </div>
    </details>`
  const replacementLink = portal === 'parent' ? `<div class="form-actions center">${btn('QR Lost/Replacement', 'replace-qr', '', 'text', child.id)}</div>` : ''
  modal('School QR card', `<div class="qr-block">${photo(child)}<strong>${e(child.name)}</strong><small>${e(child.classroom)} · ${e(child.school)}</small>${child.year ? `<small>Year / Form ${e(child.year)}</small>` : ''}<canvas id="student-qr" data-card-id="${e(child.id)}" data-code="${e(code)}" aria-label="Student QR card"></canvas><code>${e(code)}</code><small>${points(child.balance)} pts available</small></div><div class="form-actions center qr-output-actions">${actions}</div>${replacementLink}`)
  await QRCode.toCanvas(dialog.querySelector('#student-qr'), code, { width: 210 })
}
function normalizedName(name) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}
async function loadPhoto(file) {
  if (!file?.size || !file.type.startsWith('image/')) throw new Error('Upload a valid student photo.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}
function findCard(raw) {
  refreshWorkspace()
  const child = findStudentByCode(data, raw)
  if (!child) {
    scannedCode = ''
    render()
    notify('No student card matched that QR code.')
    return
  }
  scannedCode = cardCode(child)
  stopCamera()
  render()
  notify(`Card found for ${child.name}.`)
}
function decode(source, width, height) {
  const canvas = document.createElement('canvas')
  const scale = Math.min(1, 1000 / Math.max(width, height))
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data
}
let cameraRequest = 0
function stopCamera() {
  cameraRequest++
  cancelAnimationFrame(frame)
  stream?.getTracks().forEach(track => track.stop())
  stream = undefined
  const area = document.querySelector('#camera-area')
  if (area) area.hidden = true
}
async function startCamera() {
  if (stream) return stopCamera()
  if (!navigator.mediaDevices?.getUserMedia) return notify('Camera access requires HTTPS or localhost. You can upload a QR image.')
  const request = ++cameraRequest
  try {
    const nextStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } })
    if (request !== cameraRequest) {
      nextStream.getTracks().forEach(track => track.stop())
      return
    }
    stream = nextStream
    const area = document.querySelector('#camera-area')
    const video = area.querySelector('video')
    video.srcObject = stream
    area.hidden = false
    await video.play()
    const tick = () => {
      const result = video.videoWidth && decode(video, video.videoWidth, video.videoHeight)
      if (result) {
        stopCamera()
        findCard(result)
      } else frame = requestAnimationFrame(tick)
    }
    if (request === cameraRequest) frame = requestAnimationFrame(tick)
  } catch {
    if (request === cameraRequest) {
      stopCamera()
      notify('Camera unavailable. Upload a QR image or enter the card code.')
    }
  }
}
const total = items => round(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
class MenuChangedError extends Error {}

function paintCart() {
  const items = [...orderCart.values()]
  document.querySelector('#order-items').innerHTML = items.length ? `<ul class="checkout-cart">
    ${items.map(item => `<li><span><strong>${e(item.name)}</strong><small>${item.quantity} × ${money(item.price)}</small></span>
      <strong>${money(round(item.quantity * item.price))}</strong>
      <button type="button" class="button text" data-action="remove-order-item" data-id="${e(item.id)}" aria-label="Remove one ${e(item.name)}">−</button>
    </li>`).join('')}</ul>` : '<p>No items added.</p>'
  document.querySelector('#order-total').textContent = money(total(items))
  document.querySelector('#order-submit').disabled = !items.length || !findStudentByCode(data, scannedCode)
}

function addToOrder(item) {
  const quantity = (orderCart.get(item.id)?.quantity ?? 0) + 1
  if (quantity > 99) throw new Error('You can add up to 99 of the same item in one order.')
  orderCart.set(item.id, { ...item, quantity })
  paintCart()
}

function refreshOrder() {
  refreshWorkspace()
  for (const [id, item] of orderCart) {
    if (item.manual) {
      if (data.canteenMenuEnabled) orderCart.delete(id)
      continue
    }
    const current = data.canteenMenuEnabled && data.canteenMenu.find(entry => entry.id === id)
    if (current) orderCart.set(id, { ...current, quantity: item.quantity })
    else orderCart.delete(id)
  }
  render()
}
function finish(message) {
  dialog.close()
  render()
  notify(message)
}
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]')
  if (!button) return
  event.preventDefault()
  const { action, id } = button.dataset
  try {
    switch (action) {
      case 'home': return navigate(portal, nav[portal][0][0])
      case 'logout':
        sessionStorage.removeItem(roleKey)
        scannedCode = ''
        navigate(null)
        return document.querySelector('#login-form select').focus()
      case 'nav':
        if (id === 'messages' || nav[portal].some(([allowed]) => id === allowed)) return navigate(portal, id)
        break
      case 'message-peer':
        if (page === 'messages' && messagePeers(portal).includes(id) && id !== messagePeer) {
          const form = document.querySelector('#message-form')
          form.querySelector('.error').textContent = ''
          messagePeer = id
          form.elements.message.value = messageDrafts.get(messagePeer) ?? ''
          refreshMessages({ resetScroll: true })
        }
        return
      case 'view-sales-day':
        if (portal !== 'merchant' && portal !== 'admin') return
        salesReportDay = id
        return navigate(portal, 'records')
      case 'view-sale': {
        if (portal !== 'merchant' && portal !== 'admin') return
        refreshWorkspace()
        const sale = data.sales.find(item => item.id === id)
        if (!sale) return notify('This order is no longer available.')
        return modal('Sales receipt', saleReceipt(sale))
      }
      case 'download-sales-report': {
        if (portal !== 'merchant') return
        button.disabled = true
        try {
          const { downloadDailySales } = await import('./daily-sales-pdf.js')
          if (portal !== 'merchant') return
          refreshWorkspace()
          const report = groupSalesByDay(data.sales).find(day => day.day === id)
          if (!report) return notify('No sales are available for this date.')
          downloadDailySales(report)
        } finally {
          button.disabled = false
        }
        return
      }
      case 'submit-settlement': {
        if (portal !== 'merchant') return
        refreshWorkspace()
        const batch = availableSalesDays(data).find(item => item.day === id)
        if (!batch) {
          render()
          return notify('No sales are ready to submit for this day.')
        }
        return modal('Submit daily sales', settlementSubmitForm(batch))
      }
      case 'review-settlement': {
        if (portal !== 'admin') return
        refreshWorkspace()
        const batch = settlements(data).find(item => item.id === id && item.status === 'pending')
        if (!batch) {
          render()
          return notify('This submission has already been decided.')
        }
        return modal('Review settlement', settlementReviewForm(batch))
      }
      case 'add-order-item': {
        if (portal !== 'merchant' || page !== 'checkout' || pendingForms.has(app.querySelector('#order-form'))) return
        const item = data.canteenMenuEnabled && data.canteenMenu.find(entry => entry.id === id)
        if (!item || item.revision !== Number(button.dataset.revision)) {
          refreshOrder()
          return notify('The menu changed. Choose the item at its current price.')
        }
        return addToOrder(item)
      }
      case 'remove-order-item': {
        if (portal !== 'merchant' || page !== 'checkout' || pendingForms.has(app.querySelector('#order-form'))) return
        const item = orderCart.get(id)
        if (!item) return
        if (item.quantity === 1) orderCart.delete(id)
        else orderCart.set(id, { ...item, quantity: item.quantity - 1 })
        paintCart()
        app.querySelector(`[data-action="remove-order-item"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
        return
      }
      case 'add-menu-item':
        if (portal !== 'merchant' || !data.canteenMenuEnabled) return
        return modal('Add food item', menuItemForm())
      case 'edit-menu-item':
      case 'remove-menu-item': {
        if (portal !== 'merchant') return
        refreshWorkspace()
        const item = data.canteenMenu.find(entry => entry.id === id)
        if (!data.canteenMenuEnabled || !item) {
          render()
          return notify('This item is no longer available to edit.')
        }
        return action === 'edit-menu-item' ? modal('Edit food item', menuItemForm(item)) : modal('Remove food item', removeMenuItemForm(item))
      }
      case 'help-chat':
        if (!isHelpRole(portal)) return
        modal('Help chat', supportChatMarkup(portal))
        setupSupportChat(dialog, portal, () => {
          dialog.close()
          navigate(portal, 'messages')
        })
        return
      case 'replace-qr':
        if (portal !== 'parent') return
        refreshWorkspace()
        if (!data.children.length) return notify('Add a child before replacing a QR.')
        if (id && !data.children.some(item => item.id === id)) return notify('The child account is no longer available.')
        return modal('QR Lost/Replacement', replacementForm(data, id))
      case 'close': return dialog.close()
      case 'buy': return await buy()
      case 'cancel-payment':
        await update(state => {
          if (state.pending?.id !== id) throw new Error('This payment is no longer pending.')
          state.pending = null
        })
        return finish('Payment cancelled.')
      case 'pay': {
        let amount
        await update(state => {
          if (state.pending?.id !== id) throw new Error('This payment is no longer pending.')
          amount = state.pending.amount
          state.wallet = round(state.wallet + amount)
          state.pending = null
          log(state, 'topup', 'Wallet top-up', 'Simulated QR payment', amount)
        })
        return finish(`${points(amount)} points added to your wallet.`)
      }
      case 'download-ssm':
        if (portal !== 'admin') return
        await refreshMerchantAccount()
        if (!merchantAccount) return notify('No SSM document has been submitted on this browser.')
        return downloadSsm(merchantAccount.document)
      case 'child':
        modal('Add child', `<p>Create a reusable QR card for your child.</p><form id="child-form">${field('Child’s full name', 'name', 'text', 'maxlength="80"')}${schoolField}<div class="fields">${field('Class', 'classroom', 'text', 'maxlength="50"')}${field('Year / Form', 'year', 'text', 'maxlength="25"')}</div>${field('Child’s photo', 'photo', 'file', 'accept="image/*"')}${submit('Create QR card')}</form>`)
        setupSchoolPicker(dialog.querySelector('.school-picker'), data.children.map(child => child.school))
        return
      case 'daily-limit': {
        if (portal !== 'parent') return
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child) return notify('The child account is no longer available.')
        const { spent } = dailySpending(child, data.sales)
        return modal('Daily spending limit', `<p>${e(child.name)} has used ${points(spent)} pts today. Spending resets at midnight Malaysia time.</p>
          <form id="daily-limit-form" data-id="${e(id)}" data-parent-id="${e(data.parent.id ?? 'demo-parent')}">
            <label>Daily limit (points)<input name="limit" type="number" inputmode="decimal" min="0" step="0.01"
              value="${child.dailyLimit ?? ''}" aria-describedby="daily-limit-hint"></label>
            <p id="daily-limit-hint">Leave blank for no limit, or enter 0 to pause paid purchases.</p>
            ${submit('Save limit')}
          </form>`)
      }
      case 'allocate': {
        const child = data.children.find(item => item.id === id)
        if (!child) return notify('The child account is no longer available.')
        return modal(`Allocate to ${e(child.name)}`, `<p>${points(data.wallet)} pts available in your parent wallet.</p><form id="allocate-form" data-id="${e(id)}">${field('Points to allocate', 'amount', 'number', 'min="1" step="1"')}${submit('Allocate points')}</form>`)
      }
      case 'qr': {
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child) return notify('The child account is no longer available.')
        return await showCard(child)
      }
      case 'print-qr':
      case 'download':
      case 'download-pdf': {
        const canvas = dialog.querySelector('#student-qr')
        const pdf = action === 'download-pdf' ? await import('jspdf') : null
        if (!dialog.open || !canvas?.isConnected) return
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child || canvas.dataset.cardId !== id || canvas.dataset.code !== cardCode(child)) {
          dialog.close()
          render()
          return notify('This QR is no longer current. Open the child card again.')
        }
        if (pdf) return downloadQrPdf(canvas, pdf.jsPDF)
        if (action === 'print-qr') return printQr(canvas)
        return downloadQrPng(canvas)
      }
      case 'camera': return await startCamera()
    }
  } catch (error) {
    notify(error.message || 'Something went wrong. Please try again.')
  }
})
document.addEventListener('input', event => {
  if (event.target.id === 'parent-search-query') {
    if (portal !== 'admin') return
    parentSearchTerm = event.target.value
    refreshParentSearch()
    paintIcons()
    return
  }
  const form = event.target.form
  if (form?.id === 'message-form') messageDrafts.set(messagePeer, event.target.value)
  if (form?.id === 'buy-form') document.querySelector('#pay-amount').textContent = money(Number(event.target.value) || 0)
})
document.addEventListener('change', async event => {
  const form = event.target.form
  if (form?.id === 'replace-qr-form') {
    if (event.target.name === 'child') form.elements.confirm.checked = false
    form.querySelector('[type="submit"]').disabled = !form.elements.child.value || !form.elements.confirm.checked
    return
  }
  if (event.target.id === 'sales-report-day' && page === 'records') {
    salesReportDay = event.target.value
    render()
    app.querySelector('#sales-report-day')?.focus({ preventScroll: true })
    return
  }
  if (event.target.id === 'canteen-menu-toggle' && portal === 'merchant' && page === 'settings') {
    const toggle = event.target
    toggle.disabled = true
    try {
      await setMenuEnabled(portal, toggle.checked)
      if (portal === 'merchant' && page === 'settings') {
        render()
        document.querySelector('#canteen-menu-toggle').focus({ preventScroll: true })
      }
    } catch (error) {
      toggle.checked = data.canteenMenuEnabled
      toggle.disabled = false
      notify(error.message)
    }
    return
  }
  if (form?.id === 'login-form' && event.target.name === 'role') {
    loginRole = event.target.value
    form.elements.email.value = ''
    form.querySelector('.error').textContent = ''
    updateLoginControls()
    if (loginRole === 'merchant') {
      await refreshMerchantAccount()
      if (loginRole === 'merchant') updateLoginControls()
    }
    return
  }
  if (event.target.id === 'style-version') {
    const style = event.target.value
    if (!Object.hasOwn(styles, style)) return
    selectedStyle = style
    themeSheet.textContent = themeCss[style]
    localStorage.setItem(styleKey, style)
    return
  }
  if (event.target.id === 'transaction-filter') {
    const kind = event.target.value
    const entries = kind === 'all' ? data.activity : data.activity.filter(item => item.kind === kind)
    document.querySelector('#transaction-results').innerHTML = activity(Infinity, entries)
    paintIcons()
    return
  }
  if (event.target.id !== 'scan-file' || !event.target.files[0]) return
  try {
    const bitmap = await createImageBitmap(event.target.files[0])
    const result = decode(bitmap, bitmap.width, bitmap.height)
    bitmap.close()
    if (portal !== 'merchant' || page !== 'checkout') return
    if (result) findCard(result)
    else notify('No QR code could be read from that image.')
  } catch {
    notify('Unable to open that QR image.')
  } finally {
    event.target.value = ''
  }
})
document.addEventListener('submit', async event => {
  const form = event.target
  event.preventDefault()
  if (pendingForms.has(form)) return
  pendingForms.add(form)
  const values = Object.fromEntries(new FormData(form))
  const value = key => values[key].trim()
  try {
    switch (form.id) {
      case 'login-form': {
        const role = values.role
        if (portal || !Object.hasOwn(roles, role)) return
        loginRole = role
        refreshWorkspace()
        if (role === 'merchant') await refreshMerchantAccount()
        if (role !== loginRole || !form.isConnected) return
        if (role !== 'admin') {
          const email = registeredEmail(role)
          if (!email) return openRegistration(role)
          updateLoginControls()
          if (values.email?.trim().toLowerCase() !== email.toLowerCase()) {
            throw new Error('Use the email you registered with.')
          }
        }
        sessionStorage.setItem(roleKey, role)
        navigate(role, nav[role][0][0])
        const title = app.querySelector('h1')
        title.tabIndex = -1
        title.focus()
        return
      }
      case 'message-form': {
        const kind = event.submitter?.value || 'message'
        sendMessage(portal, messagePeer, kind, value('message'))
        messageDrafts.delete(messagePeer)
        form.reset()
        form.querySelector('.error').textContent = ''
        refreshMessages({ resetScroll: true })
        return notify(kind === 'notification' ? 'Notification sent.' : 'Message sent.')
      }
      case 'submit-settlement-form':
        await submitSettlement(portal, form.dataset.day, form.dataset.sales)
        return finish('Sales points submitted to Jomkumpul.')
      case 'review-settlement-form':
        await reviewSettlement(portal, form.dataset.id, value('status'), value('note'))
        return finish('Settlement status saved.')
      case 'manual-food-form': {
        if (portal !== 'merchant' || page !== 'checkout' || pendingForms.has(app.querySelector('#order-form'))) return
        if (data.canteenMenuEnabled) {
          refreshOrder()
          return notify('The food menu is now enabled. Tap an item to add it.')
        }
        const details = foodItem(value('name'), value('price'))
        const id = `manual-${JSON.stringify([details.name, details.price])}`
        addToOrder({ id, ...details, manual: true })
        form.reset()
        form.querySelector('.error').textContent = ''
        form.elements.name.focus({ preventScroll: true })
        return
      }
      case 'menu-item-form':
        await saveMenuItem(portal, {
          id: form.dataset.id, revision: Number(form.dataset.revision), name: value('name'), rawPrice: value('price'), category: value('category'),
        })
        return finish(form.dataset.id ? 'Food item updated.' : 'Food item added.')
      case 'remove-menu-item-form':
        await removeMenuItem(portal, form.dataset.id, Number(form.dataset.revision))
        return finish('Food item removed from the menu.')
      case 'replace-qr-form': {
        const childId = value('child')
        await replaceQr(portal, {
          parentId: form.dataset.parentId, childId,
          previousCode: form.elements.child.selectedOptions[0]?.dataset.code,
          confirmed: values.confirm === 'on', reason: value('reason'), detail: value('details'),
        })
        if (portal !== 'parent') return
        if (!dialog.open || !form.isConnected) {
          render()
          return
        }
        navigate(portal, 'children')
        const child = data.children.find(item => item.id === childId)
        if (!child) {
          dialog.close()
          return notify('The child account is no longer available.')
        }
        await showCard(child)
        const title = dialog.querySelector('#dialog-title')
        title.tabIndex = -1
        title.focus()
        return notify('New QR ready. The old code no longer works.')
      }
      case 'register-form': {
        if (portal || loginRole !== 'parent') return
        const name = value('name')
        const contact = registrationContact(name, value('email'), value('phone'))
        await update(state => {
          if (state.parent.id) throw new Error('A parent is already registered. Close this form and log in.')
          const savedWorkspace = localStorage.getItem(workspaceStorageKey) !== null
          state.parent = { id: savedWorkspace ? 'demo-parent' : crypto.randomUUID(), name, ...contact }
          if (!savedWorkspace) Object.assign(state, {
            wallet: 0, children: [], activity: [], sales: [], pending: null, replacementRequests: [],
          })
        })
        finish('Parent account created. Log in with your registered email.')
        app.querySelector('#login-email')?.focus({ preventScroll: true })
        return
      }
      case 'register-merchant-form': {
        if (portal || loginRole !== 'merchant') return
        const company = value('company')
        const contact = registrationContact(company, value('email'), value('phone'))
        try {
          merchantAccount = await registerMerchant({ company, ...contact, file: values.ssm })
        } catch (error) {
          await refreshMerchantAccount()
          updateLoginControls()
          throw error
        }
        registrationChannel?.postMessage('registered')
        finish('Merchant account created. Log in with your registered email.')
        app.querySelector('#login-email')?.focus({ preventScroll: true })
        return
      }
      case 'buy-form': {
        const amount = Number(values.points)
        if (!Number.isInteger(amount) || amount < 1 || amount > 10000) return
        await update(state => {
          state.pending ??= { id: crypto.randomUUID(), amount }
        })
        return await showPayment(data.pending)
      }
      case 'child-form': {
        const name = value('name')
        if (![name, value('school'), value('classroom'), value('year')].every(Boolean)) throw new Error('Complete all student details.')
        const image = await loadPhoto(values.photo)
        if (!form.isConnected || !dialog.open) return
        const id = `JK-${crypto.randomUUID().toUpperCase()}`
        await update(state => {
          if (state.children.some(child => normalizedName(child.name) === normalizedName(name))) {
            throw new Error('A QR card already exists for this name. Use QR Lost/Replacement if the card is missing.')
          }
          state.children.push({ id, name, school: value('school'), classroom: value('classroom'), year: value('year'), photo: image, balance: 0 })
        })
        render()
        return await showCard(data.children.find(child => child.id === id))
      }
      case 'daily-limit-form': {
        const rawLimit = value('limit')
        await saveDailyLimit(portal, { parentId: form.dataset.parentId, childId: form.dataset.id, rawLimit })
        return finish(rawLimit === '' ? 'Daily limit removed.' : 'Daily limit saved.')
      }
      case 'allocate-form': {
        const amount = Number(values.amount)
        let childName
        if (!Number.isInteger(amount) || amount < 1) throw new Error('Enter a whole number of points.')
        await update(state => {
          const child = state.children.find(item => item.id === form.dataset.id)
          if (!child) throw new Error('The child account is no longer available.')
          if (amount > state.wallet) throw new Error('Your parent wallet has insufficient points.')
          state.wallet = round(state.wallet - amount)
          child.balance = round(child.balance + amount)
          childName = child.name
          log(state, 'allocation', 'Points allocated', child.name, -amount)
        })
        return finish(`Allocated ${points(amount)} points to ${childName}.`)
      }
      case 'scan-form': return findCard(value('code'))
      case 'order-form': {
        const code = scannedCode
        const menuEnabled = data.canteenMenuEnabled
        const order = [...orderCart.values()]
        if (!code || !order.length) throw new Error('Find a student card and select at least one food item.')
        let saleDay
        await update(state => {
          const child = findStudentByCode(state, code)
          if (!child) throw new Error('This QR is no longer active. Scan the current card.')
          if (menuEnabled !== state.canteenMenuEnabled) throw new MenuChangedError('The menu setting changed. Review the order before charging.')
          const items = order.map(({ id, revision, quantity, manual, name, price }) => {
            if (manual) return { name, price, quantity }
            const item = state.canteenMenu.find(entry => entry.id === id)
            if (!item || item.revision !== revision) throw new MenuChangedError('The menu changed. Review the updated order before charging.')
            return { name: item.name, price: item.price, quantity }
          })
          const amount = total(items)
          if (child.balance < amount) throw new Error('The student card has insufficient points.')
          const now = new Date()
          const { remaining } = dailySpending(child, state.sales, now)
          if (remaining !== null && amount > remaining) {
            throw new Error(`Daily limit exceeded. This child has ${points(remaining)} pts left today.`)
          }
          child.balance = round(child.balance - amount)
          saleDay = spendingDay(now)
          state.sales.unshift({ id: crypto.randomUUID(), childId: child.id, child: child.name, classroom: child.classroom, school: child.school, parent: state.parent.name, phone: state.parent.phone, items, total: amount, date: now.toISOString() })
          log(state, 'sale', 'Canteen purchase', `${child.name} · ${items.map(item => item.name).join(', ')}`, -amount)
        })
        scannedCode = ''
        salesReportDay = saleDay
        navigate('merchant', 'records')
        return notify('Purchase recorded and student balance updated.')
      }
    }
  } catch (error) {
    if (error instanceof MenuChangedError && form.isConnected) refreshOrder()
    const target = form.querySelector('.error')
    if (target) target.textContent = error.message
    else notify(error.message)
  } finally {
    pendingForms.delete(form)
  }
})
window.addEventListener('storage', event => {
  if (event.storageArea !== localStorage) return
  if (event.key === workspaceStorageKey) {
    const oldMenuEnabled = data.canteenMenuEnabled
    refreshWorkspace()
    if (!portal) {
      updateLoginControls()
      return
    }
    if (page === 'checkout' && oldMenuEnabled !== data.canteenMenuEnabled) {
      stopCamera()
      refreshOrder()
      notify('The food menu setting changed. Review the order before charging.')
    }
    refreshLowWalletAlert()
    refreshDailySpending()
    if (currentParentAccountId() !== messageParentId) {
      if (portal === 'parent') messageDrafts.clear()
      else messageDrafts.delete('parent')
      if (page === 'messages' && (portal === 'parent' || messagePeer === 'parent')) {
        document.querySelector('#message-form').reset()
      }
      refreshMessages({ resetScroll: true })
    }
    const canvas = dialog.querySelector('#student-qr')
    const child = canvas && data.children.find(item => item.id === canvas.dataset.cardId)
    if (dialog.open && canvas && (!child || canvas.dataset.code !== cardCode(child))) {
      dialog.close()
      notify('This QR was replaced. Open the child card for its current code.')
    }
    if (portal === 'admin' && app.querySelector('#parent-search-query') === document.activeElement) {
      refreshParentSearch()
      paintIcons()
      return
    }
    if (!dialog.open && (page === 'records' || page === 'children' || page === 'accounts' || page === 'dashboard' || page === 'settings' || page === 'settlements')) render()
    return
  }
  if (!portal || !event.key?.startsWith(messagePrefix)) return
  if (!event.oldValue && event.newValue) {
    const incoming = JSON.parse(event.newValue)
    if (incoming.to === portal && (incoming.parentId === null || incoming.parentId === messageParentId)) {
      notify(`New ${incoming.kind} from ${roles[incoming.from]}.`)
    }
  }
  refreshMessages()
})
dialog.addEventListener('close', () => {
  if (page === 'settlements' && !dialog.open) render()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return
  updatePortalClock()
  if (page === 'messages') refreshMessages()
})
const registrationChannel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('jomkumpul-merchant-registration') : null
registrationChannel?.addEventListener('message', async () => {
  await refreshMerchantAccount()
  if (!portal) updateLoginControls()
  const details = app.querySelector('#merchant-registration-details')
  if (details) {
    details.innerHTML = merchantRegistrationDetails()
    paintIcons()
  }
})
setInterval(updatePortalClock, 1000)
render()
setTimeout(async () => {
  await refreshMerchantAccount()
  loading = false
  const savedRole = sessionStorage.getItem(roleKey)
  loginRole = Object.hasOwn(roles, savedRole) ? savedRole : ''
  if (loginRole === 'admin' || registeredEmail(loginRole)) {
    navigate(loginRole, nav[loginRole][0][0])
  } else {
    sessionStorage.removeItem(roleKey)
    render()
  }
}, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1250)
