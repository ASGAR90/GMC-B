/** Wait for fonts and any hero media marked data-intro-wait, capped so a slow file never blocks. */
export function pageReady(timeout = 8000) {
  const media = Array.from(
    document.querySelectorAll<HTMLImageElement | HTMLVideoElement>('[data-intro-wait]'),
  ).map(
    (el) =>
      new Promise<void>((resolve) => {
        if (el instanceof HTMLImageElement ? el.complete : el.readyState >= 3) return resolve()
        el.addEventListener(el instanceof HTMLImageElement ? 'load' : 'canplaythrough', () => resolve(), {
          once: true,
        })
        el.addEventListener('error', () => resolve(), { once: true })
      }),
  )
  return Promise.race([
    Promise.all([document.fonts.ready, ...media]).then(() => undefined),
    new Promise<void>((r) => setTimeout(r, timeout)),
  ])
}
