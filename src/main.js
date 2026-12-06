import { language, languages, locale, setLanguage, t } from './i18n.js'
import { theme, themes, highlight, highlights, setTheme, toggleTheme, setHighlight } from './appearance.js'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { createIcons,
  QrCode, UsersRound, ReceiptText, Store, ScanLine, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Check, ChevronRight, UserRound, X, Download, Upload, Printer, LogIn, LogOut, MessageSquare, Bell, Send, ClipboardCheck, Settings,
  Utensils, CupSoda, Cookie, Globe, Menu, Moon, Lightbulb, Share2, ArrowUp, Palette, Smartphone, Copy,
} from 'lucide'
import '@fontsource-variable/roboto/wght.css'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-tamil/wght.css'
import { data, update, log, money, points, dateLabel, round, cardCode, findStudentByCode, refreshWorkspace, workspaceStorageKey, currentParentAccountId, escapeHtml as e } from './store.js'
import { roles, messagePrefix, messagePeers, getMessages, sendMessage, markMessagesRead, renderThread } from './messages.js'
import { replaceQr, replacementSection, replacementForm } from './qr-replacements.js'
import {
  checkoutMenu, menuItemForm, menuList, removeMenuItem,
  removeMenuItemForm, saveMenuItem, setMenuEnabled,
} from './canteen-menu.js'
import { enterPosKey, posItem, posKeypad } from './pos-keypad.js'
import { printQr, downloadQrPng, downloadQrPdf } from './qr-output.js'
import { dailySpending, saveDailyLimit, spendingDay } from './daily-limits.js'
import {
  availableSalesDays, settlements, submitSettlement, reviewSettlement, availableSettlements,
  settlementHistory, settlementSubmitForm, settlementReviewForm,
} from './settlements.js'
import { downloadSsm, getMerchantRegistration, registerMerchant } from './merchant-registration.js'
import { groupSalesByDay, orderItemName, saleReceipt } from './sales-reports.js'
import { schoolField, setupSchoolPicker } from './school-picker.js'
import { supportChatMarkup, setupSupportChat } from './support-chat.js'
import { isHelpRole } from './support-guide.js'
import solarIcons from './solar-icons.json'
import campusLogo from './brand/campus-responsive-logo.webp'
import campusIllustration from './brand/campus-responsive-hero.webp'
import officialIcon from './brand/jomkumpul-icon.png'
import canteenArtwork from './brand/running-mascot.png'
import studentArtwork from './brand/schoolboy-mascots.png'
import 'bootstrap/dist/css/bootstrap.min.css'
import './campus.css'
import './style.css'
import './shell.css'

const clockFormat = () => new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : locale(), {
  timeZone: 'Asia/Kuala_Lumpur', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})
let portalClockFormat = clockFormat()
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
let transactionKind = 'all'
let messagePeer
const messageDrafts = new Map()
let messageParentId
let loading = true
let scannedCode = ''
const orderCart = new Map()
let posCategory = ''
let posPrice = ''
let orderPending = false
let stream
let frame
let toastTimer
let lastSpendingDay
let installPrompt
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault()
  installPrompt = event
})
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const btn = (label, action, glyph, style = 'primary', id = '') => `<button type="button" class="btn button ${style}" data-action="${action}" ${id ? `data-id="${e(id)}"` : ''}>${glyph ? icon(glyph) : ''}${label}</button>`
const photo = (child, cls = 'avatar') => child.photo ? `<img class="${cls}" src="${e(child.photo)}" alt="">` : `<span class="${cls} initials">${e(child.name.slice(0, 1))}</span>`
const campusBrand = `<img class="official-wordmark" src="${e(campusLogo)}" width="655" height="225" alt="Jomkumpul Campus">`
const campusArtwork = className => `<img class="${className}" src="${e(campusIllustration)}" width="1643" height="957" alt="">`
const nav = {
  admin: [['dashboard', 'layout-dashboard', 'Dashboard'], ['accounts', 'users-round', 'Accounts'], ['transactions', 'wallet', 'Transactions'], ['records', 'receipt-text', 'Sales records'], ['settlements', 'clipboard-check', 'Settlements']],
  parent: [['overview', 'layout-dashboard', 'Overview'], ['wallet', 'wallet', 'My wallet'], ['children', 'users-round', 'My children'], ['activity', 'history', 'Activity']],
  merchant: [['checkout', 'scan-line', 'Checkout'], ['settings', 'settings', 'Settings'], ['records', 'receipt-text', 'Sales records'], ['settlements', 'clipboard-check', 'Settlements']],
}
const messagesNav = ['messages', 'message-square', 'Messages']
const roleIcons = { admin: 'layout-dashboard', parent: 'users-round', merchant: 'store' }
const railArtwork = [campusIllustration, canteenArtwork, studentArtwork]
const featuredPages = {
  admin: ['records', 'Choose a date or open an order to view its receipt.'],
  parent: ['activity', 'Track top-ups, allocations, and canteen purchases.'],
  merchant: ['settlements', 'Submit completed daily sales points to Jomkumpul and track each decision.'],
}
const icons = {
  QrCode, UsersRound, ReceiptText, Store, ScanLine, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Check, ChevronRight, UserRound, X, Download, Upload, Printer, LogIn, LogOut, MessageSquare, Bell, Send, ClipboardCheck, Settings,
  Utensils, CupSoda, Cookie, Globe, Menu, Moon, Lightbulb, Share2, ArrowUp, Palette, Smartphone, Copy,
}
const headerObserver = new IntersectionObserver(([entry]) => {
  if (!entry.target.isConnected) return
  const header = app.querySelector('.compact-header')
  if (!header) return
  const show = !entry.isIntersecting && entry.boundingClientRect.bottom <= 0
  header.toggleAttribute('inert', !show)
  header.classList.toggle('is-visible', show)
})

