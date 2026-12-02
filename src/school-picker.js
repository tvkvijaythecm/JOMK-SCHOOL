import { t } from './i18n.js'
import { escapeHtml as e } from './store.js'

const nearbyRadiusKm = 15
const mapEndpoint = 'https://overpass-api.de/api/interpreter'
let cachedArea

export const schoolField = () => `<div class="school-picker">
  <label for="child-school">${t('School')}</label>
  <input id="child-school" name="school" type="text" maxlength="100" required autocomplete="off"
    role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="school-results" aria-describedby="school-status">
  <ul id="school-results" class="school-results" role="listbox" aria-label="${t('School suggestions')}" hidden></ul>
  <div class="school-location">
    <button type="button" class="button outline" data-school-location>${t('Use my location')}</button>
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>
  </div>
  <p id="school-status" class="school-status" role="status">${t('Type a school name, or use your location to find nearby schools.')}</p>
</div>`

function searchKey(name) {
  return name.normalize('NFKD').replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
    .toLocaleLowerCase('en-MY').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
    .replace(/\b(?:sekolah jenis kebangsaan|s j k)\b/g, 'sjk')
    .replace(/\bsekolah kebangsaan\b/g, 'sk')
    .replace(/\bsekolah menengah kebangsaan\b/g, 'smk')
    .replace(/\b(sjkt|sjk t)\b/g, 'sjk tamil')
    .replace(/\b(sjkc|sjk c)\b/g, 'sjk cina')
    .replace(/\bsimpang 5\b/g, 'simpang lima')
}

function distanceKm(origin, point) {
  const radians = Math.PI / 180
  const latitude = (point.latitude - origin.latitude) * radians
  const longitude = (point.longitude - origin.longitude) * radians
  const a = Math.sin(latitude / 2) ** 2 +
    Math.cos(origin.latitude * radians) * Math.cos(point.latitude * radians) * Math.sin(longitude / 2) ** 2
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)))
}

async function loadAreaSchools(location, signal) {
  // Send a grid cell, and use the exact location only to sort results in the browser.
  const latitude = Math.round(location.latitude * 100) / 100
  const longitude = Math.round(location.longitude * 100) / 100
  const area = `${latitude},${longitude}`
  if (cachedArea?.id === area && cachedArea.expires > Date.now()) return cachedArea.schools

  const query = `[out:json][timeout:12];nwr["amenity"="school"][~"^name(:ms|:en|:ta)?$"~"."](around:16000,${area});out center;`
  const response = await fetch(mapEndpoint, {
    method: 'POST',
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(16000)]),
  })
  if (!response.ok) throw new Error('School lookup failed')
  const result = await response.json()
  if (result.remark) throw new Error('School lookup incomplete')
  const schools = result.elements.flatMap(item => {
    const { tags = {}, center = item } = item
    const name = (tags.name || tags['name:ms'] || tags['name:en'] || tags['name:ta'])?.trim()
    if (!name || !Number.isFinite(center.lat) || !Number.isFinite(center.lon)) return []
    const aliases = [tags['name:ms'], tags['name:en'], tags['name:ta'], tags.alt_name, tags.short_name].filter(Boolean)
    return [{ name, aliases, latitude: center.lat, longitude: center.lon }]
  })
  cachedArea = { id: area, expires: Date.now() + 5 * 60 * 1000, schools }
  return schools
}

function schoolSuggestions(known, nearby, location, value) {
  const mapped = new Map()
  if (location) {
    for (const school of nearby) {
      const distance = distanceKm(location, school)
      const key = searchKey(school.name)
      if (distance <= nearbyRadiusKm && (!mapped.has(key) || distance < mapped.get(key).distance)) {
        mapped.set(key, { ...school, distance })
      }
    }
  }
  for (const name of known) {
    const key = searchKey(name)
    if (!mapped.has(key)) mapped.set(key, { name, aliases: [], distance: Infinity })
  }
  const words = searchKey(value).split(' ').filter(Boolean)
  return [...mapped.values()].filter(({ name, aliases }) => {
    const text = searchKey([name, ...aliases].join(' '))
    return words.every(word => text.includes(word))
  }).sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name, 'en-MY'))
}

