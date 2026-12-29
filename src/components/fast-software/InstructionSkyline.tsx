// One square per instruction. Each run of #s becomes a single SVG rectangle.
const skyline = [
  '............................................................',
  '............................................................',
  '............................................................',
  '............................................................',
  '.............#.......................##.......#.............',
  '.............#..............#........##.......#.............',
  '.............#.............###...............###............',
  '.............#.............###..............#.#.#...........',
  '.............#.............#.#.............#..#..#..........',
  '.............#......#......###...........##...#...##........',
  '.............#.....##......###.........##.....#.....##......',
  '.............#.....###.....#.#.......##.......#.......##....',
  '........##..###....#.#.....###.#..............#.............',
  '.....##..#..#.##..####..#.##.####...#####################...',
  '.....############.######.###########..........#.............',
  '............................................................',
  '........###.........##......##.........#..##.....###........',
  '............................................................',
  '............................................................',
  '............................................................',
]

const width = skyline[0].length
const height = skyline.length
const instructions = skyline.join('').replaceAll('.', '').length
const path = skyline.flatMap((row, y) =>
  Array.from(row.matchAll(/#+/g), run => {
    const length = run[0].length
    return `M${run.index} ${y}h${length}v1h-${length}Z`
  })
).join('')

export function InstructionSkyline() {
  return <figure className="instructions">
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Each square represents one instruction. The ARM assembly count forms the San Francisco skyline. C++ fills the whole grid.">
      <defs>
        <pattern id="unused" width="1" height="1" patternUnits="userSpaceOnUse">
          <rect x=".285" y=".285" width=".43" height=".43" fill="currentColor" />
        </pattern>
        <pattern id="used" width="1" height="1" patternUnits="userSpaceOnUse">
          <rect x=".135" y=".135" width=".73" height=".73" fill="currentColor" />
        </pattern>
      </defs>
      <rect width={width} height={height} fill="url(#unused)" opacity=".16" />
      <path d={path} fill="url(#used)" />
      <rect className="full-grid" width={width} height={height} fill="url(#used)" />
    </svg>
    <figcaption>
      <span>Instructions per string</span>{' '}
      <span role="radiogroup" aria-label="Highlight an implementation">
        <label>
          <input type="radio" name="implementation" value="cpp" />
          C++&ensp;{(width * height).toLocaleString('en-US')}
        </label>{' '}
        <label>
          <input type="radio" name="implementation" value="arm" defaultChecked />
          ARM assembly&ensp;{instructions}
        </label>
      </span>
    </figcaption>
  </figure>
}
