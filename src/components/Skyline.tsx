import { bay, skyline } from '../generated/browser'

export function Skyline() {
  return (
    <>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        id="bay"
        width="125"
        height="30"
        viewBox="0 0 125 30"
        aria-hidden="true"
        fill="currentColor"
        shapeRendering="crispEdges"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: skyline }}
      />
      <script dangerouslySetInnerHTML={{ __html: bay }} />
    </>
  )
}
