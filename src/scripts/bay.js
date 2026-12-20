const bay = document.getElementById('bay')
const sun = bay.querySelector('#disc')
const windows = bay.querySelector('#windows')
const boat = bay.querySelector('#sail')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let visible = false
let clock, passage

function draw() {
  // NOAA's fractional-year solar equations. Using the actual UTC instant at
  // SF's longitude accounts for daylight saving without a fixed Pacific offset.
  const now = new Date()
  const year = now.getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const { PI, cos, sin, tan, acos, round } = Math
  const g = 2 * PI * (now - start - 43200000) / (Date.UTC(year + 1, 0, 1) - start)
  const correction = 229.18 * (.000075 + .001868*cos(g) - .032077*sin(g)
    - .014615*cos(2*g) - .040849*sin(2*g))
  const declination = .006918 - .399912*cos(g) + .070257*sin(g)
    - .006758*cos(2*g) + .000907*sin(2*g) - .002697*cos(3*g) + .00148*sin(3*g)
  const latitude = 37.79 * PI / 180
  const halfDay = 720 / PI * acos(cos(90.833 * PI / 180) / cos(latitude) / cos(declination)
    - tan(latitude)*tan(declination))
  const minutes = (now.getUTCHours()*60 + now.getUTCMinutes() + 1440 - 4*122.4 + correction) % 1440
  const progress = .5 + (minutes - 720) / (2 * halfDay)
  const day = progress >= 0 && progress < 1
  windows.style.display = day ? 'none' : 'inline'
  sun.style.display = day ? 'inline' : 'none'
  if (!day) return
  const arc = sin(progress * PI)
  const x = round(6 + 112*progress + 11*arc)
  const y = round(24 - 21*arc**.50)
  sun.setAttribute('transform', 'translate(' + x + ' ' + y + ')')
}

function idle() {
  const right = Math.random() > .5
  let step = 0
  function cross() {
    if (step > 50) {
      boat.style.display = 'none'
      return idle()
    }
    const x = right ? 75 + step : 125 - step
    boat.setAttribute('transform', 'translate(' + x + ' 26) scale(' + (right ? 1 : -1) + ' 1)')
    boat.style.display = ''
    step++
    passage = setTimeout(cross, 420)
  }
  passage = setTimeout(cross, 45000 + Math.random()*105000)
}

function sync() {
  clearInterval(clock)
  clearTimeout(passage)
  boat.style.display = 'none'
  if (!visible || document.hidden) return
  draw()
  clock = setInterval(draw, 60000)
  if (!reduce.matches) idle()
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  sync()
}).observe(bay)
document.addEventListener('visibilitychange', sync)
reduce.addEventListener('change', sync)
