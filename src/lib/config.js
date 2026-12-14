/**
 * Site-wide switches. Flip SHOPPING_ENABLED to true once checkout
 * (Stripe + Cloud Functions) is built and you're ready to sell online.
 */
export const SHOPPING_ENABLED = false

/**
 * Where items can be. Every listing picks one; local pickup is offered in that area.
 * `id` is what's saved on each item, so don't change an id once items use it.
 */
export const LOCATIONS = [
    { id: 'fl', label: 'Hillsborough County, FL', short: 'FL' },
    { id: 'tx', label: 'Dallas–Fort Worth, TX', short: 'TX' },
]
export const DEFAULT_LOCATION = 'fl'

export function getLocation(id) {
    return LOCATIONS.find((l) => l.id === id) ?? null
}

export const SHIPPING_AREA = 'the contiguous United States (the lower 48 states and Washington, D.C.)'
