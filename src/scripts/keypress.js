const figure = document.currentScript.closest('figure')
const buttons = figure.querySelectorAll('button')
const screens = [...figure.querySelectorAll('[data-delay]')]
const status = figure.querySelector('[role=status]')
let timers = []

for (const button of buttons) {
  button.addEventListener('click', () => {
    timers.forEach(clearTimeout)
    for (const control of buttons) control.toggleAttribute('data-playing', control === button)
    status.textContent = ''
    timers = screens.map(screen => {
      const letter = screen.querySelector('.screen-letter')
      letter.style.visibility = 'hidden'
      return setTimeout(() => {
        letter.style.visibility = 'visible'
        if (screen === screens.at(-1)) {
          button.removeAttribute('data-playing')
          status.textContent = 'The Apple IIe showed A first, 70 milliseconds ahead of the MacBook Pro.'
        }
      }, screen.dataset.delay * button.value)
    })
  })
}
figure.querySelector('figcaption').hidden = false
