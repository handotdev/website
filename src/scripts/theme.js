const root = document.documentElement
const system = matchMedia('(prefers-color-scheme: dark)')
let choice
function update() {
  root.dataset.theme = choice || (system.matches ? 'dark' : 'light')
  document.getElementById('theme')?.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'))
}
function restore() {
  try {
    const saved = localStorage.getItem('theme')
    choice = saved === 'light' || saved === 'dark' ? saved : null
  } catch {}
  update()
}
restore()
document.addEventListener('DOMContentLoaded', update)
system.addEventListener('change', update)
addEventListener('storage', restore)
addEventListener('pageshow', restore)
document.addEventListener('click', event => {
  if (!event.target.closest('#theme')) return
  choice = root.dataset.theme === 'dark' ? 'light' : 'dark'
  update()
  try { localStorage.setItem('theme', choice) } catch {}
})
