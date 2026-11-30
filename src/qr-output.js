const cardTitle = 'Jomkumpul School'
const cardLabel = 'Student QR card'

export function printQr(canvas) {
  document.querySelector('#student-qr-print')?.remove()
  const sheet = document.createElement('section')
  sheet.id = 'student-qr-print'
  const heading = document.createElement('h1')
  heading.textContent = cardTitle
  const label = document.createElement('p')
  label.textContent = cardLabel
  const copy = document.createElement('canvas')
  copy.width = canvas.width
  copy.height = canvas.height
  copy.getContext('2d').drawImage(canvas, 0, 0)
  const code = document.createElement('code')
  code.textContent = canvas.dataset.code
  sheet.append(heading, label, copy, code)
  document.body.append(sheet)
  window.addEventListener('afterprint', () => sheet.remove(), { once: true })
  window.print()
}

export function downloadQrPng(canvas) {
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = `${canvas.dataset.code}.png`
  link.click()
}

export function downloadQrPdf(canvas, jsPDF) {
  const pdf = new jsPDF({ unit: 'mm', format: 'a6' })
  const center = pdf.internal.pageSize.getWidth() / 2
  const qrSize = 62
  pdf.setFontSize(17)
  pdf.text(cardTitle, center, 21, { align: 'center' })
  pdf.setFontSize(11)
  pdf.text(cardLabel, center, 29, { align: 'center' })
  pdf.addImage(canvas, 'PNG', center - qrSize / 2, 36, qrSize, qrSize)
  pdf.setFont('courier')
  pdf.setFontSize(8)
  pdf.text(canvas.dataset.code, center, 104, { align: 'center' })
  pdf.save(`${canvas.dataset.code}.pdf`)
}