function observeHeader() {
  const header = app.querySelector('.page-chrome')
  if (header) headerObserver.observe(header)
}
function paintIcons() {
  for (const placeholder of document.querySelectorAll('i[data-lucide]')) {
    const name = placeholder.dataset.lucide
    if (!Object.hasOwn(solarIcons, name)) continue
    placeholder.outerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" class="solar-icon" aria-hidden="true">${solarIcons[name]}</svg>`
  }
  createIcons({ icons })
}
function refreshDailySpending(now = new Date()) {
  for (const label of app.querySelectorAll('[data-daily-child]')) {
    const child = data.children.find(item => item.id === label.dataset.dailyChild)
    label.hidden = !child || (portal === 'merchant' && child.dailyLimit == null)
    if (label.hidden) continue
    const { spent, remaining } = dailySpending(child, data.sales, now)
    if (portal === 'merchant') {
      label.textContent = t('{0} pts left under today’s limit', [points(remaining)])
    } else if (remaining === null) {
      label.textContent = t('{0} pts used today · No daily limit', [points(spent)])
    } else {
      label.textContent = t('{0} of {1} pts used today · {2} pts left', [points(spent), points(child.dailyLimit), points(remaining)])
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
    transactionKind = 'all'
  }
  if (nextPortal !== 'merchant' || nextPage !== 'checkout') {
    orderCart.clear()
    posCategory = ''
    posPrice = ''
  }
  portal = nextPortal
  page = nextPage
  if (portal) refreshWorkspace()
  render()
  window.scrollTo(0, 0)
}
function heading(kicker, title, subtitle, button = '') {
  const home = page === nav[portal][0][0]
  if (home) {
    return `<header class="page-heading"><div class="page-heading-copy"><p class="eyebrow">${kicker}</p><h1>${title}</h1></div></header>
      ${featureRail([...nav[portal].slice(1, 3), messagesNav], 'nav')}
      <div class="panel welcome-panel"><div><p class="eyebrow">${t('Campus workspace')}</p><p class="welcome-summary">${subtitle}</p></div>
        <span class="welcome-icon">${icon('sparkles')}</span></div>`
  }
  return `<header class="page-heading">
    <div class="page-heading-copy"><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${subtitle}</p></div>
    ${button}
  </header>`
}
function lowWalletAlert() {
  return `<aside id="low-wallet-alert" aria-label="${t('Wallet alert')}" hidden>
    <span class="activity-icon topup">${icon('bell')}</span>
    <div class="wallet-alert-copy"><strong>${t('Low points')}</strong><p role="status">${t('Your wallet has {0} points, below {1}.', ['<strong data-wallet-balance></strong>', lowWalletThreshold])}</p></div>
    ${btn(t('Top up wallet'), 'buy', 'plus', 'outline')}
  </aside>`
}

function refreshLowWalletAlert() {
  const alert = app.querySelector('#low-wallet-alert')
  if (!alert) return
  alert.hidden = data.wallet >= lowWalletThreshold
  if (!alert.hidden) alert.querySelector('[data-wallet-balance]').textContent = points(data.wallet)
}
function walletCard() {
  return `<article class="card wallet-card"><div class="wallet-decoration" aria-hidden="true">${icon('wallet')}</div><div class="wallet-content">
    <div class="wallet-label"><span class="wallet-icon">${icon('wallet')}</span> ${t('Jomkumpul wallet')}</div>
    <div class="balance-caption">${t('AVAILABLE BALANCE')}</div><div class="balance">${points(data.wallet)} <span>${t('pts')}</span></div>
    <div class="wallet-bottom">${btn(t('Buy points'), 'buy', 'plus', 'white')}<span>${t('1 point = RM1')}</span></div>
  </div></article>`
}
function childCards(canAllocate = true) {
  if (!data.children.length) return `<div class="empty">${canAllocate ? t('Add a child to create their school QR card.') : t('No child cards to display.')}</div>`
  return `<div class="child-grid">${data.children.map(child => `<article class="child-card">
    <div class="child-head">${photo(child)}<div><h3>${e(child.name)}</h3><p>${e(child.classroom)} · ${e(child.school)}</p></div></div>
    <div class="child-balance"><span>${t('Card balance')}</span><strong>${points(child.balance)} <small>${t('pts')}</small></strong></div>
    ${canAllocate ? `<p class="daily-spending" data-daily-child="${e(child.id)}"></p>` : ''}
    <div class="child-actions">${btn(t('View QR'), 'qr', 'qr-code', 'outline', child.id)}${canAllocate ? btn(t('Allocate'), 'allocate', 'arrow-up-right', 'soft', child.id) + btn(t('Daily limit'), 'daily-limit', '', 'outline', child.id) : ''}</div>
  </article>`).join('')}</div>`
}
function activity(limit = Infinity, entries = data.activity) {
  const activityIcons = { sale: 'shopping-bag', allocation: 'arrow-up-right', topup: 'plus' }
  if (!entries.length) return `<div class="empty">${t('No transactions to display.')}</div>`
  const sales = new Map(data.sales.map(sale => [sale.id, sale]))
  return `<div class="activity-list">${entries.slice(0, limit).map(item => {
    const sale = sales.get(item.saleId)
    const detail = sale ? `${sale.child} · ${sale.items.map(orderItemName).join(', ')}` : item.kind === 'topup' ? t(item.detail) : item.detail
    return `<div class="activity-item">
    <span class="activity-icon ${item.kind}">${icon(activityIcons[item.kind])}</span><div><strong>${e(t(item.title))}</strong><small>${e(detail)}</small></div>
    <span class="activity-date">${dateLabel(item.date)}</span><strong class="amount ${item.amount > 0 ? 'positive' : ''}">${t('{0} pts', [(item.amount > 0 ? '+' : item.amount < 0 ? '−' : '') + points(Math.abs(item.amount))])}</strong>
    </div>`
  }).join('')}</div>`
}
function overview() {
  return heading(t('PARENT DASHBOARD'), t('Hello, {0}!', [e(data.parent.name)]), t('Manage school spending and keep your children ready for the canteen.')) +
    `<div class="row g-3 top-grid"><div class="col-12 col-xl-7">${walletCard()}</div><div class="col-12 col-xl-5"><article class="card guide h-100">
      <span class="guide-icon">${icon('sparkles')}</span><h2>${t('How it works')}</h2>
      <ol><li><span>${icon('wallet')}</span> ${t('Buy points for your wallet')}</li><li><span>${icon('arrow-up-right')}</span> ${t('Allocate points to a child’s QR card')}</li><li><span>${icon('qr-code')}</span> ${t('Scan the card at the canteen')}</li></ol>
    </article></div></div>
    <section><div class="section-title"><div><h2>${t('My children')}</h2><p>${t('Manage QR cards and school spending balances.')}</p></div>${btn(t('Add child'), 'child', 'plus', 'outline')}</div>${childCards()}</section>
    <section><div class="section-title"><h2>${t('Recent activity')}</h2>${btn(t('View all'), 'nav', 'arrow-right', 'text', 'activity')}</div>${activity(3)}</section>`
}
function checkout() {
  const child = findStudentByCode(data, scannedCode)
  return heading(t('MERCHANT DASHBOARD'), t('Canteen checkout'), t('Scan a student’s QR card and record their food purchase.')) +
    `<div class="merchant-grid"><article class="panel checkout-student"><h2>${t('Student QR card')}</h2>
    <form id="scan-form">
      <label>${t('Card code')}<input name="code" placeholder="${t('e.g. JK-RAJAN')}" required value="${e(scannedCode)}"></label>
      <div class="qr-actions">
        <button type="submit" class="button primary">${icon('qr-code')} ${t('QR Code')}</button>
        ${btn(t('Scan'), 'camera', 'scan-line', 'outline')}
        ${btn(t('Upload'), 'upload-qr', 'upload', 'outline')}
      </div>
    </form>
    <div id="camera-area" hidden><video playsinline muted></video></div>
    <input id="scan-file" type="file" accept="image/*" hidden>
    ${child ? `<div class="student">${photo(child)}<div><h3>${e(child.name)}</h3><p>${e(child.classroom)} · ${e(child.school)}</p><strong>${t('{0} pts available', [points(child.balance)])}</strong><p class="daily-spending" data-daily-child="${e(child.id)}" hidden></p></div></div>` : ''}</article>
    <article class="panel checkout-pos">
      <h2>${t('Enter an item')}</h2>
      ${posKeypad(posCategory, posPrice)}
      ${data.canteenMenuEnabled ? `<details id="checkout-menu" ${app.querySelector('#checkout-menu')?.open ? 'open' : ''}>
        <summary>${t('Food menu')}</summary>${checkoutMenu(data.canteenMenu)}
      </details>` : ''}
    </article>
    <article class="panel checkout-order">
      <form id="order-form">
        <h2>${t('Current order')}</h2><div id="order-items"></div>
        <div class="order-total"><strong>${t('Total')}</strong><strong id="order-total" role="status">RM0.00</strong></div>
        <button id="order-submit" class="button primary full" type="submit" disabled>${icon('check')} ${t('Complete purchase')}</button>
      </form>
    </article></div>`
}
function settingsPage() {
  return heading(t('MERCHANT DASHBOARD'), t('Settings'), t('Choose how to enter food items at checkout.')) +
    `<section class="panel menu-settings">
      <div class="menu-toggle">
        <label for="canteen-menu-toggle">${t('Enable food menu')}</label>
        <input id="canteen-menu-toggle" type="checkbox" role="switch" aria-describedby="menu-toggle-hint" ${data.canteenMenuEnabled ? 'checked' : ''}>
      </div>
      <p id="menu-toggle-hint">${t('The keypad is available at checkout with either setting.')}</p>
    </section>` +
    (data.canteenMenuEnabled ? `<section aria-labelledby="settings-menu-title"><div class="section-title"><h2 id="settings-menu-title">${t('Canteen menu')}</h2>${btn(t('Add item'), 'add-menu-item', 'plus')}</div>${menuList(data.canteenMenu)}</section>` : '')
}

function records() {
  const admin = portal === 'admin'
  const days = groupSalesByDay(data.sales)
  if (salesReportDay !== 'all' && !days.some(day => day.day === salesReportDay)) {
    salesReportDay = admin ? 'all' : days[0]?.day ?? 'all'
  }
  const report = days.find(day => day.day === salesReportDay)
  const sales = report?.sales ?? data.sales
  return heading(admin ? t('JOMKUMPUL PORTAL') : t('MERCHANT DASHBOARD'), t('Sales records'), t('Choose a date or open an order to view its receipt.')) +
    (days.length ? `<div class="panel sales-report-controls">
      <label>${t('Sales date')}<select id="sales-report-day">
        <option value="all" ${salesReportDay === 'all' ? 'selected' : ''}>${t('All dates')}</option>
        ${days.map(day => `<option value="${e(day.day)}" ${day.day === salesReportDay ? 'selected' : ''}>${dateLabel(day.date)}</option>`).join('')}
      </select></label>
      ${report ? `<p>${report.sales.length} ${t(report.sales.length === 1 ? 'order' : 'orders')} · <strong>${money(report.cents / 100)}</strong></p>` : ''}
      ${!admin && report ? btn(t('Download PDF'), 'download-sales-report', 'download', 'primary', report.day) : ''}
    </div>` : '') +
    (sales.length ? `<div class="table-wrap"><table><thead><tr><th>${t('Student')}</th><th>${t('Food order')}</th><th>${t('Parent contact')}</th><th>${t('Date')}</th><th>${t('Total')}</th><th>${t('Receipt')}</th></tr></thead><tbody>
      ${sales.map(sale => `<tr><td data-label="${t('Student')}"><strong>${e(sale.child)}</strong><small>${e(sale.classroom)} · ${e(sale.school)}</small></td>
        <td data-label="${t('Food order')}">${sale.items.map(item => `<div>${item.quantity} × ${e(orderItemName(item))} <small>${t('{0} each', [money(item.price)])}</small></div>`).join('')}</td>
        <td data-label="${t('Parent contact')}"><div>${e(sale.parent)}<small>${e(sale.phone)}</small></div></td>
        <td data-label="${t('Date')}"><span>${dateLabel(sale.date)}</span></td><td data-label="${t('Total')}"><strong>${money(sale.total)}</strong></td>
        <td data-label="${t('Receipt')}">${btn(t('View'), 'view-sale', '', 'outline', sale.id)}</td></tr>`).join('')}
    </tbody></table></div>` : `<div class="empty">${t('Completed purchases will appear here.')}</div>`)
}
function settlementsPage() {
  const admin = portal === 'admin'
  const subtitle = admin ? t('Review daily sales points submitted by Merchant.') : t('Submit completed daily sales points to Jomkumpul and track each decision.')
  return heading(admin ? t('JOMKUMPUL PORTAL') : t('MERCHANT DASHBOARD'), t('Daily settlements'), subtitle) +
    (admin ? '' : availableSettlements(data)) + settlementHistory(data, admin)
}
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.type = 'image/png'
favicon.href = officialIcon
document.head.append(favicon)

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
  form.querySelector('#login-submit-label').textContent = !role ? t('Continue') :
    role === 'admin' || needsEmail ? t('Log in') : role === 'parent' ? t('Register parent') : t('Register merchant')
}

