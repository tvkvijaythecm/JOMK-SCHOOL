import QRCode from 'qrcode'
import jsQR from 'jsqr'
import { createIcons,
  QrCode, UsersRound, ReceiptText, Store, ScanLine, UserRoundPlus, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Camera, Check, ChevronRight, UserRound, X, Download, LogOut,
} from 'lucide'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource-variable/manrope/wght.css'
import { data, update, log, money, points, dateLabel, round, escapeHtml as e } from './store.js'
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

const app = document.querySelector('#app')
const dialog = document.querySelector('#dialog')
const roleKey = 'jomkumpul-school-role'
let portal = null
let page
let loading = true
let scannedId = ''
let stream
let frame
let toastTimer
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`
const btn = (label, action, glyph, style = 'primary', id = '') => `<button type="button" class="button ${style}" data-action="${action}" ${id ? `data-id="${e(id)}"` : ''}>${glyph ? icon(glyph) : ''}${label}</button>`
const photo = (child, cls = 'avatar') => child.photo ? `<img class="${cls}" src="${e(child.photo)}" alt="">` : `<span class="${cls} initials">${e(child.name.slice(0, 1))}</span>`
const roles = { admin: 'Jomkumpul', parent: 'Parents', merchant: 'Merchant' }
const nav = {
  admin: [['dashboard', 'layout-dashboard', 'Dashboard'], ['accounts', 'users-round', 'Accounts'], ['transactions', 'wallet', 'Transactions'], ['records', 'receipt-text', 'Sales records']],
  parent: [['overview', 'layout-dashboard', 'Overview'], ['wallet', 'wallet', 'My wallet'], ['children', 'users-round', 'My children'], ['activity', 'history', 'Activity']],
  merchant: [['checkout', 'scan-line', 'Checkout'], ['records', 'receipt-text', 'Sales records']],
}
const menu = [{ name: 'Nasi lemak', price: 4 }, { name: 'Fried noodles', price: 4.5 }, { name: 'Chicken rice', price: 5 }, { name: 'Sandwich', price: 3 }, { name: 'Milo', price: 2 }, { name: 'Mineral water', price: 1 }]
const icons = {
  QrCode, UsersRound, ReceiptText, Store, ScanLine, UserRoundPlus, ArrowUpRight, Wallet, LayoutDashboard, History,
  Sparkles, Plus, ShoppingBag, ArrowRight, Camera, Check, ChevronRight, UserRound, X, Download, LogOut,
}
const paintIcons = () => createIcons({ icons })
function notify(message) {
  const toast = document.querySelector('#toast')
  toast.textContent = message
  toast.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200)
}
function navigate(nextPortal, nextPage) {
  stopCamera()
  portal = nextPortal
  page = nextPage
  render()
  window.scrollTo(0, 0)
}
function heading(kicker, title, subtitle, button = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${kicker}</div><h1>${title}</h1><p>${subtitle}</p></div>${button}</div>`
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
    <div class="child-actions">${btn('View QR', 'qr', 'qr-code', 'outline', child.id)}${canAllocate ? btn('Allocate', 'allocate', 'arrow-up-right', 'soft', child.id) : ''}</div>
  </article>`).join('')}</div>`
}
function activity(limit = Infinity, entries = data.activity) {
  const activityIcons = { sale: 'shopping-bag', allocation: 'arrow-up-right', topup: 'plus' }
  if (!entries.length) return '<div class="empty">No transactions to display.</div>'
  return `<div class="activity-list">${entries.slice(0, limit).map(item => `<div class="activity-item">
    <span class="activity-icon ${item.kind}">${icon(activityIcons[item.kind])}</span><div><strong>${e(item.title)}</strong><small>${e(item.detail)}</small></div>
    <span class="activity-date">${dateLabel(item.date)}</span><strong class="amount ${item.amount > 0 ? 'positive' : ''}">${item.amount > 0 ? '+' : '−'}${points(Math.abs(item.amount))} pts</strong>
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
  const child = data.children.find(child => child.id === scannedId)
  return heading('MERCHANT DASHBOARD', 'Canteen checkout', 'Scan a student’s QR card and record their food purchase.') +
    `<div class="merchant-grid"><article class="panel"><h2>Student QR card</h2>
    <form id="scan-form"><label>Card code<input name="code" placeholder="e.g. JK-ADAM" required value="${e(scannedId)}"></label><div class="form-actions"><button class="button primary">${icon('scan-line')} Find card</button>${btn('Use camera', 'camera', 'camera', 'outline')}</div></form>
    <div id="camera-area" hidden><video playsinline muted></video></div>
    <label class="upload-label">Scan a QR image<input id="scan-file" type="file" accept="image/*"></label>
    ${child ? `<div class="student">${photo(child)}<div><h3>${e(child.name)}</h3><p>${e(child.classroom)} · ${e(child.school)}</p><strong>${points(child.balance)} pts available</strong></div></div>` : ''}</article>
    <article class="panel"><h2>Food order</h2><form id="order-form">
    <div class="menu">${menu.map((item, index) => `<label class="menu-row"><span>${e(item.name)}<small>${money(item.price)}</small></span><input type="number" min="0" max="99" step="1" value="0" name="item-${index}" aria-label="${e(item.name)} quantity"></label>`).join('')}</div>
    <div class="order-total"><strong>Total</strong><strong id="order-total">RM0.00</strong></div><button class="button primary full" ${child ? '' : 'disabled'}>${icon('check')} Complete purchase</button></form></article></div>`
}
function records() {
  return heading(portal === 'admin' ? 'JOMKUMPUL PORTAL' : 'MERCHANT DASHBOARD', 'Sales records', 'Review completed canteen purchases and parent contact details.') +
    (data.sales.length ? `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Food order</th><th>Parent contact</th><th>Date</th><th>Total</th></tr></thead><tbody>${data.sales.map(sale => `<tr><td data-label="Student"><strong>${e(sale.child)}</strong><small>${e(sale.classroom)} · ${e(sale.school)}</small></td><td data-label="Food order">${sale.items.map(item => `<div>${item.quantity} × ${e(item.name)} <small>${money(item.price)} each</small></div>`).join('')}</td><td data-label="Parent contact"><div>${e(sale.parent)}<small>${e(sale.phone)}</small></div></td><td data-label="Date"><span>${dateLabel(sale.date)}</span></td><td data-label="Total"><strong>${money(sale.total)}</strong></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">Completed purchases will appear here.</div>')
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

function entryScreen() {
  if (loading) return `<main class="splash">${entryArtwork('running-mascot', 'running-mascot') || brandLogo}<h1>Jomkumpul School</h1><div class="loading-track" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><p role="status">Loading your workspace…</p></main>`
  return `<div class="entry"><header class="entry-brand brand">${wordmark}<div class="entry-header-tools"><span class="entry-portal-label">School portal</span>
    <div class="style-control"><label for="style-version">Style</label><select id="style-version">${Object.entries(styles).map(([id, label]) => `<option value="${id}" ${selectedStyle === id ? 'selected' : ''}>${label}</option>`).join('')}</select></div></div></header>
    <main class="entry-content"><section class="entry-art">
      <div class="eyebrow">JOMKUMPUL SCHOOL</div>
      <h1>${entryArtwork('wallet-to-canteen', 'entry-lettering', 'From Wallet to Canteen') || '<span class="entry-headline">From Wallet<br>to Canteen</span>'}</h1>
      ${entryArtwork('schoolboy-mascots', 'entry-mascots', 'Four schoolboy mascots sharing a QR card')}
    </section>
    <section class="entry-card"><h2>Sign in</h2><p>Select a portal to enter the demo.</p>
    <form id="login-form"><label>Login as<select name="role" required><option value="" selected disabled>Select a role</option>${Object.entries(roles).map(([id, label]) => `<option value="${id}">${label}</option>`).join('')}</select></label>
    <button class="button primary full" type="submit">Continue ${icon('arrow-right')}</button></form>
    <small>Temporary login · demo access</small></section></main></div>`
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
    <section><div class="section-title"><h2>Recent transactions</h2>${btn('View all', 'nav', 'arrow-right', 'text', 'transactions')}</div>${activity(4)}</section>`
}

function adminAccounts() {
  return heading('JOMKUMPUL PORTAL', 'Accounts', 'View the demo parent, linked student cards, and canteen workspace.') +
    `<div class="child-grid"><article class="panel account-panel"><h2>Parent account</h2><strong>${e(data.parent.name)}</strong><p>${e(data.parent.email)} · ${e(data.parent.phone)}</p><p>${points(data.wallet)} pts available in the wallet</p></article>
    <article class="panel account-panel"><h2>Merchant workspace</h2><p>School canteen</p><p>${data.sales.length} completed orders</p>${btn('Sales records', 'nav', 'receipt-text', 'outline', 'records')}</article></div>
    <section><div class="section-title"><h2>Child QR cards</h2></div>${childCards(false)}</section>`
}

function adminTransactions() {
  return heading('JOMKUMPUL PORTAL', 'Transactions', 'Review top-ups, allocations, and canteen purchases.') +
    `<article class="panel account-panel"><h2>Pending QR payments</h2><p>${data.pending ? `${money(data.pending.amount)} · ${points(data.pending.amount)} pts · Awaiting confirmation` : 'No payment is awaiting confirmation.'}</p></article>
    <section><div class="section-title transaction-heading"><h2>Transaction history</h2><label class="filter-control">Filter<select id="transaction-filter"><option value="all">All transactions</option><option value="topup">Top-ups</option><option value="allocation">Allocations</option><option value="sale">Canteen purchases</option></select></label></div><div id="transaction-results">${activity()}</div></section>`
}

function render() {
  app.classList.toggle('entry-shell', !portal)
  if (!portal) {
    app.innerHTML = entryScreen()
    paintIcons()
    return
  }
  const pages = {
    overview,
    wallet: () => heading('PARENT PORTAL', 'My wallet', 'Buy Jomkumpul points and review your wallet transactions.') + `<div class="wallet-page">${walletCard()}</div><section><div class="section-title"><h2>Wallet activity</h2></div>${activity()}</section>`,
    children: () => heading('PARENT PORTAL', 'My children', 'Create a static school QR card for each child.', btn('Add child', 'child', 'plus')) + childCards(),
    activity: () => heading('PARENT PORTAL', 'Activity', 'Track top-ups, allocations, and canteen purchases.') + activity(),
    checkout, records, dashboard: adminDashboard, accounts: adminAccounts, transactions: adminTransactions,
  }
  const role = roles[portal]
  app.innerHTML = `<aside class="sidebar"><a class="brand" href="#" data-action="home">${wordmark}</a>
    <div class="nav-group"><div class="nav-label">${role.toUpperCase()} PORTAL</div><nav aria-label="${role} navigation">${nav[portal].map(([id, glyph, label]) => `<button class="nav-button ${page === id ? 'active' : ''}" data-action="nav" data-id="${id}" ${page === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span></button>`).join('')}</nav></div>
    <div class="sidebar-bottom">${portal === 'parent' ? '<button class="nav-button" data-action="register">' + icon('user-round-plus') + ' Register parent</button>' : ''}<div class="side-profile"><span class="profile-icon">${icon('user-round')}</span><div><strong>${portal === 'parent' ? e(data.parent.name) : role}</strong><small>Demo account</small></div></div></div>
  </aside><div class="workspace"><header class="topbar"><div class="breadcrumbs">${role} portal ${icon('chevron-right')} <strong>${nav[portal].find(([id]) => id === page)[2]}</strong></div>
    ${btn('Switch account', 'logout', 'log-out', 'outline')}</header>
    <main>${pages[page]()}</main><footer><span>Jomkumpul School</span><span>Interactive demo</span></footer></div>`
  paintIcons()
}

function modal(title, body) {
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button type="button" class="icon-button" data-action="close" aria-label="Close">${icon('x')}</button></div>${body}`
  if (!dialog.open) dialog.showModal()
  paintIcons()
}
const field = (label, name, type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" required ${extra}></label>`
const submit = label => `<p class="error" role="alert"></p><button class="button primary full" type="submit">${label}</button>`
function buy() {
  if (data.pending) return showPayment(data.pending)
  modal('Buy Jomkumpul points', `<p>1 point = RM1. Enter how many points to add to your wallet.</p><form id="buy-form">${field('Points', 'points', 'number', 'min="1" max="10000" step="1" value="10"')}<div class="order-total"><span>Payment amount</span><strong id="pay-amount">${money(10)}</strong></div>${submit('Generate payment QR')}</form>`)
}
async function showPayment(payment) {
  modal('Pay by QR', `<p>This is a simulated payment. No money is charged.</p><div class="qr-block"><canvas id="payment-qr" aria-label="Simulated payment QR"></canvas><strong>${money(payment.amount)}</strong><small>${points(payment.amount)} Jomkumpul points</small></div><div class="form-actions">${btn('Cancel payment', 'cancel-payment', '', 'outline')}${btn('Simulate payment', 'pay', 'check', 'primary', payment.id)}</div>`)
  await QRCode.toCanvas(document.querySelector('#payment-qr'), `JOMKUMPUL-DEMO-PAYMENT:${payment.id}:MYR:${payment.amount}`, { width: 190 })
}
async function showCard(child) {
  modal('School QR card', `<div class="qr-block">${photo(child)}<strong>${e(child.name)}</strong><small>${e(child.classroom)} · ${e(child.school)}</small>${child.year ? `<small>Year / Form ${e(child.year)}</small>` : ''}<canvas id="student-qr" aria-label="Student QR card"></canvas><code>${e(child.id)}</code><small>${points(child.balance)} pts available</small></div><div class="form-actions center">${btn('Download QR', 'download', 'download', 'outline', child.id)}</div>`)
  await QRCode.toCanvas(document.querySelector('#student-qr'), child.id, { width: 210 })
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
  const code = raw.trim().toUpperCase()
  const child = data.children.find(item => item.id === code)
  if (!child) {
    scannedId = ''
    render()
    notify('No student card matched that QR code.')
    return
  }
  scannedId = child.id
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
function currentOrder(form) {
  return menu.map((item, i) => ({ ...item, quantity: Number(form.elements[`item-${i}`].value) })).filter(item => item.quantity > 0)
}
const total = items => round(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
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
  const child = data.children.find(item => item.id === id)
  try {
    switch (action) {
      case 'home': return navigate(portal, nav[portal][0][0])
      case 'logout':
        sessionStorage.removeItem(roleKey)
        scannedId = ''
        navigate(null)
        return document.querySelector('#login-form select').focus()
      case 'nav':
        if (nav[portal].some(([allowed]) => id === allowed)) return navigate(portal, id)
        break
      case 'close': return dialog.close()
      case 'buy': return await buy()
      case 'cancel-payment':
        update(state => { state.pending = null })
        return finish('Payment cancelled.')
      case 'pay': {
        const payment = data.pending
        if (!payment || payment.id !== id) return
        update(state => {
          state.wallet = round(state.wallet + payment.amount)
          state.pending = null
          log(state, 'topup', 'Wallet top-up', 'Simulated QR payment', payment.amount)
        })
        return finish(`${points(payment.amount)} points added to your wallet.`)
      }
      case 'register':
        return modal('Register parent', `<p>Create a new parent account with an empty wallet and no child cards. This replaces the current demo account on this browser.</p><form id="register-form">${field('Full name', 'name', 'text', 'maxlength="80" autocomplete="name"')}${field('Email', 'email', 'email', 'maxlength="120" autocomplete="email"')}${field('Phone number', 'phone', 'tel', 'maxlength="25" autocomplete="tel"')}${submit('Create parent account')}</form>`)
      case 'child':
        return modal('Add child', `<p>Create a reusable QR card for your child.</p><form id="child-form">${field('Child’s full name', 'name', 'text', 'maxlength="80"')}${field('School', 'school', 'text', 'maxlength="100"')}<div class="fields">${field('Class', 'classroom', 'text', 'maxlength="50"')}${field('Year / Form', 'year', 'text', 'maxlength="25"')}</div>${field('Child’s photo', 'photo', 'file', 'accept="image/*"')}${submit('Create QR card')}</form>`)
      case 'allocate':
        return modal(`Allocate to ${e(child.name)}`, `<p>${points(data.wallet)} pts available in your parent wallet.</p><form id="allocate-form" data-id="${e(id)}">${field('Points to allocate', 'amount', 'number', 'min="1" step="1"')}${submit('Allocate points')}</form>`)
      case 'qr': return await showCard(child)
      case 'download': {
        const link = document.createElement('a')
        link.href = document.querySelector('#student-qr').toDataURL()
        link.download = `${id}.png`
        link.click()
        break
      }
      case 'camera': return await startCamera()
    }
  } catch (error) {
    notify(error.message || 'Something went wrong. Please try again.')
  }
})
document.addEventListener('input', event => {
  const form = event.target.form
  if (form?.id === 'buy-form') document.querySelector('#pay-amount').textContent = money(Number(event.target.value) || 0)
  if (form?.id === 'order-form') document.querySelector('#order-total').textContent = money(total(currentOrder(form)))
})
document.addEventListener('change', async event => {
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
  const values = Object.fromEntries(new FormData(form))
  const value = key => values[key].trim()
  try {
    switch (form.id) {
      case 'login-form': {
        const role = values.role
        if (!Object.hasOwn(roles, role)) return
        sessionStorage.setItem(roleKey, role)
        navigate(role, nav[role][0][0])
        const title = app.querySelector('h1')
        title.tabIndex = -1
        title.focus()
        return
      }
      case 'register-form':
        if (!value('name') || !/^\d{7,15}$/.test(value('phone').replace(/[\s+()-]/g, ''))) throw new Error('Enter a name and a valid phone number.')
        update(state => Object.assign(state, {
          parent: { name: value('name'), email: value('email'), phone: value('phone') },
          wallet: 0, children: [], activity: [], sales: [], pending: null,
        }))
        scannedId = ''
        navigate('parent', 'overview')
        return finish('Parent account created.')
      case 'buy-form': {
        const amount = Number(values.points)
        if (!Number.isInteger(amount) || amount < 1 || amount > 10000 || data.pending) return
        update(state => { state.pending = { id: crypto.randomUUID(), amount } })
        return await showPayment(data.pending)
      }
      case 'child-form': {
        const name = value('name')
        if (![name, value('school'), value('classroom'), value('year')].every(Boolean)) throw new Error('Complete all student details.')
        const image = await loadPhoto(values.photo)
        if (!form.isConnected || !dialog.open) return
        if (data.children.some(child => normalizedName(child.name) === normalizedName(name))) throw new Error('A QR card already exists for this name.')
        const id = `JK-${crypto.randomUUID().toUpperCase()}`
        update(state => state.children.push({ id, name, school: value('school'), classroom: value('classroom'), year: value('year'), photo: image, balance: 0 }))
        render()
        return await showCard(data.children.find(child => child.id === id))
      }
      case 'allocate-form': {
        const amount = Number(values.amount)
        const child = data.children.find(item => item.id === form.dataset.id)
        if (!child || !Number.isInteger(amount) || amount < 1) throw new Error('Enter a whole number of points.')
        if (amount > data.wallet) throw new Error('Your parent wallet has insufficient points.')
        update(state => {
          state.wallet = round(state.wallet - amount)
          state.children.find(item => item.id === child.id).balance = round(child.balance + amount)
          log(state, 'allocation', 'Points allocated', child.name, -amount)
        })
        return finish(`Allocated ${points(amount)} points to ${child.name}.`)
      }
      case 'scan-form': return findCard(value('code'))
      case 'order-form': {
        const child = data.children.find(item => item.id === scannedId)
        const items = currentOrder(form)
        const amount = total(items)
        if (!child || !amount) throw new Error('Find a student card and select at least one food item.')
        if (child.balance < amount) throw new Error('The student card has insufficient points.')
        update(state => {
          state.children.find(item => item.id === child.id).balance = round(child.balance - amount)
          state.sales.unshift({ id: crypto.randomUUID(), child: child.name, classroom: child.classroom, school: child.school, parent: state.parent.name, phone: state.parent.phone, items, total: amount, date: new Date().toISOString() })
          log(state, 'sale', 'Canteen purchase', `${child.name} · ${items.map(item => item.name).join(', ')}`, -amount)
        })
        scannedId = ''
        navigate('merchant', 'records')
        return notify('Purchase recorded and student balance updated.')
      }
    }
  } catch (error) {
    const target = form.querySelector('.error')
    if (target) target.textContent = error.message
    else notify(error.message)
  }
})
render()
setTimeout(() => {
  loading = false
  const savedRole = sessionStorage.getItem(roleKey)
  if (Object.hasOwn(roles, savedRole)) navigate(savedRole, nav[savedRole][0][0])
  else render()
}, matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 1250)
