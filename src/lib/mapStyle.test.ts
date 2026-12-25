import { describe, expect, it } from 'vitest'
import { showDetailTiles, touchesBorderZone } from './mapStyle'

const box = (s: number, w: number, n: number, e: number) => ({
  getSouth: () => s,
  getWest: () => w,
  getNorth: () => n,
  getEast: () => e,
})

describe('border-safe street tiles', () => {
  it('never shows Esri street tiles over Jammu and Kashmir, even zoomed in', () => {
    // Chenab Bridge area
    expect(showDetailTiles(11, box(33.0, 74.6, 33.3, 75.1))).toBe(false)
    expect(touchesBorderZone(box(33.0, 74.6, 33.3, 75.1))).toBe(true)
  })

  it('never shows them over Arunachal Pradesh', () => {
    expect(showDetailTiles(10, box(27.0, 93.4, 27.2, 93.8))).toBe(false)
  })

  it('shows them for city views elsewhere from zoom 9', () => {
    expect(showDetailTiles(11, box(18.9, 72.7, 19.3, 73.1))).toBe(true) // Mumbai
    expect(showDetailTiles(9, box(12.5, 77.3, 13.3, 78.0))).toBe(true) // Bengaluru
  })

  it('uses the Natural Earth basemap for the India-wide view', () => {
    expect(showDetailTiles(5, box(7.6, 68.6, 35.2, 97.0))).toBe(false)
  })
})
