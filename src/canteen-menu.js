import { t } from './i18n.js'
import { escapeHtml as e, money, round, update } from './store.js'

const categories = ['Food', 'Drinks', 'Desserts', 'Other']

export function foodItem(name, rawPrice) {
  const price = Number(rawPrice)
  if (!name || name.length > 80) throw new Error(t('Enter an item name up to 80 characters.'))
  if (!rawPrice || price < 0 || !Number.isSafeInteger(Math.round(price * 100)) || price !== round(price)) {
    throw new Error(t('Enter a valid price in RM with up to two decimal places.'))
  }
  return { name, price }
}

export function setMenuEnabled(role, enabled) {
  if (role !== 'merchant') throw new Error(t('Only Merchant can manage the canteen menu.'))
  return update(state => { state.canteenMenuEnabled = enabled })
}

export function saveMenuItem(role, { id, revision, name, rawPrice, category }) {
  if (role !== 'merchant') throw new Error(t('Only Merchant can manage the canteen menu.'))
  if (!categories.includes(category)) throw new Error(t('Choose a category.'))
  const details = { ...foodItem(name, rawPrice), category }
  return update(state => {
    if (!state.canteenMenuEnabled) throw new Error(t('Enable the food menu in Settings before editing it.'))
    if (!id) {
      state.canteenMenu.push({ id: crypto.randomUUID(), ...details, revision: 0 })
      return
    }
    const item = state.canteenMenu.find(entry => entry.id === id)
    if (!item || item.revision !== revision) throw new Error(t('This item changed. Close this form and reopen it.'))
    Object.assign(item, { ...details, revision: revision + 1 })
  })
}

export function removeMenuItem(role, id, revision) {
  if (role !== 'merchant') throw new Error(t('Only Merchant can manage the canteen menu.'))
  return update(state => {
    if (!state.canteenMenuEnabled) throw new Error(t('Enable the food menu in Settings before editing it.'))
    const index = state.canteenMenu.findIndex(item => item.id === id && item.revision === revision)
    if (index === -1) throw new Error(t('This item changed. Close this form and open the menu again.'))
    state.canteenMenu.splice(index, 1)
  })
}

function menuGroups(items, renderItems) {
  return categories.map(category => {
    const matching = items.filter(item => item.category === category)
    if (!matching.length) return ''
    return `<div class="menu-category"><h3>${t(category)}</h3>${renderItems(matching)}</div>`
  }).join('')
}

export function checkoutMenu(items) {
  if (!items.length) return `<p>${t('Add food items in Settings before taking an order.')}</p>`
  return `<p>${t('Tap an item to add one. Tap again for another.')}</p>` + menuGroups(items, group =>
    `<div class="menu-picks">${group.map(item => `<button type="button" class="button outline menu-pick" data-action="add-order-item" data-id="${e(item.id)}" data-revision="${item.revision}">
      <strong>${e(item.name)}</strong><small>${money(item.price)}</small>
    </button>`).join('')}</div>`)
}

function foodFields(item) {
  return `<label>${t('Item name')}<input name="name" required maxlength="80" value="${e(item?.name ?? '')}"></label>
    <label>${t('Price (RM)')}<input name="price" type="number" inputmode="decimal" required min="0" step="0.01" value="${item?.price ?? ''}"></label>`
}

export function manualFoodForm() {
  return `<form id="manual-food-form">${foodFields()}
    <p class="error" role="alert"></p>
    <button class="button outline" type="submit">${t('Add to order')}</button>
  </form>`
}

export function menuList(items) {
  if (!items.length) return `<div class="empty">${t('No food items yet. Add an item to start taking orders.')}</div>`
  return menuGroups(items, group => `<div class="menu-list">${group.map(item => `<article class="panel menu-item">
    <div><h4>${e(item.name)}</h4><p>${money(item.price)}</p></div>
    <div class="form-actions">
      <button type="button" class="button outline" data-action="edit-menu-item" data-id="${e(item.id)}" aria-label="${t('Edit {0}', [e(item.name)])}">${t('Edit')}</button>
      <button type="button" class="button text" data-action="remove-menu-item" data-id="${e(item.id)}" aria-label="${t('Remove {0}', [e(item.name)])}">${t('Remove')}</button>
    </div>
  </article>`).join('')}</div>`)
}

export function menuItemForm(item) {
  return `<form id="menu-item-form" data-id="${e(item?.id ?? '')}" data-revision="${item?.revision ?? 0}">
    <label>${t('Category')}<select name="category">${categories.map(category => `<option value="${category}" ${category === item?.category ? 'selected' : ''}>${t(category)}</option>`).join('')}</select></label>
    ${foodFields(item)}
    <p class="error" role="alert"></p>
    <button class="button primary full" type="submit">${t('Save item')}</button>
  </form>`
}

export function removeMenuItemForm(item) {
  return `<p>${t('Remove {0} from checkout? Past sales will keep this item and its recorded price.', [`<strong>${e(item.name)}</strong>`])}</p>
    <form id="remove-menu-item-form" data-id="${e(item.id)}" data-revision="${item.revision}">
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">${t('Remove item')}</button>
    </form>`
}
