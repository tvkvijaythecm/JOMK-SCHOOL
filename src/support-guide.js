import { language, t } from './i18n.js'
export const supportGuide = {
  parent: [
    {
      question: 'What if my child loses their QR?',
      keywords: ['lost', 'lost qr', 'lost my', 'lost the', 'misplaced', 'damaged', 'replacement', 'replace'],
      ms: ['hilang', 'rosak', 'ganti', 'penggantian'],
      ta: ['தொலைந்தால்', 'தொலைந்தது', 'காணவில்லை', 'சேதம்', 'மாற்று'],
      answer: 'Open My children and find QR Lost/Replacement. Select your child, turn on the kill switch and select Replace QR. The old code stops working immediately and your child keeps their balance.',
    },
    {
      question: 'How do I create a child QR card?',
      keywords: ['add child', 'create', 'child card', 'qr', 'photo'],
      ms: ['tambah anak', 'cipta kad', 'foto', 'gambar'],
      ta: ['குழந்தையைச் சேர்', 'அட்டையை உருவாக்கு', 'புகைப்படம்'],
      answer: 'Open My children and choose Add child. Enter your child’s name, school, class and year or form, then upload a photo and select Create QR card. Use View QR to see or download the card.',
    },
    {
      question: 'How do I buy points?',
      keywords: ['buy', 'top up', 'topup', 'payment', 'pay', 'rm1', 'price', 'pending'],
      ms: ['beli', 'tambah nilai', 'bayar', 'bayaran'],
      ta: ['வாங்க', 'வாங்குவது', 'கட்டணம்', 'செலுத்து'],
      answer: 'Open My wallet and select Buy points. Enter the amount, generate the payment QR, and select Simulate payment to credit the wallet. One point costs RM1 in the demo, and no real payment is made.',
    },
    {
      question: 'How do I give my child points?',
      keywords: ['allocate', 'give', 'transfer', 'send points', 'child balance', 'fund', 'recharge', 'insufficient'],
      ms: ['agih', 'agihkan', 'pindah', 'pindahkan', 'baki anak'],
      ta: ['ஒதுக்கு', 'ஒதுக்குவது', 'பரிமாற்றம்', 'குழந்தையின் இருப்பு'],
      answer: 'In My children, choose Allocate on the child’s card. Enter a whole number of points up to your available parent wallet balance. The child’s balance updates and the QR stays the same.',
    },
    {
      question: 'Can I find nearby schools?',
      keywords: ['school', 'schools', 'nearby', 'near me', 'location', 'distance'],
      ms: ['sekolah', 'berdekatan', 'lokasi', 'jarak'],
      ta: ['பள்ளி', 'பள்ளிகளை', 'அருகிலுள்ள', 'இருப்பிடம்', 'தொலைவு'],
      answer: 'In Add child, tap Use my location and allow location access. Type the school name to filter nearby suggestions. You can also enter a school name manually.',
    },
    {
      question: 'Where can I see a canteen purchase?',
      keywords: ['purchase', 'spent', 'spending', 'history', 'activity', 'canteen', 'order', 'transaction'],
      ms: ['pembelian', 'sejarah', 'aktiviti', 'kantin', 'transaksi'],
      ta: ['கொள்முதலை', 'செயல்பாடுகள்', 'வரலாறு', 'சிற்றுண்டிச்சாலை'],
      answer: 'Open Activity to see top-ups, point allocations and canteen purchases. My children shows the current balance for each child.',
    },
  ],
  merchant: [
    {
      question: 'How do I scan a student QR card?',
      keywords: ['scan', 'camera', 'qr', 'upload', 'image', 'card code', 'no match'],
      ms: ['imbas', 'kamera', 'muat naik', 'kod kad'],
      ta: ['ஸ்கேன்', 'கேமரா', 'பதிவேற்று', 'அட்டைக் குறியீடு'],
      answer: 'In Checkout, select Scan to use the camera or Upload to choose a QR image. You can also enter the printed card code and select QR Code. Check the student details before creating the order.',
    },
    {
      question: 'How do I complete a purchase?',
      keywords: ['complete', 'checkout', 'purchase', 'menu', 'food', 'quantity', 'order', 'charge'],
      ms: ['bayaran', 'pembelian', 'pesanan', 'makanan'],
      ta: ['கொள்முதல்', 'ஆர்டர்', 'பில்', 'உணவு'],
      answer: 'Find the student card. Choose Food, Drinks, or Snacks, enter the price, and press Enter to add the item. You can also open the Food menu and tap saved items. Review the total and choose Complete purchase.',
    },
    {
      question: 'What if the card has too few points?',
      keywords: ['insufficient', 'too few', 'not enough', 'low balance', 'balance', 'points', 'declined'],
      ms: ['baki', 'mata', 'tidak cukup', 'tidak mencukupi'],
      ta: ['இருப்பு', 'புள்ளிகள்', 'போதாது', 'போதுமான'],
      answer: 'Checkout needs enough points on the child’s card. Reduce the order or ask the parent to allocate more points from their wallet, then try again.',
    },
    {
      question: 'How do I manage the canteen menu?',
      keywords: ['manage menu', 'add item', 'edit item', 'remove item', 'edit menu', 'change price'],
      ms: ['urus menu', 'tambah item', 'sunting item', 'buang item', 'harga'],
      ta: ['உணவுப் பட்டியல்', 'பொருளைச் சேர்', 'பொருளைத் திருத்து', 'விலை'],
      answer: 'Open Settings and turn on Enable food menu. Select Add item to give it a category, name and price. Edit or remove items in the same section. The keypad works with the menu on or off.',
    },
    {
      question: 'Where can I check past sales?',
      keywords: ['sales', 'record', 'records', 'receipt', 'receipts', 'history', 'transaction'],
      ms: ['jualan', 'rekod', 'resit', 'sejarah', 'transaksi'],
      ta: ['விற்பனை', 'விற்பனைகளை', 'பதிவுகள்', 'ரசீது', 'வரலாறு'],
      answer: 'Open Sales records to review completed orders, items, totals, student details and parent contact information.',
    },
  ],
}

