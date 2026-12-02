import { jsPDF } from 'jspdf'
import { saleDateTime } from './sales-reports.js'
import { dateLabel, money, round } from './store.js'

export function downloadDailySales(report) {
  const pdf = new jsPDF({ format: 'a4', compress: true })
  const pageWidth = 1120
  const pageHeight = 1584
  const scale = pdf.internal.pageSize.getWidth() / pageWidth
  const inset = 64
  const right = pageWidth - inset
  const width = right - inset
  const lineImage = document.createElement('canvas')
  let y = 0
  let pageNo = 0

  function text(value, x, baseline, { size = 22, bold = false, align = 'left', maxWidth = width, color = '#271f26' } = {}) {
    const line = String(value).replace(/[\u00a0\u202f]/g, ' ')
    if (/[^\u0020-\u00ff]/.test(line)) {
      // The browser shapes names that the built-in PDF font cannot render.
      lineImage.width = Math.ceil(maxWidth * 2)
      lineImage.height = Math.ceil(size * 4)
      const ctx = lineImage.getContext('2d')
      ctx.scale(2, 2)
      ctx.font = `${bold ? '700' : '400'} ${size}px system-ui, sans-serif`
      ctx.textAlign = align
      ctx.fillStyle = color
      ctx.fillText(line, align === 'right' ? maxWidth : 0, size, maxWidth)
      pdf.addImage(lineImage, 'PNG', (align === 'right' ? x - maxWidth : x) * scale,
        (baseline - size) * scale, maxWidth * scale, size * 2 * scale, undefined, 'FAST')
      return
    }

    const fontSize = size * scale * 72 / 25.4
    pdf.setFont('helvetica', bold ? 'bold' : 'normal')
    pdf.setTextColor(color)
    pdf.setFontSize(fontSize)
    const availableWidth = maxWidth * scale
    const textWidth = pdf.getTextWidth(line)
    if (textWidth > availableWidth) pdf.setFontSize(fontSize * availableWidth / textWidth)
    pdf.text(line, x * scale, baseline * scale, { align })
  }

  function rule(baseline) {
    pdf.setFillColor('#e6d8df')
    pdf.rect(inset * scale, baseline * scale, width * scale, 2 * scale, 'F')
  }

  function startPage() {
    pageNo += 1
    pdf.setFillColor('#a21446')
    pdf.rect(0, 0, pageWidth * scale, 12 * scale, 'F')
    text('Jomkumpul School', inset, 75, { size: 23, bold: true, color: '#8e1745' })
    text('Daily sales report', inset, 128, { size: 43, bold: true })
    const count = report.sales.length
    text(`${dateLabel(report.date)} · ${count} ${count === 1 ? 'order' : 'orders'} · Malaysia time`, inset, 168, { maxWidth: width - 315 })
    text(`Total ${money(report.cents / 100)}`, right, 168, { bold: true, align: 'right', maxWidth: 300 })
    rule(191)
    text(`Page ${pageNo}`, right, pageHeight - 43, { align: 'right', size: 17 })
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
    const order = `Order ${index + 1}`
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
        text(`${order} continued`, inset, y, { bold: true })
        y += 34
      }
      text(`${item.quantity} × ${item.name} · ${money(item.price)} each`, inset + 16, y, { size: 20, maxWidth: width - 216 })
      text(money(round(item.price * item.quantity)), right, y, { size: 20, align: 'right', maxWidth: 184 })
      y += 30
    }

    if (y < pageHeight - 80) rule(y - 9)
    y += 26
  }
  pdf.save(`daily-sales-${report.day.replace(/[^\d]+/g, '-')}.pdf`)
}
