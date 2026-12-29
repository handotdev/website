const figure = document.currentScript.closest('figure')
const button = figure.querySelector('button')
const status = figure.querySelector('[role=status]')
let timer
button.parentElement.hidden = false
button.addEventListener('click', async () => {
  clearTimeout(timer)
  button.removeAttribute('data-copied')
  const text = [...figure.querySelectorAll('p')].map(p => p.textContent).join('\n\n')
  try {
    await navigator.clipboard.writeText(text)
    figure.querySelector('textarea')?.remove()
    button.setAttribute('data-copied', '')
    status.textContent = 'Prompt copied'
    timer = setTimeout(() => {
      button.removeAttribute('data-copied')
      status.textContent = ''
    }, 2400)
  } catch {
    // Some in-app browsers block clipboard writes. Select only the prompt.
    let field = figure.querySelector('textarea')
    if (!field) {
      field = document.createElement('textarea')
      field.readOnly = true
      field.setAttribute('aria-label', 'Copy the selected prompt manually')
      field.value = text
      button.parentElement.after(field)
    }
    status.textContent = 'Copy the selected text manually.'
    field.focus()
    field.select()
    field.scrollTop = 0
    field.scrollIntoView({ block: 'center' })
  }
})
