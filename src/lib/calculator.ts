/**
 * Before-and-after travel calculator.
 * Time figures come from the project's sourced before/after comparison.
 * Fuel figures use ONLY numbers the user types in (km saved per trip,
 * vehicle mileage, fuel price) — Bharat Build does not estimate distances.
 */
export interface TravelSavingsInput {
  beforeHours: number
  afterHours: number
  tripsPerMonth: number
  /** Optional, user-entered: kilometres saved on each one-way trip. */
  kmSavedPerTrip?: number
  /** Optional, user-entered: vehicle mileage in km per litre. */
  kmPerLitre?: number
  /** Optional, user-entered: fuel price in rupees per litre. */
  fuelPricePerLitre?: number
}

export interface TravelSavings {
  hoursSavedPerTrip: number
  hoursSavedPerMonth: number
  hoursSavedPerYear: number
  /** Null unless the user entered km saved, mileage and fuel price. */
  fuel: {
    litresSavedPerTrip: number
    rupeesSavedPerTrip: number
    rupeesSavedPerMonth: number
    rupeesSavedPerYear: number
  } | null
}

function positive(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function travelSavings(input: TravelSavingsInput): TravelSavings {
  const perTrip = Math.max(0, input.beforeHours - input.afterHours)
  const trips = positive(input.tripsPerMonth) ? input.tripsPerMonth : 0
  const perMonth = perTrip * trips

  let fuel: TravelSavings['fuel'] = null
  if (positive(input.kmSavedPerTrip) && positive(input.kmPerLitre) && positive(input.fuelPricePerLitre)) {
    const litres = input.kmSavedPerTrip / input.kmPerLitre
    const rupees = litres * input.fuelPricePerLitre
    fuel = {
      litresSavedPerTrip: litres,
      rupeesSavedPerTrip: rupees,
      rupeesSavedPerMonth: rupees * trips,
      rupeesSavedPerYear: rupees * trips * 12,
    }
  }

  return {
    hoursSavedPerTrip: perTrip,
    hoursSavedPerMonth: perMonth,
    hoursSavedPerYear: perMonth * 12,
    fuel,
  }
}
