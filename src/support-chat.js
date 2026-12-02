import { t } from './i18n.js'
import { escapeHtml as e } from './store.js'
import { helpFromGuide, maxHelpQuestionLength, supportGuide } from './support-guide.js'

export function supportChatMarkup(role) {
  return `<p>${t('Choose a suggested question or type your own.')}</p>
    <div class="support-history" role="log" aria-label="${t('Help chat replies')}" tabindex="0"></div>
    <div class="support-prompts" aria-label="${t('Suggested questions')}">
      ${supportGuide[role].slice(0, 3).map(({ question }) => `<button type="button" class="button soft" data-help-question="${e(t(question))}">${e(t(question))}</button>`).join('')}
    </div>
    <form id="support-form">
      <label for="support-question">${t('Your question')}</label>
      <textarea id="support-question" name="question" rows="2" maxlength="${maxHelpQuestionLength}" required></textarea>
      <p class="support-status" role="status"></p>
      <div class="form-actions">
        <button class="button primary" type="submit">${t('Ask')}</button>
        <button class="button text" type="button" data-help-messages>${t('Open Messages')}</button>
      </div>
    </form>`
}

export function setupSupportChat(dialog, role, openMessages) {
  const form = dialog.querySelector('#support-form')
  const input = form.elements.question
  const history = dialog.querySelector('.support-history')
  const status = form.querySelector('[role="status"]')
  const prompts = [...dialog.querySelectorAll('[data-help-question]')]

  function addReply(label, text, outgoing = false) {
    const reply = document.createElement('article')
    reply.className = outgoing ? 'mail-item outgoing' : 'mail-item'
    const author = document.createElement('strong')
    author.className = 'mail-meta'
    author.textContent = label
    const message = document.createElement('p')
    message.textContent = text
    reply.append(author, message)
    history.append(reply)
    history.scrollTop = history.scrollHeight
  }

  function ask(question) {
    const text = question.trim()
    if (!text) {
      status.textContent = t('Enter a question.')
      return
    }
    status.textContent = ''
    addReply(t('You'), text, true)
    addReply(t('Help guide'), helpFromGuide(role, text))
    input.value = ''
  }

  form.addEventListener('submit', event => {
    event.preventDefault()
    event.stopPropagation()
    ask(input.value)
  })
  prompts.forEach(button => {
    button.addEventListener('click', () => { ask(button.dataset.helpQuestion) })
  })
  form.querySelector('[data-help-messages]').addEventListener('click', openMessages)
}
