const figure = document.currentScript.closest('figure')
const body = figure.querySelector('.prompt-body')
const toggle = figure.querySelector('.prompt-toggle')
const button = figure.querySelector('figcaption button')
const status = figure.querySelector('[role=status]')

// Use the rendered height, since a short prompt can wrap on narrow screens.
function measure() {
  const style = getComputedStyle(body)
  const limit = parseFloat(style.lineHeight) * Number(style.getPropertyValue('--lines'))
  toggle.hidden = body.scrollHeight <= Math.ceil(limit)
}
if (window.ResizeObserver) {
  toggle.setAttribute('aria-expanded', 'false')
  new ResizeObserver(measure).observe(body)
  measure()
  toggle.addEventListener('click', () => {
    const collapse = toggle.getAttribute('aria-expanded') === 'true'
    toggle.setAttribute('aria-expanded', String(!collapse))
    if (collapse && figure.getBoundingClientRect().top < 0) figure.scrollIntoView({ block: 'nearest' })
  })
}

let timer
button.hidden = false
button.addEventListener('click', async () => {
  clearTimeout(timer)
  button.removeAttribute('data-copied')
  const text = [...body.children].map(p => p.textContent).join('\n\n')
  try {
    await navigator.clipboard.writeText(text)
    figure.querySelector('textarea')?.remove()
    button.setAttribute('data-copied', '')
    status.textContent = 'Copied'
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
      body.before(field)
    }
    status.textContent = 'Copy manually'
    field.focus()
    field.select()
    field.scrollTop = 0
    field.scrollIntoView({ block: 'center' })
  }
})
