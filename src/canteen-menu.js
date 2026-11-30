import { escapeHtml as e, money, round, update } from './store.js'

export function saveMenuItem(role, { id, revision, name, rawPrice }) {
  if (role !== 'merchant') throw new Error('Only Merchant can manage the canteen menu.')
  const price = Number(rawPrice)
  if (!name || name.length > 80) throw new Error('Enter an item name up to 80 characters.')
  if (!rawPrice || price < 0 || !Number.isSafeInteger(Math.round(price * 100)) || price !== round(price)) {
    throw new Error('Enter a valid price in RM with up to two decimal places.')
  }

  return update(state => {
    if (!id) {
      state.canteenMenu.push({ id: crypto.randomUUID(), name, price, revision: 0 })
      return
    }
    const item = state.canteenMenu.find(entry => entry.id === id)
    if (!item || item.revision !== revision) throw new Error('This item changed. Close this form and reopen it.')
    Object.assign(item, { name, price, revision: revision + 1 })
  })
}

export function removeMenuItem(role, id, revision) {
  if (role !== 'merchant') throw new Error('Only Merchant can manage the canteen menu.')
  return update(state => {
    const index = state.canteenMenu.findIndex(item => item.id === id && item.revision === revision)
    if (index === -1) throw new Error('This item changed. Close this form and open the menu again.')
    state.canteenMenu.splice(index, 1)
  })
}

export function menuList(items) {
  if (!items.length) return '<div class="empty">No food items yet. Add an item to start taking orders.</div>'
  return `<div class="menu-list">${items.map(item => `<article class="panel menu-item">
    <div><h3>${e(item.name)}</h3><p>${money(item.price)}</p></div>
    <div class="form-actions">
      <button type="button" class="button outline" data-action="edit-menu-item" data-id="${e(item.id)}" aria-label="Edit ${e(item.name)}">Edit</button>
      <button type="button" class="button text" data-action="remove-menu-item" data-id="${e(item.id)}" aria-label="Remove ${e(item.name)}">Remove</button>
    </div>
  </article>`).join('')}</div>`
}

export function menuItemForm(item) {
  return `<form id="menu-item-form" data-id="${e(item?.id ?? '')}" data-revision="${item?.revision ?? 0}">
    <label>Item name<input name="name" required maxlength="80" value="${e(item?.name ?? '')}"></label>
    <label>Price (RM)<input name="price" type="number" inputmode="decimal" required min="0" step="0.01" value="${item?.price ?? ''}"></label>
    <p class="error" role="alert"></p>
    <button class="button primary full" type="submit">Save item</button>
  </form>`
}

export function removeMenuItemForm(item) {
  return `<p>Remove <strong>${e(item.name)}</strong> from checkout? Past sales will keep this item and its recorded price.</p>
    <form id="remove-menu-item-form" data-id="${e(item.id)}" data-revision="${item.revision}">
      <p class="error" role="alert"></p>
      <button class="button primary full" type="submit">Remove item</button>
    </form>`
}
