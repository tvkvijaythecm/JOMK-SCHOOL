export function pdfText(pdf, scale, width) {
  const lineImage = document.createElement('canvas')

  return function text(value, x, baseline, { size = 22, bold = false, align = 'left', maxWidth = width, color = '#271f26' } = {}) {
    const line = String(value).replace(/[\u00a0\u202f]/g, ' ')
    if (/[^\u0020-\u00ff]/.test(line)) {
      // The browser shapes names that the built-in PDF font cannot render.
      lineImage.width = Math.ceil(maxWidth * 2)
      lineImage.height = Math.ceil(size * 4)
      const ctx = lineImage.getContext('2d')
      ctx.scale(2, 2)
      ctx.font = `${bold ? '700' : '400'} ${size}px 'Noto Sans Tamil Variable', system-ui, sans-serif`
      ctx.textAlign = align
      ctx.fillStyle = color
      const offset = { left: 0, center: maxWidth / 2, right: maxWidth }[align]
      ctx.fillText(line, offset, size, maxWidth)
      pdf.addImage(lineImage, 'PNG', (x - offset) * scale,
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
}
