import { pdfText } from './pdf-text.js'
import { language, t } from './i18n.js'
import { jsPDF } from 'jspdf'
import { orderItemName, saleDateTime } from './sales-reports.js'
import { dateLabel, money, round } from './store.js'

export async function downloadDailySales(report) {
  // Load Tamil glyphs for labels and names before the first line is drawn.
  const tamil = /[\u0b80-\u0bff]/u
  const hasTamil = report.sales.some(sale => [sale.child, sale.classroom, sale.school, ...sale.items.map(item => item.name)].some(value => tamil.test(value)))
  if (language === 'ta' || hasTamil) {
    await Promise.all(['400', '700'].map(weight => document.fonts.load(`${weight} 22px "Noto Sans Tamil Variable"`, 'தமிழ்')))
  }
  const pdf = new jsPDF({ format: 'a4', compress: true })
  const pageWidth = 1120
  const pageHeight = 1584
  const scale = pdf.internal.pageSize.getWidth() / pageWidth
  const inset = 64
  const right = pageWidth - inset
  const width = right - inset
  const text = pdfText(pdf, scale, width)
  let y = 0
  let pageNo = 0

  function rule(baseline) {
    pdf.setFillColor('#e6d8df')
    pdf.rect(inset * scale, baseline * scale, width * scale, 2 * scale, 'F')
  }

  function startPage() {
    pageNo += 1
    pdf.setFillColor('#a21446')
    pdf.rect(0, 0, pageWidth * scale, 12 * scale, 'F')
    text('Jomkumpul School', inset, 75, { size: 23, bold: true, color: '#8e1745' })
    text(t('Daily sales report'), inset, 128, { size: 43, bold: true })
    const count = report.sales.length
    text(t('{0} · {1} {2} · Malaysia time', [dateLabel(report.date), count, t(count === 1 ? 'order' : 'orders')]), inset, 168, { maxWidth: width - 315 })
    text(t('Total {0}', [money(report.cents / 100)]), right, 168, { bold: true, align: 'right', maxWidth: 300 })
    rule(191)
    text(t('Page {0}', [pageNo]), right, pageHeight - 43, { align: 'right', size: 17 })
    y = 229
  }

  function ensureSpace(height) {
    if (y + height < pageHeight - 80) return false
    pdf.addPage()
    startPage()
    return true
  }

  startPage()
  for (const [index, sale] of report.sales.entries()) {
    const order = t('Order {0}', [index + 1])
    ensureSpace(155)
    text(`${order} · ${sale.child}`, inset, y, { bold: true, maxWidth: width - 220 })
    text(money(sale.total), right, y, { bold: true, align: 'right', maxWidth: 200 })
    y += 27
    text(`${sale.classroom} · ${sale.school}`, inset, y, { size: 19 })
    y += 24
    text(`${saleDateTime(sale.date)} · ${sale.id}`, inset, y, { size: 18, color: '#5c4652' })
    y += 34

    for (const item of sale.items) {
      if (ensureSpace(33)) {
        text(t('{0} continued', [order]), inset, y, { bold: true })
        y += 34
      }
      text(t('{0} × {1} · {2} each', [item.quantity, orderItemName(item), money(item.price)]), inset + 16, y, { size: 20, maxWidth: width - 216 })
      text(money(round(item.price * item.quantity)), right, y, { size: 20, align: 'right', maxWidth: 184 })
      y += 30
    }

    if (y < pageHeight - 80) rule(y - 9)
    y += 26
  }
  pdf.save(`daily-sales-${report.day.replace(/[^\d]+/g, '-')}.pdf`)
}
