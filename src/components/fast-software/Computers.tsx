export function AppleIIe() {
  return <svg aria-hidden="true" viewBox="0 0 80 58" shapeRendering="crispEdges" fill="currentColor">
    <defs>
      <pattern id="apple-keys" x="13" y="44" width="4" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h3v1H0z" fill="currentColor"/></pattern>
      <pattern id="key-hatch" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h1v1H0zM1 1h1v1H1z" fill="var(--base)"/></pattern>
      <g id="key-drive">
        <path d="M0 0h24v6H0z" fill="var(--dim)"/>
        <path d="M1 1h22v4H1z" fill="var(--line)"/>
        <path d="M2 2h20v1H2zM11 1h3v3h-3z" />
        <path d="M3 4h2v1H3zM12 1h1v2h-1z" fill="var(--case)"/>
      </g>
    </defs>
    <path d="M5 55h70v1H5zM12 56h56v1H12z" fill="var(--dim)"/>
    <path d="M21 1h38v1h1v1h1v26h-1v1h-1v1H21v-1h-1v-1h-1V3h1V2h1z"/>
    <path d="M21 2h38v1h1v26h-1v1H21v-1h-1V3h1z" fill="var(--case)"/>
    <path d="M20 27h40v2h-1v1H21v-1h-1z" fill="url(#key-hatch)"/>
    <path d="M59 3h1v25h-1zM21 29h38v1H21z" fill="var(--base)"/>
    <path d="M24 4h32v1h1v1h1v17h-1v1h-1v1H24v-1h-1v-1h-1V6h1V5h1z" fill="var(--line)"/>
    <path d="M25 5h30v1h2v17h-2v1H25v-1h-2V6h2z" fill="var(--screen)"/>
    <path d="M26 6h12v.75H26zM24 7h2v1h-1v3h-1z" fill="var(--letter)" opacity=".2"/>
    <path className="screen-letter" fillRule="evenodd" d="M38 10h4v1h1v1h1v7h-2v-3h-4v3h-2v-7h1v-1h1zM38 12v2h4v-2z"/>
    <path d="M23 26h4v1h-4zM55 26h2v1h-2z"/>
    <path d="M29 26h4v1h-4zM51 26h2v1h-2zM21 31h38v1H21z" fill="var(--line)"/>
    <path d="M14 32h52v8H14z"/>
    <use href="#key-drive" x="15" y="33"/>
    <use href="#key-drive" x="41" y="33"/>
    <path d="M13 39h54v3h1v2h1v2h1v2h1v3h1v3h-2v1H10v-1H8v-3h1v-3h1v-2h1v-2h1v-2h1z"/>
    <path d="M14 40h52v2h1v2h1v2h1v2h1v3H10v-3h1v-2h1v-2h1v-2h1z" fill="var(--case)"/>
    <path d="M14 40h52v1H14zM10 51h61v2H9v-2z" fill="var(--base)"/>
    <path d="M15 42h50v2h1v2h1v2h1v2H12v-2h1v-2h1v-2h1z" fill="var(--dim)"/>
    <path d="M16 42h48v1H16zM14 44h52v1H14zM14 46h52v1H14zM13 48h14v1H13zM53 48h14v1H53z" fill="url(#apple-keys)"/>
    <path d="M28 48h24v1H28zM13 46h5v1h-5zM61 44h5v1h-5zM14 44h4v1h-4z"/>
    <path d="M57 51h8v1h-8zM13 51h3v1h-3z" fill="var(--case)"/>
  </svg>
}

export function MacBookPro() {
  return <svg aria-hidden="true" viewBox="0 0 80 58" fill="currentColor" shapeRendering="crispEdges">
    <defs>
      <pattern id="mac-keys" x="12" y="47" width="3.5" height="2" patternUnits="userSpaceOnUse"><path d="M0 0h2.6v1H0z" fill="currentColor"/></pattern>
    </defs>
    <path d="M1 55h78v1H1zM9 56h62v1H9z" fill="var(--dim)"/>
    <path d="M11 7h58v1h1v1h1v37H9V9h1V8h1z"/>
    <path d="M11 8h58v1h1v36H10V9h1z" fill="var(--screen)"/>
    <path d="M12 11h56v31H12z" fill="var(--letter)" opacity=".095"/>
    <path d="M13 11h23L12 35V12h1z" fill="var(--letter)" opacity=".038"/>
    <path d="M39.5 9h1v1h-1zM37 43h6v.55h-6z" fill="var(--letter)" opacity=".55"/>
    <path className="screen-letter" fillRule="evenodd" shapeRendering="geometricPrecision" d="M35.65 31.2 39.12 21.72h1.76l3.47 9.48h-1.69l-.85-2.48h-3.62l-.85 2.48zM38.6 27.44h2.8L40.04 23.4h-.08z"/>
    <path d="M9 45h62v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v1H4v-1H2v-2h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1z"/>
    <path d="M10 46h60v1h1v1h1v1h1v1h1v1h1v1H5v-1h1v-1h1v-1h1v-1h1v-1h1z" fill="var(--case)"/>
    <path d="M15 47h50v1H15zM13 49h54v1H13z" fill="url(#mac-keys)"/>
    <path d="M13 47h1v3h-1zM66 47h1v3h-1z" opacity=".3"/>
    <path d="M31 50h18v2H31z" fill="var(--dim)"/>
    <path d="M3 52h74v1H3z" fill="var(--base)"/>
    <path d="M34 52h12v1H34z"/>
  </svg>
}