async function refreshMerchantAccount() {
  try {
    merchantAccount = await getMerchantRegistration()
  } catch {
    merchantAccount = null
  }
}

function merchantRegistrationDetails() {
  if (!merchantAccount) return `<p>${t('No merchant registration on this browser.')}</p>`
  return `<strong>${e(merchantAccount.company)}</strong>
    <p>${e(merchantAccount.email)} · ${e(merchantAccount.phone)}</p>
    <p>${t('SSM submitted {0} · {1}', [dateLabel(merchantAccount.registeredAt), e(merchantAccount.document.name)])}</p>
    ${btn(t('Download SSM'), 'download-ssm', 'download', 'outline')}`
}

function languageSelect(id = 'portal-language') {
  return `<div class="language-control">${icon('globe')}<select class="form-select" id="${id}" aria-label="${t('Language')}">${Object.entries(languages)
    .map(([id, label]) => `<option value="${id}" lang="${id}" ${language === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div>`
}

function iconControl(label, action, glyph) {
  return `<button type="button" class="icon-button utility-tile" aria-label="${t(label)}" data-action="${action}">${icon(glyph)}</button>`
}

function pageChrome() {
  const brandLink = `<a class="brand" href="#" data-action="${portal ? 'home' : 'scroll-top'}">${campusBrand}</a>`
  return `<header class="page-chrome">
    <div class="container-fluid content-width chrome-inner">
      ${brandLink}
      <div class="chrome-actions">
        ${iconControl('Share Campus', 'share', 'share-2')}
        <button type="button" class="icon-button utility-tile theme-toggle" data-action="toggle-theme" aria-label="${t('Toggle color theme')}">
          <span class="light-theme-icon">${icon('moon')}</span><span class="dark-theme-icon">${icon('lightbulb')}</span>
        </button>
        ${iconControl('Open menu', 'menu', 'menu')}
      </div>
    </div>
  </header>
  <div class="compact-header" inert><div class="container-fluid content-width compact-inner">
    ${iconControl('Back to top', 'scroll-top', 'arrow-up')}
    ${brandLink}
    ${iconControl('Share Campus', 'share', 'share-2')}
  </div></div>
  <p class="container-fluid content-width offline-banner" role="status" ${navigator.onLine ? 'hidden' : ''}>${t('You are offline.')}</p>`
}

function featureRail(items, action) {
  return `<div class="feature-rail" role="region" aria-label="${t('Campus shortcuts')}">
    ${items.map(([id, , label], index) => `<button type="button" class="feature-tile" data-action="${action}" data-id="${id}" aria-label="${t(action === 'choose-role' ? 'Select {0}' : 'Open {0}', [t(label)])}">
      <img src="${e(railArtwork[index])}" alt="">
      <span class="feature-caption"><strong>${t(label)}</strong>${icon('arrow-right')}</span>
    </button>`).join('')}
  </div>`
}

function featuredPage() {
  const [id, description] = featuredPages[portal]
  const [, glyph, label] = nav[portal].find(([key]) => key === id)
  return `<section class="panel featured-page" aria-labelledby="featured-page-title">
    <span class="featured-illustration"><img src="${e(canteenArtwork)}" alt="" loading="lazy"></span>
    <div><h2 id="featured-page-title">${t(label)}</h2><p>${t(description)}</p>
      ${btn(t('View all'), 'nav', glyph, 'primary', id)}
    </div>
  </section>`
}

function contentFooter() {
  return `<footer class="container-fluid content-width campus-footer"><div class="footer-card">
    <div><strong>Jomkumpul Campus</strong><p>${t('Pay the Easy Way.')}</p></div>
    <div class="footer-actions">
      ${isHelpRole(portal) ? iconControl('Help chat', 'help-chat', 'message-square') : ''}
      ${iconControl('Share Campus', 'share', 'share-2')}
      ${iconControl('Back to top', 'scroll-top', 'arrow-up')}
    </div>
    ${portal ? '<time id="portal-clock"></time>' : ''}
  </div></footer>`
}

function entryScreen() {
  if (loading) return `<main class="splash">${campusBrand}<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><p role="status">${t('Loading your workspace…')}</p></main>`
  return `${pageChrome()}<main class="campus-entry container-fluid content-width">
    <div class="entry-layout row g-3 g-lg-0">
      <section class="col-lg-7" aria-labelledby="campus-hero-title">
        <div class="entry-feature">
          <div class="campus-hero-copy">
            <h1 id="campus-hero-title" class="campus-hero-title"><span>${t('Smart Pockets,')}</span> <span>${t('Smarter Students')}</span></h1>
            <p>${t('Pay the Easy Way.')}</p>
          </div>
          ${campusArtwork('entry-campus-hero')}
        </div>
      </section>
      <section class="entry-card col-lg-5" aria-labelledby="login-title">
        <div class="entry-form">
          <span class="entry-icon">${icon('log-in')}</span>
          <h2 id="login-title">${t('LOGIN')}</h2>
          ${languageSelect()}
          <form id="login-form">
            <label>${t('Login as')}<select class="form-select" name="role" required><option value="" disabled ${loginRole ? '' : 'selected'}>${t('Select a role')}</option>${Object.entries(roles).map(([id, label]) => `<option value="${id}" ${loginRole === id ? 'selected' : ''}>${t(label)}</option>`).join('')}</select></label>
            <label id="login-email-field" class="login-field-hidden">${t('Registered email')}<input class="form-control" id="login-email" name="email" type="email" maxlength="120" autocomplete="email" disabled></label>
            <p class="error" role="alert"></p>
            <button class="btn button primary full" type="submit"><span id="login-submit-label">${t('Continue')}</span> ${icon('arrow-right')}</button>
          </form>
          <small>${t('Demo access · registrations stay in this browser')}</small>
        </div>
      </section>
    </div>
    ${featureRail(Object.entries(roles).map(([id, label]) => [id, roleIcons[id], label]), 'choose-role')}
  </main>${contentFooter()}`
}

function parentSearch() {
  return `<section class="panel parent-search" aria-labelledby="parent-search-title">
    <h2 id="parent-search-title">${t('Find a parent')}</h2>
    <label for="parent-search-query">${t('Name or phone number')}</label>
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
    result.innerHTML = `<p>${t('No matching parent found.')}</p>`
    return
  }

  result.innerHTML = `<article class="parent-search-result">
    <h3>${e(data.parent.name)}</h3><p>${e(data.parent.phone)} · ${e(data.parent.email)}</p>
    <p>${t('{0} pts available in wallet', [points(data.wallet)])}</p>
    <h4>${t('Child QR cards')}</h4>${childCards(false)}
  </article>`
}

