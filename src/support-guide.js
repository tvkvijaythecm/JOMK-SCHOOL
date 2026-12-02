export const supportGuide = {
  parent: [
    {
      question: 'What if my child loses their QR?',
      keywords: ['lost', 'lost qr', 'lost my', 'lost the', 'misplaced', 'damaged', 'replacement', 'replace'],
      answer: 'Open My children and find QR Lost/Replacement. Select your child, turn on the kill switch and select Replace QR. The old code stops working immediately and your child keeps their balance.',
    },
    {
      question: 'How do I create a child QR card?',
      keywords: ['add child', 'create', 'child card', 'qr', 'photo'],
      answer: 'Open My children and choose Add child. Enter your child’s name, school, class and year or form, then upload a photo and select Create QR card. Use View QR to see or download the card.',
    },
    {
      question: 'How do I buy points?',
      keywords: ['buy', 'top up', 'topup', 'payment', 'pay', 'rm1', 'price', 'pending'],
      answer: 'Open My wallet and select Buy points. Enter the amount, generate the payment QR, and select Simulate payment to credit the wallet. One point costs RM1 in the demo, and no real payment is made.',
    },
    {
      question: 'How do I give my child points?',
      keywords: ['allocate', 'give', 'transfer', 'send points', 'child balance', 'fund', 'recharge', 'insufficient'],
      answer: 'In My children, choose Allocate on the child’s card. Enter a whole number of points up to your available parent wallet balance. The child’s balance updates and the QR stays the same.',
    },
    {
      question: 'Can I find nearby schools?',
      keywords: ['school', 'schools', 'nearby', 'near me', 'location', 'distance'],
      answer: 'In Add child, tap Use my location and allow location access. Type the school name to filter nearby suggestions. You can also enter a school name manually.',
    },
    {
      question: 'Where can I see a canteen purchase?',
      keywords: ['purchase', 'spent', 'spending', 'history', 'activity', 'canteen', 'order', 'transaction'],
      answer: 'Open Activity to see top-ups, point allocations and canteen purchases. My children shows the current balance for each child.',
    },
  ],
  merchant: [
    {
      question: 'How do I scan a student QR card?',
      keywords: ['scan', 'camera', 'qr', 'upload', 'image', 'card code', 'no match'],
      answer: 'Open Checkout. Use the camera with browser permission, upload an image of the QR, or enter the printed card code and select Find card. Check the student details before creating the order.',
    },
    {
      question: 'How do I complete a purchase?',
      keywords: ['complete', 'checkout', 'purchase', 'menu', 'food', 'quantity', 'order', 'charge'],
      answer: 'Find the student card, then tap each menu item once per serving. If the menu is off, enter the item and price. Review the total and choose Complete purchase.',
    },
    {
      question: 'What if the card has too few points?',
      keywords: ['insufficient', 'too few', 'not enough', 'low balance', 'balance', 'points', 'declined'],
      answer: 'Checkout needs enough points on the child’s card. Reduce the order or ask the parent to allocate more points from their wallet, then try again.',
    },
    {
      question: 'How do I manage the canteen menu?',
      keywords: ['manage menu', 'add item', 'edit item', 'remove item', 'edit menu', 'change price'],
      answer: 'Open Settings and turn on Enable food menu. Select Add item to give it a category, name and price. Edit or remove items in the same section. Turn the menu off if you prefer to enter items manually at checkout.',
    },
    {
      question: 'Where can I check past sales?',
      keywords: ['sales', 'record', 'records', 'receipt', 'receipts', 'history', 'transaction'],
      answer: 'Open Sales records to review completed orders, items, totals, student details and parent contact information.',
    },
  ],
}

const messagingHelp = {
  question: 'How do I contact another portal?',
  keywords: ['contact', 'message', 'messages', 'notification', 'notifications', 'reply', 'support', 'jomkumpul'],
  answer: 'Open Messages, choose a portal, write your note and select Send message or Send notification. Demo messages are shared between roles in the same browser profile.',
}

export const maxHelpQuestionLength = 350
export const isHelpRole = role => typeof role === 'string' && Object.hasOwn(supportGuide, role)

export function helpFromGuide(role, question) {
  const normalized = question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
  const words = ` ${normalized} `
  let best = 0
  let answer = 'I can help with the app steps listed above. Try asking about one of those topics, or open Messages to contact Jomkumpul.'
  for (const topic of [...supportGuide[role], messagingHelp]) {
    const score = normalized && topic.question.toLowerCase().includes(normalized) ? 4 : 0
    const total = topic.keywords.reduce((sum, term) => sum + (words.includes(` ${term} `) ? term.split(' ').length : 0), score)
    if (total <= best) continue
    best = total
    answer = topic.answer
  }
  return answer
}
