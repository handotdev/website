const figure = document.currentScript.closest('figure')
const slider = figure.querySelector('input')
const days = figure.querySelectorAll('.days span')
const countries = [...figure.querySelectorAll('tr')].map(row => ({
  name: row.cells[0].textContent,
  bar: row.querySelector('.bar'),
  value: row.cells[2],
  weeks: row.dataset.weeks.split(','),
}))
let timer

function showWeek() {
  const first = slider.valueAsNumber
  const last = first + 6
  figure.querySelector('label').textContent = `Dec ${first} to Dec ${last}`
  slider.setAttribute('aria-valuetext', `December ${first} through December ${last}`)
  slider.parentElement.style.setProperty('--from', first - 1)
  days.forEach((day, i) => day.toggleAttribute('data-in', i >= first - 1 && i < last))
  for (const { weeks, bar, value } of countries) {
    value.textContent = weeks[first - 1]
    bar.style.setProperty('--count', value.textContent)
  }
  clearTimeout(timer)
  timer = setTimeout(() => {
    figure.querySelector('[role=status]').textContent =
      countries.map(({ name, value }) => name + ' ' + value.textContent).join(', ')
  }, 250)
}
slider.addEventListener('input', showWeek)
slider.hidden = false
if (slider.value !== slider.defaultValue) showWeek()
