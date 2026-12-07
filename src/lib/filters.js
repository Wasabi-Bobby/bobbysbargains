import { toMillis, isNew } from './itemStatus'

export const CATEGORIES = [
    'All', 'Kitchen', 'Tools', 'Clothing', 'Electronics',
    'Home', 'Books', 'Outdoors', 'Toys',
]

export const CONDITIONS = ['Like new', 'Good', 'Fair']

export const QUICK_PRICES = [5, 10, 25, 50, 100]

export const DEFAULT_FILTERS =
{
    search: '',
    category: 'All',
    priceMin: '',
    priceMax: '',
    conditions: [],
    isNew: false,
    hideSold: true,
}

export const SORT_OPTIONS =
    [
        {
            value: 'newest',
            label: 'Newest first',
            compare: (a, b) => toMillis(b.createdAt) - toMillis(a.createdAt),
            description: 'The most recent listings'
        },

        {
            value: 'price-asc',
            label: 'Price: low to high',
            compare: (a, b) => a.price - b.price,
            description: 'The cheapest items first',
        },

        {
            value: 'price-desc',
            label: 'Price: high to low',
            compare: (a, b) => b.price - a.price,
            description: 'The most expensive items first',
        },
    ]

export function applyFilters(items, filters) {
    const min = filters.priceMin === '' ? 0 : Number(filters.priceMin)
    const max = filters.priceMax === '' ? Infinity : Number(filters.priceMax)

    const words = filters.search.toLowerCase().split(/\s+/).filter(Boolean)

    return items.filter((item) =>
        matchesSearch(item, words) &&
        (filters.category === 'All' || item.category === filters.category) &&
        item.price >= min &&
        item.price <= max &&
        (filters.conditions.length === 0 || filters.conditions.includes(item.condition)) &&
        (!filters.isNew || isNew(item)) &&
        !(filters.hideSold && item.status === 'sold'))
}

/** Every typed word must appear somewhere (partial words count: "skil" finds "skillet") */
export function matchesSearch(item, words) {
    if (words.length === 0) return true
    const haystack = [item.title, item.category, item.condition, item.description, ...(item.keywords ?? [])]
        .join(' ')
        .toLowerCase()
    return words.every((w) => haystack.includes(w))
}

function priceLabel({ priceMin, priceMax }) {
    if (priceMin !== '' && priceMax !== '') {
        return `$${priceMin}-$${priceMax}`
    }

    if (priceMax !== '') {
        return `$${priceMax} & under`
    }

    return `$${priceMin} & up`

}

/** Each active filter becomes a chip with the change that removes it */
export function buildChips(filters) {
    const chips = []

    if (filters.search.trim()) {
        chips.push({ key: 'search', label: `"${filters.search.trim()}"`, reset: { search: '' } })
    }

    if (filters.category !== 'All') {
        chips.push({ key: 'category', label: filters.category, reset: { category: 'All' } })
    }

    if (filters.priceMin !== '' || filters.priceMax !== '') {
        chips.push({ key: 'price', label: priceLabel(filters), reset: { priceMin: '', priceMax: '' } })
    }

    filters.conditions.forEach((c) => {
        chips.push({
            key: `cond-${c}`,
            label: c,
            reset: { conditions: filters.conditions.filter((x) => x !== c) },
        })
    })

    if (filters.isNew) {
        chips.push({ key: 'isNew', label: 'New this week', reset: { isNew: false } })
    }

    // Only show a chip when it differs from the default (sold items are hidden by default)
    if (filters.hideSold !== DEFAULT_FILTERS.hideSold) {
        chips.push({
            key: 'hideSold',
            label: filters.hideSold ? 'Hiding sold' : 'Including sold',
            reset: { hideSold: DEFAULT_FILTERS.hideSold },
        })
    }

    return chips
}