const messagingHelp = {
  question: 'How do I contact another portal?',
  keywords: ['contact', 'message', 'messages', 'notification', 'notifications', 'reply', 'support', 'jomkumpul'],
  ms: ['hubungi', 'mesej', 'pemberitahuan', 'balas', 'bantuan'],
  ta: ['தொடர்பு', 'தொடர்புகொள்வது', 'செய்தி', 'செய்திகள்', 'அறிவிப்பு', 'உதவி'],
  answer: 'Open Messages, choose a portal, write your note and select Send message or Send notification. Demo messages are shared between roles in the same browser profile.',
}

export const maxHelpQuestionLength = 350
export const isHelpRole = role => typeof role === 'string' && Object.hasOwn(supportGuide, role)

const normalize = value => value.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()

export function helpFromGuide(role, question) {
  const normalized = normalize(question)
  const words = ` ${normalized} `
  let best = 0
  let answer = t('I can help with the app steps listed above. Try asking about one of those topics, or open Messages to contact Jomkumpul.')
  for (const topic of [...supportGuide[role], messagingHelp]) {
    const suggested = [normalize(topic.question), normalize(t(topic.question))]
    if (suggested.includes(normalized)) return t(topic.answer)
    const score = normalized && suggested.some(text => text.includes(normalized)) ? 4 : 0
    const keywords = [...topic.keywords, ...(topic[language] ?? [])]
    const total = keywords.reduce((sum, term) => sum + (words.includes(` ${normalize(term)} `) ? term.split(' ').length : 0), score)
    if (total <= best) continue
    best = total
    answer = t(topic.answer)
  }
  return answer
}
