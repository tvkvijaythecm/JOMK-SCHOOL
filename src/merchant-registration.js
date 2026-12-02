import { t } from './i18n.js'
const databaseName = 'jomkumpul-school-merchant'
const storeName = 'registration'
const merchantKey = 'merchant'
const maxSsmBytes = 5_000_000

function openRegistrationDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withRegistrationStore(mode, action) {
  const database = await openRegistrationDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode)
      const request = action(transaction.objectStore(storeName))
      transaction.oncomplete = () => resolve(request.result ?? null)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export const getMerchantRegistration = () => withRegistrationStore('readonly', store => store.get(merchantKey))

async function ssmDocument(file) {
  if (!file?.size) throw new Error(t('Upload your company’s SSM document.'))
  if (file.size >= maxSsmBytes) throw new Error(t('The SSM document must be under 5 MB.'))
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer())
  const isPdf = String.fromCharCode(...header) === '%PDF-'
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
  if (!isPdf && !isJpeg) throw new Error(t('Upload the SSM document as a PDF or JPEG.'))
  const type = isPdf ? 'application/pdf' : 'image/jpeg'
  const extension = isPdf ? '.pdf' : '.jpg'
  const name = (file.name.replace(/\.[^.]*$/, '').replace(/[/\\]/g, '_') || 'SSM') + extension
  return { name, data: file.slice(0, file.size, type) }
}

export async function registerMerchant({ company, email, phone, file }) {
  const document = await ssmDocument(file)
  const account = { company, email, phone, document, registeredAt: new Date().toISOString() }
  try {
    await withRegistrationStore('readwrite', store => store.add(account, merchantKey))
  } catch (error) {
    if (error?.name === 'ConstraintError') throw new Error(t('A Merchant account is already registered. Close this form and log in.'))
    throw new Error(t('The SSM document could not be saved in this browser.'))
  }
  return account
}

export function downloadSsm(file) {
  const url = URL.createObjectURL(file.data)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