function adminDashboard() {
  const stats = [
    [t('Parent wallet'), t('{0} pts', [points(data.wallet)]), 'wallet'],
    [t('Child QR cards'), data.children.length, 'qr-code'],
    [t('Confirmed top-ups'), money(data.activity.filter(item => item.kind === 'topup').reduce((sum, item) => sum + item.amount, 0)), 'arrow-up-right'],
    [t('Canteen sales'), money(data.sales.reduce((sum, sale) => sum + sale.total, 0)), 'receipt-text'],
  ]
  return heading(t('JOMKUMPUL PORTAL'), t('Operations dashboard'), t('Monitor the parent wallet, student cards, and merchant sales in this demo.')) +
    `<div class="stat-grid row row-cols-2 row-cols-xl-4 g-3">
      ${stats.map(([label, value, glyph]) => `<div class="col"><article class="card panel stat h-100"><span class="activity-icon">${icon(glyph)}</span><p>${label}</p><strong>${value}</strong></article></div>`).join('')}
    </div>
    <div class="dashboard-details row g-3">
      <div class="col-xl-5">${parentSearch()}</div>
      <div class="col-xl-7"><section class="panel"><div class="section-title"><h2>${t('Recent transactions')}</h2>${btn(t('View all'), 'nav', 'arrow-right', 'text', 'transactions')}</div>${activity(4)}</section></div>
    </div>`
}

function adminAccounts() {
  return heading(t('JOMKUMPUL PORTAL'), t('Accounts'), t('Search for a parent and their linked student cards.')) +
    parentSearch() + `<section class="panel account-panel"><h2>${t('Merchant workspace')}</h2><div id="merchant-registration-details">${merchantRegistrationDetails()}</div><p>${t('{0} completed orders', [data.sales.length])}</p>${btn(t('Sales records'), 'nav', 'receipt-text', 'outline', 'records')}</section>` +
    replacementSection(data, true)
}

function transactionHistory() {
  const entries = transactionKind === 'all' ? data.activity : data.activity.filter(item => item.kind === transactionKind)
  return activity(Infinity, entries)
}

function adminTransactions() {
  return heading(t('JOMKUMPUL PORTAL'), t('Transactions'), t('Review top-ups, allocations, and canteen purchases.')) +
    `<article class="panel account-panel"><h2>${t('Pending QR payments')}</h2><p>${data.pending ? t('{0} · {1} pts · Awaiting confirmation', [money(data.pending.amount), points(data.pending.amount)]) : t('No payment is awaiting confirmation.')}</p></article>
    <section><div class="section-title transaction-heading"><h2>${t('Transaction history')}</h2><label class="filter-control">${t('Filter')}<select id="transaction-filter"><option value="all" ${transactionKind === 'all' ? 'selected' : ''}>${t('All transactions')}</option><option value="topup" ${transactionKind === 'topup' ? 'selected' : ''}>${t('Top-ups')}</option><option value="allocation" ${transactionKind === 'allocation' ? 'selected' : ''}>${t('Allocations')}</option><option value="sale" ${transactionKind === 'sale' ? 'selected' : ''}>${t('Canteen purchases')}</option></select></label></div><div id="transaction-results">${transactionHistory()}</div></section>`
}

