import { foodItem } from './canteen-menu.js'
import { t } from './i18n.js'
import { escapeHtml as e } from './store.js'

const categories = { Food: 'utensils', Drinks: 'cup-soda', Snacks: 'cookie' }
const pricePattern = /^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/
const priceLength = 17
const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace']

export function posKeypad(category, price) {
  return `<form id="pos-form">
    <p id="pos-hint">${t('Choose a category, enter a price, then press Enter.')}</p>
    <fieldset class="pos-categories">
      <legend class="visually-hidden">${t('Category')}</legend>
      ${Object.entries(categories).map(([name, glyph]) => `<label class="pos-category">
        <input class="visually-hidden" type="radio" name="category" value="${name}" ${name === category ? 'checked' : ''}>
        <span class="button outline"><i data-lucide="${glyph}" aria-hidden="true"></i><span>${t(name)}</span></span>
      </label>`).join('')}
    </fieldset>
    <label class="pos-amount" for="pos-price">
      ${t('Price (RM)')}
      <input id="pos-price" name="price" type="text" inputmode="decimal" autocomplete="off" maxlength="${priceLength}"
        placeholder="0.00" value="${e(price)}" aria-describedby="pos-hint pos-error">
    </label>
    <div class="pos-keys" role="group" aria-label="${t('Price keypad')}">
      ${keys.map(key => {
        const label = key === '.' ? t('Decimal point') : key === 'backspace' ? t('Delete last digit') : key
        return `<button type="button" class="button outline" data-action="pos-key" data-id="${key}" aria-label="${label}">${key === 'backspace' ? '⌫' : key}</button>`
      }).join('')}
    </div>
    <p id="pos-error" class="error" role="alert"></p>
    <button type="submit" class="button primary pos-enter">${t('Enter')} <span aria-hidden="true">↵</span></button>
  </form>`
}

export function enterPosKey(price, key) {
  if (key === 'backspace') return price.slice(0, -1)
  const next = key === '.' && !price ? '0.' : price + key
  return next.length <= priceLength && pricePattern.test(next.replace(',', '.')) ? next : price
}

export function posItem(category, price) {
  if (!Object.hasOwn(categories, category)) throw new Error(t('Choose a category.'))
  const amount = price.replace(',', '.')
  if (!pricePattern.test(amount)) {
    throw new Error(t('Enter a valid price in RM with up to two decimal places.'))
  }
  const item = foodItem(category, amount)
  return { ...item, id: `manual-${category}-${item.price}`, manual: true }
}
