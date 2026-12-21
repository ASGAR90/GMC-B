/**
 * The eight sectors' own patterns (user, 21 Dec 2026, from their sector board), redrawn as line tiles of 60 x 60 with
 * hair-thin lines (about 1px on the card), in the order of `invest.sectors.items`. Each is a CSS mask, so the card
 * decides its colour and strength (CalmSectors.module.css, .words::before).
 */
const LINES = [
  // Spiritual & Mindfulness: a plaid of paired lines
  'M10 0V60M30 0V60M0 10H60M0 30H60',
  // Health & Wellness: the same pairs, on the diagonal
  'M30-20L-20 30M70-20L-20 70M90-20L-20 90M130-20L-20 130M-10-20L90 80M-30-20L70 80M30-20L130 80M-70-20L30 80',
  // Education & Knowledge: a knot of four crossed bars, a short bar at two of its corners
  'M23.5 8.5L51.5 36.5M8.5 23.5L36.5 51.5M36.5 8.5L8.5 36.5M51.5 23.5L23.5 51.5M20-5L-5 20M65 40L40 65',
  // Agri-Tech & Forestry: scales, like terraced fields
  'M0 30A30 30 0 0 1 60 30M-60 30A30 30 0 0 1 0 30M60 30A30 30 0 0 1 120 30M-30 60A30 30 0 0 1 30 60M30 60A30 30 0 0 1 90 60M0 90A30 30 0 0 1 60 90',
  // Green Energy & Tech: linked bars
  'M0 15H38M22.5 15V48M22.5 45H60M52.5 0V30M7.5 30V60',
  // Finance & Digital Assets: a plain grid
  'M30 0V60M0 30H60',
  // Aviation & Logistics: coursed brick, tall rows and low ones
  'M0 10H60M0 51H60M10 10V51M40 51V60M40 0V10',
  // Tourism & Hospitality: mountains on a level line
  'M-5 70L30 0L65 70M0 30H60',
]

export const sectorPatterns = LINES.map(
  (d) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" viewBox="0 0 60 60"><path d="${d}" fill="none" stroke="#000" stroke-width="1.7"/></svg>`,
    )}")`,
)