function messagesPage() {
  return heading(t('{0} PORTAL', [t(roles[portal]).toUpperCase()]), t('Messages'), t('Talk with another portal and send notifications.')) +
    `<div class="messages-layout">
      <aside class="panel message-contacts" aria-label="${t('Conversations')}">
        <h2>${t('Conversations')}</h2>
        <div class="message-peers">${messagePeers(portal).map(peer => `
          <button type="button" class="nav-button message-peer" data-action="message-peer" data-id="${peer}" aria-pressed="false">
            <span class="peer-icon">${icon(roleIcons[peer])}</span><span>${t(roles[peer])}</span><span class="message-badge" data-peer-unread hidden></span>
          </button>`).join('')}
        </div>
      </aside>
      <section class="panel message-conversation" aria-labelledby="thread-title">
        <h2 id="thread-title"></h2>
        <div class="message-thread" role="region" aria-label="${t('Conversation history')}" tabindex="0"></div>
        <form id="message-form">
          <label>${t('Write a message')}<textarea name="message" rows="3" maxlength="1000" required></textarea></label>
          <p class="error" role="alert"></p>
          <div class="form-actions">
            <button class="button primary" type="submit" name="kind" value="message">${icon('send')} ${t('Send message')}</button>
            <button class="button outline" type="submit" name="kind" value="notification">${icon('bell')} ${t('Send notification')}</button>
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
    app.querySelector('#thread-title').textContent = t(roles[messagePeer])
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
  app.querySelector('#message-unread-label').textContent = total ? t('{0} unread', [total]) : t('No unread messages')
}

function updateUnreadBadge(badge, count) {
  badge.hidden = count === 0
  badge.textContent = count > 99 ? '99+' : String(count)
}

function navigationButton([id, glyph, label], dock = false) {
  return `<button type="button" class="nav-button${page === id ? ' active' : ''}${dock && id === nav[portal][0][0] ? ' dock-home' : ''}" data-action="nav" data-id="${id}" ${page === id ? 'aria-current="page"' : ''} ${dock && id === 'messages' ? 'aria-describedby="message-unread-label"' : ''}>
    <span class="nav-icon">${icon(glyph)}</span><span class="nav-text">${t(label)}</span>
    ${dock && id === 'messages' ? '<span class="message-badge" data-message-unread aria-hidden="true" hidden></span>' : ''}
  </button>`
}

function render() {
  headerObserver.disconnect()
  app.classList.toggle('entry-shell', !portal)
  if (!portal) {
    app.innerHTML = entryScreen()
    updateLoginControls()
    paintIcons()
    observeHeader()
    return
  }
  const pages = {
    overview,
    wallet: () => heading(t('PARENT PORTAL'), t('My wallet'), t('Buy Jomkumpul points and review your wallet transactions.')) + `<div class="wallet-page">${walletCard()}</div><section><div class="section-title"><h2>${t('Wallet activity')}</h2></div>${activity()}</section>`,
    children: () => heading(t('PARENT PORTAL'), t('My children'), t('Create a static school QR card for each child.'), btn(t('Add child'), 'child', 'plus')) + childCards() + replacementSection(data, false),
    activity: () => heading(t('PARENT PORTAL'), t('Activity'), t('Track top-ups, allocations, and canteen purchases.')) + activity(),
    checkout, settings: settingsPage, records, settlements: settlementsPage, dashboard: adminDashboard, accounts: adminAccounts, transactions: adminTransactions, messages: messagesPage,
  }
  const role = t(roles[portal])
  const [home, first, second] = nav[portal]
  const pinned = [first, second, home, messagesNav]
  app.innerHTML = `<div class="workspace">
    ${pageChrome()}
    <main class="container-fluid content-width portal-main">${portal === 'parent' ? lowWalletAlert() : ''}${pages[page]()}${page === home[0] ? featuredPage() : ''}</main>
    ${contentFooter()}
    <nav class="nav portal-nav" aria-label="${t('{0} navigation', [role])}">
      ${pinned.map(item => navigationButton(item, true)).join('')}
      <button type="button" class="nav-button${pinned.some(([id]) => page === id) ? '' : ' active'}" data-action="menu" aria-haspopup="dialog">
        <span class="nav-icon">${icon('menu')}</span><span class="nav-text">${t('Menu')}</span>
      </button>
    </nav>
    <span id="message-unread-label" class="visually-hidden"></span>
  </div>`
  updatePortalClock()
  refreshDailySpending()
  if (page === 'checkout') paintCart()
  refreshLowWalletAlert()
  refreshParentSearch()
  paintIcons()
  observeHeader()
  refreshMessages({ resetScroll: true })
  if (page === 'messages') app.querySelector('#message-form').elements.message.value = messageDrafts.get(messagePeer) ?? ''
}

function modal(title, body, presentation = 'modal') {
  dialog.dataset.presentation = presentation
  if (presentation === 'modal') dialog.removeAttribute('closedby')
  else dialog.setAttribute('closedby', 'any')
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" class="icon-button" data-action="close" aria-label="${t('Close')}">${icon('x')}</button></div>${body}`
  if (!dialog.open) dialog.showModal()
  paintIcons()
}

function openMenu() {
  const profile = portal === 'parent' ? data.parent.name : portal === 'merchant' ? merchantAccount?.company : ''
  modal(t('Menu'), `<div class="drawer-banner">
    <div class="drawer-brand">${campusBrand}${portal ? `<strong>${t(roles[portal])}</strong>` : ''}${profile ? `<p>${e(profile)}</p>` : ''}</div>
    ${campusArtwork('drawer-art')}
  </div>
  ${portal ? `<nav class="drawer-links" aria-label="${t('All portal pages')}">${[...nav[portal], messagesNav].map(item => navigationButton(item)).join('')}</nav>` : ''}
  <div class="drawer-settings">
    <label>${t('Appearance')}<select class="form-select" id="theme-choice">
      ${Object.entries(themes).map(([key, label]) => `<option value="${key}" ${theme === key ? 'selected' : ''}>${t(label)}</option>`).join('')}
    </select></label>
    ${portal ? `<div class="drawer-language"><span>${t('Language')}</span>${languageSelect('drawer-language')}</div>` : ''}
    ${btn(t('Highlight color'), 'highlights', 'palette', 'soft')}
    ${btn(t('Add to Home Screen'), 'install', 'smartphone', 'outline')}
    ${isHelpRole(portal) ? btn(t('Help chat'), 'help-chat', 'message-square', 'outline') : ''}
    ${portal ? btn(t('Switch account'), 'logout', 'log-out', 'outline') : ''}
  </div>`, 'drawer')
}

function openHighlights() {
  modal(t('Highlight color'), `<div class="highlight-options">
    ${Object.entries(highlights).map(([name, color]) => `<button type="button" class="highlight-choice" data-action="set-highlight" data-id="${name}" aria-pressed="${highlight === name}">
      <span class="color-sample" style="--sample:${color}"></span><span>${t(name)}</span>${icon('check')}
    </button>`).join('')}
  </div><div class="sheet-actions">${btn(t('Back to menu'), 'menu', '', 'outline')}</div>`, 'sheet')
}

function openShare() {
  const url = new URL(window.location.pathname, window.location.origin).href
  modal(t('Share Campus'), `<label>${t('Campus link')}<input class="form-control" id="campus-share-link" value="${e(url)}" readonly></label>
    <div class="sheet-actions">
      ${btn(t('Copy link'), 'copy-link', 'copy')}
      ${navigator.share ? btn(t('Share link'), 'native-share', 'share-2', 'soft') : ''}
    </div><p id="share-status" role="status"></p>`, 'sheet')
}

function openInstall() {
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  const instructions = installed ? 'Campus is already open as an app.' :
    iOS ? 'In Safari, tap Share and choose Add to Home Screen.' :
      'Use the browser menu to install Campus or add it to your Home Screen.'
  modal(t('Add to Home Screen'), `<p>${t(instructions)}</p><div class="sheet-actions">
    ${!installed && installPrompt ? btn(t('Install Campus'), 'native-install', 'smartphone') : ''}
    ${btn(t('Done'), 'close', 'check', 'outline')}
  </div>`, 'sheet')
}
function fileInput(attributes) {
  return `<span class="file-picker"><input type="file" ${attributes}>
    <span class="file-display" aria-hidden="true"><strong>${t('Choose file')}</strong><span data-file-name>${t('No file chosen')}</span></span>
  </span>`
}
function field(label, name, type = 'text', extra = '') {
  const attributes = `name="${name}" required ${extra}`
  const input = type === 'file' ? fileInput(attributes) : `<input class="form-control" type="${type}" ${attributes}>`
  return `<label>${label}${input}</label>`
}
const submit = label => `<p class="error" role="alert"></p><button class="button primary full" type="submit">${label}</button>`
function openRegistration(role) {
  const contact = field(t('Email'), 'email', 'email', 'maxlength="120" autocomplete="email"') +
    field(t('Phone number'), 'phone', 'tel', 'maxlength="25" autocomplete="tel"')
  if (role === 'parent') {
    return modal(t('Register parent'), `<p>${t('Create a parent account before signing in.')}</p>
      <form id="register-form">${field(t('Full name'), 'name', 'text', 'maxlength="80" autocomplete="name"')}${contact}${submit(t('Create parent account'))}</form>`)
  }
  return modal(t('Register merchant'), `<p>${t('Register the company and submit its SSM document before signing in.')}</p>
    <form id="register-merchant-form">
      ${field(t('Company name'), 'company', 'text', 'maxlength="120" autocomplete="organization"')}${contact}
      ${field(t('SSM document'), 'ssm', 'file', 'accept=".pdf,.jpg,.jpeg,application/pdf,image/jpeg" aria-describedby="ssm-format-hint"')}
      <p id="ssm-format-hint">${t('PDF or JPEG, under 5 MB. Use a sample document in this demo.')}</p>
      ${submit(t('Create merchant account'))}
    </form>`)
}

function registrationContact(name, email, phone) {
  if (!name || !email || !/^\d{7,15}$/.test(phone.replace(/[\s+()-]/g, ''))) {
    throw new Error(t('Enter a name, email, and valid phone number.'))
  }
  return { email, phone }
}

