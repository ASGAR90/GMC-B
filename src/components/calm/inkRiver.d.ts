/** Types for inkRiver.js (plain JavaScript, ported from the user's artifact). */
export function startInkRiver(
  parts: {
    /** the section whose scrolling paints it */
    track: HTMLElement
    /** the box the canvas fills */
    sec: HTMLElement
    cv: HTMLCanvasElement
  } & (
    | { /** the headline, for its typeface */ h: HTMLElement; course?: undefined; progress?: undefined }
    | {
        h?: undefined
        /** a further stretch: its points in px, for a canvas of this size */
        course: (width: number, height: number) => [number, number][]
        /** how much of it is painted, 0 to 1 */
        progress: () => number
        /** the brush's width, before its swells (42) */
        width?: number
        /** the most canvas pixels per CSS pixel (2); lower it where the river is only a background */
        maxDpr?: number
        /** called with the river's points, evenly spaced, whenever it is laid out */
        onBuild?: (points: [number, number][]) => void
        /** called after each painting, with how much is painted and where the brush is */
        onPaint?: (painted: number, brush: [number, number]) => void
      }
  ),
): () => void
