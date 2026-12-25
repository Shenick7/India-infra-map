import { describe, expect, it } from 'vitest'
import { travelSavings } from './calculator'

describe('travelSavings', () => {
  it('8h to 5h, 4 one-way trips a month saves 12h a month, 144h a year', () => {
    const result = travelSavings({ beforeHours: 8, afterHours: 5, tripsPerMonth: 4 })
    expect(result.hoursSavedPerTrip).toBe(3)
    expect(result.hoursSavedPerMonth).toBe(12)
    expect(result.hoursSavedPerYear).toBe(144)
    expect(result.fuel).toBeNull()
  })

  it('never reports negative savings', () => {
    const result = travelSavings({ beforeHours: 5, afterHours: 8, tripsPerMonth: 4 })
    expect(result.hoursSavedPerTrip).toBe(0)
    expect(result.hoursSavedPerYear).toBe(0)
  })

  it('zero or invalid trips give zero monthly savings', () => {
    expect(travelSavings({ beforeHours: 8, afterHours: 5, tripsPerMonth: 0 }).hoursSavedPerMonth).toBe(0)
    expect(travelSavings({ beforeHours: 8, afterHours: 5, tripsPerMonth: Number.NaN }).hoursSavedPerMonth).toBe(0)
  })

  it('fuel saving uses only user-entered km, mileage and price', () => {
    const result = travelSavings({
      beforeHours: 8,
      afterHours: 5,
      tripsPerMonth: 4,
      kmSavedPerTrip: 60,
      kmPerLitre: 15,
      fuelPricePerLitre: 100,
    })
    expect(result.fuel?.litresSavedPerTrip).toBe(4)
    expect(result.fuel?.rupeesSavedPerTrip).toBe(400)
    expect(result.fuel?.rupeesSavedPerMonth).toBe(1600)
    expect(result.fuel?.rupeesSavedPerYear).toBe(19200)
  })

  it('fuel stays null until all three user inputs are present', () => {
    const base = { beforeHours: 8, afterHours: 5, tripsPerMonth: 4 }
    expect(travelSavings({ ...base, kmSavedPerTrip: 60 }).fuel).toBeNull()
    expect(travelSavings({ ...base, kmSavedPerTrip: 60, kmPerLitre: 15 }).fuel).toBeNull()
    expect(
      travelSavings({ ...base, kmSavedPerTrip: 60, kmPerLitre: 0, fuelPricePerLitre: 100 }).fuel,
    ).toBeNull()
  })
})