function buy() {
  if (data.pending) return showPayment(data.pending)
  modal(t('Buy Jomkumpul points'), `<p>${t('1 point = RM1. Enter how many points to add to your wallet.')}</p><form id="buy-form">${field(t('Points'), 'points', 'number', 'min="1" max="10000" step="1" value="10"')}<div class="order-total"><span>${t('Payment amount')}</span><strong id="pay-amount">${money(10)}</strong></div>${submit(t('Generate payment QR'))}</form>`)
}
async function showPayment(payment) {
  modal(t('Pay by QR'), `<p>${t('This is a simulated payment. No money is charged.')}</p><div class="qr-block"><canvas id="payment-qr" aria-label="${t('Simulated payment QR')}"></canvas><strong>${money(payment.amount)}</strong><small>${t('{0} Jomkumpul points', [points(payment.amount)])}</small></div><div class="form-actions">${btn(t('Cancel payment'), 'cancel-payment', '', 'outline', payment.id)}${btn(t('Simulate payment'), 'pay', 'check', 'primary', payment.id)}</div>`)
  await QRCode.toCanvas(document.querySelector('#payment-qr'), `JOMKUMPUL-DEMO-PAYMENT:${payment.id}:MYR:${payment.amount}`, { width: 190 })
}
async function showCard(child) {
  const code = cardCode(child)
  const actions = `${btn(t('Print'), 'print-qr', 'printer', 'outline', child.id)}
    <details class="qr-download">
      <summary class="button outline">${icon('download')} ${t('Download')}</summary>
      <div class="qr-download-options">
        <button type="button" class="button soft" data-action="download" data-id="${e(child.id)}" aria-label="${t('Download PNG')}">PNG</button>
        <button type="button" class="button soft" data-action="download-pdf" data-id="${e(child.id)}" aria-label="${t('Download PDF')}">PDF</button>
      </div>
    </details>`
  const replacementLink = portal === 'parent' ? `<div class="form-actions center">${btn(t('QR Lost/Replacement'), 'replace-qr', '', 'text', child.id)}</div>` : ''
  modal(t('School QR card'), `<div class="qr-block">${photo(child)}<strong>${e(child.name)}</strong><small>${e(child.classroom)} · ${e(child.school)}</small>${child.year ? `<small>${t('Year / Form {0}', [e(child.year)])}</small>` : ''}<canvas id="student-qr" data-card-id="${e(child.id)}" data-code="${e(code)}" aria-label="${t('Student QR card')}"></canvas><code>${e(code)}</code><small>${t('{0} pts available', [points(child.balance)])}</small></div><div class="form-actions center qr-output-actions">${actions}</div>${replacementLink}`)
  await QRCode.toCanvas(dialog.querySelector('#student-qr'), code, { width: 210 })
}
function normalizedName(name) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase()
}
async function loadPhoto(file) {
  if (!file?.size || !file.type.startsWith('image/')) throw new Error(t('Upload a valid student photo.'))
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
    notify(t('No student card matched that QR code.'))
    return
  }
  scannedCode = cardCode(child)
  stopCamera()
  render()
  notify(t('Card found for {0}.', [child.name]))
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
  if (!navigator.mediaDevices?.getUserMedia) return notify(t('Camera access requires HTTPS or localhost. You can upload a QR image.'))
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
      notify(t('Camera unavailable. Upload a QR image or enter the card code.'))
    }
  }
}
const total = items => round(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
class MenuChangedError extends Error {}

function paintCart() {
  const items = [...orderCart.values()]
  document.querySelector('#order-items').innerHTML = items.length ? `<ul class="checkout-cart">
    ${items.map(item => `<li><span><strong>${e(orderItemName(item))}</strong><small>${item.quantity} × ${money(item.price)}</small></span>
      <strong>${money(round(item.quantity * item.price))}</strong>
      <button type="button" class="button text" data-action="remove-order-item" data-id="${e(item.id)}" aria-label="${t('Remove one {0}', [e(orderItemName(item))])}">−</button>
    </li>`).join('')}</ul>` : `<p>${t('No items added.')}</p>`
  document.querySelector('#order-total').textContent = money(total(items))
  document.querySelector('#order-submit').disabled = orderPending || !items.length || !findStudentByCode(data, scannedCode)
}

function addToOrder(item) {
  const quantity = (orderCart.get(item.id)?.quantity ?? 0) + 1
  if (quantity > 99) throw new Error(t('You can add up to 99 of the same item in one order.'))
  orderCart.set(item.id, { ...item, quantity })
  paintCart()
}

function refreshOrder() {
  refreshWorkspace()
  for (const [id, item] of orderCart) {
    if (item.manual) continue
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
      case 'menu': return openMenu()
      case 'highlights': return openHighlights()
      case 'toggle-theme': return toggleTheme()
      case 'set-highlight':
        setHighlight(id)
        for (const choice of dialog.querySelectorAll('.highlight-choice')) {
          choice.setAttribute('aria-pressed', String(choice.dataset.id === highlight))
        }
        return
      case 'share': return openShare()
      case 'copy-link': {
        const link = dialog.querySelector('#campus-share-link')
        const status = dialog.querySelector('#share-status')
        try {
          await navigator.clipboard.writeText(link.value)
          status.textContent = t('Link copied.')
        } catch {
          link.focus()
          link.select()
          status.textContent = t('Copy the selected link.')
        }
        return
      }
      case 'native-share':
        try {
          await navigator.share({ title: 'Jomkumpul Campus', url: dialog.querySelector('#campus-share-link').value })
        } catch (error) {
          if (error.name !== 'AbortError') dialog.querySelector('#share-status').textContent = t('Copy the selected link.')
        }
        return
      case 'install': return openInstall()
      case 'native-install':
        if (installPrompt) {
          const prompt = installPrompt
          installPrompt = undefined
          dialog.close()
          await prompt.prompt()
        }
        return
      case 'scroll-top':
        return window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
      case 'choose-role': {
        if (portal || !Object.hasOwn(roles, id)) return
        const select = app.querySelector('#login-form select[name="role"]')
        if (select.value !== id) {
          select.value = id
          select.dispatchEvent(new Event('change', { bubbles: true }))
        }
        return select.focus()
      }
      case 'logout':
        if (dialog.open) dialog.close()
        sessionStorage.removeItem(roleKey)
        scannedCode = ''
        navigate(null)
        return document.querySelector('#login-form select').focus()
      case 'nav':
        if (portal && (id === 'messages' || nav[portal].some(([allowed]) => id === allowed))) {
          if (dialog.dataset.presentation === 'drawer' && dialog.open) dialog.close()
          return navigate(portal, id)
        }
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
        if (!sale) return notify(t('This order is no longer available.'))
        return modal(t('Sales receipt'), saleReceipt(sale))
      }
      case 'download-sales-report': {
        if (portal !== 'merchant') return
        button.disabled = true
        try {
          const { downloadDailySales } = await import('./daily-sales-pdf.js')
          if (portal !== 'merchant') return
          refreshWorkspace()
          const report = groupSalesByDay(data.sales).find(day => day.day === id)
          if (!report) return notify(t('No sales are available for this date.'))
          await downloadDailySales(report)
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
          return notify(t('No sales are ready to submit for this day.'))
        }
        return modal(t('Submit daily sales'), settlementSubmitForm(batch))
      }
      case 'review-settlement': {
        if (portal !== 'admin') return
        refreshWorkspace()
        const batch = settlements(data).find(item => item.id === id && item.status === 'pending')
        if (!batch) {
          render()
          return notify(t('This submission has already been decided.'))
        }
        return modal(t('Review settlement'), settlementReviewForm(batch))
      }
      case 'add-order-item': {
        if (portal !== 'merchant' || page !== 'checkout' || orderPending) return
        const item = data.canteenMenuEnabled && data.canteenMenu.find(entry => entry.id === id)
        if (!item || item.revision !== Number(button.dataset.revision)) {
          refreshOrder()
          return notify(t('The menu changed. Choose the item at its current price.'))
        }
        return addToOrder(item)
      }
      case 'remove-order-item': {
        if (portal !== 'merchant' || page !== 'checkout' || orderPending) return
        const item = orderCart.get(id)
        if (!item) return
        if (item.quantity === 1) orderCart.delete(id)
        else orderCart.set(id, { ...item, quantity: item.quantity - 1 })
        paintCart()
        app.querySelector(`[data-action="remove-order-item"][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
        return
      }
      case 'pos-key': {
        if (portal !== 'merchant' || page !== 'checkout' || orderPending) return
        const form = app.querySelector('#pos-form')
        form.elements.price.value = posPrice = enterPosKey(form.elements.price.value, id)
        form.querySelector('.error').textContent = ''
        return
      }
      case 'add-menu-item':
        if (portal !== 'merchant' || !data.canteenMenuEnabled) return
        return modal(t('Add food item'), menuItemForm())
      case 'edit-menu-item':
      case 'remove-menu-item': {
        if (portal !== 'merchant') return
        refreshWorkspace()
        const item = data.canteenMenu.find(entry => entry.id === id)
        if (!data.canteenMenuEnabled || !item) {
          render()
          return notify(t('This item is no longer available to edit.'))
        }
        return action === 'edit-menu-item' ? modal(t('Edit food item'), menuItemForm(item)) : modal(t('Remove food item'), removeMenuItemForm(item))
      }
      case 'help-chat':
        if (!isHelpRole(portal)) return
        modal(t('Help chat'), supportChatMarkup(portal))
        setupSupportChat(dialog, portal, () => {
          dialog.close()
          navigate(portal, 'messages')
        })
        return
      case 'replace-qr':
        if (portal !== 'parent') return
        refreshWorkspace()
        if (!data.children.length) return notify(t('Add a child before replacing a QR.'))
        if (id && !data.children.some(item => item.id === id)) return notify(t('The child account is no longer available.'))
        return modal(t('QR Lost/Replacement'), replacementForm(data, id))
      case 'close': return dialog.close()
      case 'buy': return await buy()
      case 'cancel-payment':
        await update(state => {
          if (state.pending?.id !== id) throw new Error(t('This payment is no longer pending.'))
          state.pending = null
        })
        return finish(t('Payment cancelled.'))
      case 'pay': {
        let amount
        await update(state => {
          if (state.pending?.id !== id) throw new Error(t('This payment is no longer pending.'))
          amount = state.pending.amount
          state.wallet = round(state.wallet + amount)
          state.pending = null
          log(state, 'topup', 'Wallet top-up', 'Simulated QR payment', amount)
        })
        return finish(t('{0} points added to your wallet.', [points(amount)]))
      }
      case 'download-ssm':
        if (portal !== 'admin') return
        await refreshMerchantAccount()
        if (!merchantAccount) return notify(t('No SSM document has been submitted on this browser.'))
        return downloadSsm(merchantAccount.document)
      case 'child':
        modal(t('Add child'), `<p>${t('Create a reusable QR card for your child.')}</p><form id="child-form">${field(t('Child’s full name'), 'name', 'text', 'maxlength="80"')}${schoolField()}<div class="fields">${field(t('Class'), 'classroom', 'text', 'maxlength="50"')}${field(t('Year / Form'), 'year', 'text', 'maxlength="25"')}</div>${field(t('Child’s photo'), 'photo', 'file', 'accept="image/*"')}${submit(t('Create QR card'))}</form>`)
        setupSchoolPicker(dialog.querySelector('.school-picker'), data.children.map(child => child.school))
        return
      case 'daily-limit': {
        if (portal !== 'parent') return
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child) return notify(t('The child account is no longer available.'))
        const { spent } = dailySpending(child, data.sales)
        return modal(t('Daily spending limit'), `<p>${t('{0} has used {1} pts today. Spending resets at midnight Malaysia time.', [e(child.name), points(spent)])}</p>
          <form id="daily-limit-form" data-id="${e(id)}" data-parent-id="${e(data.parent.id ?? 'demo-parent')}">
            <label>${t('Daily limit (points)')}<input name="limit" type="number" inputmode="decimal" min="0" step="0.01"
              value="${child.dailyLimit ?? ''}" aria-describedby="daily-limit-hint"></label>
            <p id="daily-limit-hint">${t('Leave blank for no limit, or enter 0 to pause paid purchases.')}</p>
            ${submit(t('Save limit'))}
          </form>`)
      }
      case 'allocate': {
        const child = data.children.find(item => item.id === id)
        if (!child) return notify(t('The child account is no longer available.'))
        return modal(t('Allocate to {0}', [e(child.name)]), `<p>${t('{0} pts available in your parent wallet.', [points(data.wallet)])}</p><form id="allocate-form" data-id="${e(id)}">${field(t('Points to allocate'), 'amount', 'number', 'min="1" step="1"')}${submit(t('Allocate points'))}</form>`)
      }
      case 'qr': {
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child) return notify(t('The child account is no longer available.'))
        return await showCard(child)
      }
      case 'print-qr':
      case 'download':
      case 'download-pdf': {
        const canvas = dialog.querySelector('#student-qr')
        const pdf = action === 'download-pdf' ? await import('jspdf') : null
        if (pdf && language === 'ta') await document.fonts.load('400 11px "Noto Sans Tamil Variable"', 'தமிழ்')
        if (!dialog.open || !canvas?.isConnected) return
        refreshWorkspace()
        const child = data.children.find(item => item.id === id)
        if (!child || canvas.dataset.cardId !== id || canvas.dataset.code !== cardCode(child)) {
          dialog.close()
          render()
          return notify(t('This QR is no longer current. Open the child card again.'))
        }
        if (pdf) return downloadQrPdf(canvas, pdf.jsPDF)
        if (action === 'print-qr') return printQr(canvas)
        return downloadQrPng(canvas)
      }
      case 'camera': return await startCamera()
      case 'upload-qr':
        if (portal !== 'merchant' || page !== 'checkout') return
        stopCamera()
        return app.querySelector('#scan-file').click()
    }
  } catch (error) {
    notify(error.message || t('Something went wrong. Please try again.'))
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
  if (form?.id === 'pos-form' && event.target.name === 'price') {
    posPrice = event.target.value
    form.querySelector('.error').textContent = ''
  }
})
function updateFileName(input) {
  input.closest('.file-picker').querySelector('[data-file-name]').textContent = input.files[0]?.name ?? t('No file chosen')
}

document.addEventListener('change', async event => {
  if (event.target.id === 'theme-choice') return setTheme(event.target.value)
  if (event.target.type === 'file' && event.target.id !== 'scan-file') updateFileName(event.target)
  const form = event.target.form
  if (form?.id === 'pos-form' && event.target.name === 'category') {
    posCategory = event.target.value
    form.querySelector('.error').textContent = ''
    return
  }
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
  if (event.target.id === 'portal-language' || event.target.id === 'drawer-language') {
    if (!setLanguage(event.target.value)) return
    const fromDrawer = event.target.id === 'drawer-language'
    portalClockFormat = clockFormat()
    stopCamera()
    const drafts = ['#login-email', '#scan-form [name="code"]']
      .map(selector => [selector, app.querySelector(selector)?.value])
    document.querySelector('#toast').classList.remove('visible')
    render()
    for (const [selector, value] of drafts) {
      const field = app.querySelector(selector)
      if (field && value !== undefined) field.value = value
    }
    if (fromDrawer) openMenu()
    document.getElementById(event.target.id)?.focus({ preventScroll: true })
    return
  }
  if (event.target.id === 'transaction-filter') {
    transactionKind = event.target.value
    document.querySelector('#transaction-results').innerHTML = transactionHistory()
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
    else notify(t('No QR code could be read from that image.'))
  } catch {
    notify(t('Unable to open that QR image.'))
  } finally {
    event.target.value = ''
  }
})
document.addEventListener('invalid', ({ target }) => {
  if (language === 'en') return
  const { validity } = target
  if (validity.valueMissing) {
    const prompt = target.type === 'file' ? 'Select a file.' : target.type === 'select-one' ? 'Select an option.' :
      target.type === 'checkbox' ? 'Tick this box to continue.' : 'Complete this field.'
    target.setCustomValidity(t(prompt))
  } else if (validity.typeMismatch && target.type === 'email') {
    target.setCustomValidity(t('Enter a valid email address.'))
  } else if (validity.rangeUnderflow) {
    target.setCustomValidity(t('Enter {0} or more.', [points(target.min)]))
  } else if (validity.rangeOverflow) {
    target.setCustomValidity(t('Enter {0} or less.', [points(target.max)]))
  } else if (validity.badInput || validity.stepMismatch) {
    target.setCustomValidity(t('Enter a valid number.'))
  }
}, true)
document.addEventListener('input', ({ target }) => {
  if (target.validity?.customError) target.setCustomValidity('')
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
            throw new Error(t('Use the email you registered with.'))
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
        return notify(kind === 'notification' ? t('Notification sent.') : t('Message sent.'))
      }
      case 'submit-settlement-form':
        await submitSettlement(portal, form.dataset.day, form.dataset.sales)
        return finish(t('Sales points submitted to Jomkumpul.'))
      case 'review-settlement-form':
        await reviewSettlement(portal, form.dataset.id, value('status'), value('note'))
        return finish(t('Settlement status saved.'))
      case 'pos-form': {
        if (portal !== 'merchant' || page !== 'checkout' || orderPending) return
        addToOrder(posItem(values.category, value('price')))
        form.elements.price.value = posPrice = ''
        form.querySelector('.error').textContent = ''
        return
      }
      case 'menu-item-form':
        await saveMenuItem(portal, {
          id: form.dataset.id, revision: Number(form.dataset.revision), name: value('name'), rawPrice: value('price'), category: value('category'),
        })
        return finish(form.dataset.id ? t('Food item updated.') : t('Food item added.'))
      case 'remove-menu-item-form':
        await removeMenuItem(portal, form.dataset.id, Number(form.dataset.revision))
        return finish(t('Food item removed from the menu.'))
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
          return notify(t('The child account is no longer available.'))
        }
        await showCard(child)
        const title = dialog.querySelector('#dialog-title')
        title.tabIndex = -1
        title.focus()
        return notify(t('New QR ready. The old code no longer works.'))
      }
      case 'register-form': {
        if (portal || loginRole !== 'parent') return
        const name = value('name')
        const contact = registrationContact(name, value('email'), value('phone'))
        await update(state => {
          if (state.parent.id) throw new Error(t('A parent is already registered. Close this form and log in.'))
          const savedWorkspace = localStorage.getItem(workspaceStorageKey) !== null
          state.parent = { id: savedWorkspace ? 'demo-parent' : crypto.randomUUID(), name, ...contact }
          if (!savedWorkspace) Object.assign(state, {
            wallet: 0, children: [], activity: [], sales: [], pending: null, replacementRequests: [],
          })
        })
        finish(t('Parent account created. Log in with your registered email.'))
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
        finish(t('Merchant account created. Log in with your registered email.'))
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
        if (![name, value('school'), value('classroom'), value('year')].every(Boolean)) throw new Error(t('Complete all student details.'))
        const image = await loadPhoto(values.photo)
        if (!form.isConnected || !dialog.open) return
        const id = `JK-${crypto.randomUUID().toUpperCase()}`
        await update(state => {
          if (state.children.some(child => normalizedName(child.name) === normalizedName(name))) {
            throw new Error(t('A QR card already exists for this name. Use QR Lost/Replacement if the card is missing.'))
          }
          state.children.push({ id, name, school: value('school'), classroom: value('classroom'), year: value('year'), photo: image, balance: 0 })
        })
        render()
        return await showCard(data.children.find(child => child.id === id))
      }
      case 'daily-limit-form': {
        const rawLimit = value('limit')
        await saveDailyLimit(portal, { parentId: form.dataset.parentId, childId: form.dataset.id, rawLimit })
        return finish(rawLimit === '' ? t('Daily limit removed.') : t('Daily limit saved.'))
      }
      case 'allocate-form': {
        const amount = Number(values.amount)
        let childName
        if (!Number.isInteger(amount) || amount < 1) throw new Error(t('Enter a whole number of points.'))
        await update(state => {
          const child = state.children.find(item => item.id === form.dataset.id)
          if (!child) throw new Error(t('The child account is no longer available.'))
          if (amount > state.wallet) throw new Error(t('Your parent wallet has insufficient points.'))
          state.wallet = round(state.wallet - amount)
          child.balance = round(child.balance + amount)
          childName = child.name
          log(state, 'allocation', 'Points allocated', child.name, -amount)
        })
        return finish(t('Allocated {0} points to {1}.', [points(amount), childName]))
      }
      case 'scan-form': return findCard(value('code'))
      case 'order-form': {
        if (portal !== 'merchant' || page !== 'checkout' || orderPending) return
        const code = scannedCode
        const order = [...orderCart.values()]
        if (!code || !order.length) throw new Error(t('Find a student card and select at least one food item.'))
        let saleDay
        orderPending = true
        paintCart()
        try {
          await update(state => {
            const child = findStudentByCode(state, code)
            if (!child) throw new Error(t('This QR is no longer active. Scan the current card.'))
            const items = order.map(({ id, revision, quantity, manual, name, price }) => {
              if (manual) return { name, price, quantity, manual }
              if (!state.canteenMenuEnabled) throw new MenuChangedError(t('The menu setting changed. Review the order before charging.'))
              const item = state.canteenMenu.find(entry => entry.id === id)
              if (!item || item.revision !== revision) throw new MenuChangedError(t('The menu changed. Review the updated order before charging.'))
              return { name: item.name, price: item.price, quantity }
            })
            const amount = total(items)
            if (child.balance < amount) throw new Error(t('The student card has insufficient points.'))
            const now = new Date()
            const { remaining } = dailySpending(child, state.sales, now)
            if (remaining !== null && amount > remaining) {
              throw new Error(t('Daily limit exceeded. This child has {0} pts left today.', [points(remaining)]))
            }
            child.balance = round(child.balance - amount)
            saleDay = spendingDay(now)
            const saleId = crypto.randomUUID()
            state.sales.unshift({ id: saleId, childId: child.id, child: child.name, classroom: child.classroom, school: child.school, parent: state.parent.name, phone: state.parent.phone, items, total: amount, date: now.toISOString() })
            log(state, 'sale', 'Canteen purchase', `${child.name} · ${items.map(item => item.name).join(', ')}`, -amount, saleId)
          })
        } finally {
          orderPending = false
          if (page === 'checkout') paintCart()
        }
        if (portal !== 'merchant' || page !== 'checkout') return
        scannedCode = ''
        salesReportDay = saleDay
        navigate('merchant', 'records')
        return notify(t('Purchase recorded and student balance updated.'))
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
      const hasMenuItems = [...orderCart.values()].some(item => !item.manual)
      stopCamera()
      refreshOrder()
      if (hasMenuItems) notify(t('The food menu setting changed. Review the order before charging.'))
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
      notify(t('This QR was replaced. Open the child card for its current code.'))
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
      notify(t('New {0} from {1}.', [t(incoming.kind === 'notification' ? 'notification' : 'message'), t(roles[incoming.from])]))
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
window.addEventListener('offline', () => {
  const banner = app.querySelector('.offline-banner')
  if (banner) banner.hidden = false
})
window.addEventListener('online', () => {
  const banner = app.querySelector('.offline-banner')
  if (banner) banner.hidden = true
  notify(t('Back online.'))
})
setInterval(updatePortalClock, 1000)
render()
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}campus-sw.js`).catch(error => {
      console.warn('Campus app shell could not be cached.', error)
    })
  }, { once: true })
}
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