export function setupSchoolPicker(picker, knownSchools) {
  const input = picker.querySelector('input')
  const list = picker.querySelector('[role="listbox"]')
  const status = picker.querySelector('[role="status"]')
  const locateButton = picker.querySelector('[data-school-location]')
  const dialog = picker.closest('dialog')
  const controller = new AbortController()
  dialog.addEventListener('close', () => controller.abort(), { once: true })

  let matches = []
  let active = -1
  let location
  let nearby = []
  let message = status.textContent
  const isOpen = () => picker.isConnected && dialog.open && !controller.signal.aborted
  const close = () => {
    list.hidden = true
    active = -1
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  const render = () => {
    active = -1
    matches = schoolSuggestions(knownSchools, nearby, location, input.value)
    list.innerHTML = matches.map(({ name, distance }, index) => `<li id="school-option-${index}" role="option" aria-selected="false" class="school-option" data-index="${index}">
      <span>${e(name)}</span>${Number.isFinite(distance) ? `<small>${distance < 0.1 ? t('Under 100 m') : t('{0} km', [distance.toFixed(1)])}</small>` : ''}
    </li>`).join('')
    list.hidden = matches.length === 0
    input.setAttribute('aria-expanded', String(!list.hidden))
    input.removeAttribute('aria-activedescendant')
    status.textContent = !matches.length && location && nearby.length && input.value.trim()
      ? t('No matching suggestions. You can enter the school name manually.')
      : message
  }
  const select = index => {
    if (!matches[index]) return
    input.value = matches[index].name
    input.focus()
    close()
    status.textContent = message
  }

  input.addEventListener('input', render)
  input.addEventListener('focus', render)
  input.addEventListener('click', () => { if (list.hidden) render() })
  picker.addEventListener('focusout', event => {
    // Collapsing the list would move the close button before a mobile tap finishes.
    if (event.relatedTarget?.matches('[data-action="close"]')) return
    if (!picker.contains(event.relatedTarget)) close()
  })
  list.addEventListener('mousedown', event => event.preventDefault())
  list.addEventListener('click', event => {
    const option = event.target.closest('[data-index]')
    if (option) select(Number(option.dataset.index))
  })
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !list.hidden) {
      event.preventDefault()
      close()
    } else if (event.key === 'Enter' && !list.hidden && active >= 0) {
      event.preventDefault()
      select(active)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (list.hidden) render()
      if (!matches.length) return
      event.preventDefault()
      if (active >= 0) list.children[active].setAttribute('aria-selected', 'false')
      active = event.key === 'ArrowDown' ? Math.min(active + 1, matches.length - 1) : (active < 0 ? matches.length - 1 : Math.max(active - 1, 0))
      const option = list.children[active]
      option.setAttribute('aria-selected', 'true')
      input.setAttribute('aria-activedescendant', option.id)
      option.scrollIntoView({ block: 'nearest' })
    }
  })

  locateButton.addEventListener('click', async () => {
    if (locateButton.getAttribute('aria-busy') === 'true') return
    const setMessage = value => { message = status.textContent = value }
    if (!navigator.geolocation) {
      setMessage(t('Location is unavailable. Enter the school name manually.'))
      return
    }
    locateButton.setAttribute('aria-busy', 'true')
    setMessage(t('Getting your location…'))
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000, maximumAge: 300000 })
      })
      if (!isOpen()) return
      setMessage(t('Finding nearby schools…'))
      const schools = await loadAreaSchools(position.coords, controller.signal)
      if (!isOpen()) return
      location = position.coords
      nearby = schools
      const hasNearbySchools = nearby.some(school => distanceKm(location, school) <= nearbyRadiusKm)
      setMessage(hasNearbySchools ? t('Nearby schools appear first. Distances are approximate.') : t('No mapped schools found within 15 km. Enter the school name manually.'))
      if (picker.contains(document.activeElement)) {
        input.focus()
        render()
      }
    } catch (error) {
      if (!isOpen()) return
      setMessage(error.code === 1
        ? t('Location access was denied. Enter the school name manually.')
        : t('Nearby schools are unavailable right now. Enter the school name manually.'))
    } finally {
      locateButton.removeAttribute('aria-busy')
    }
  })
}
