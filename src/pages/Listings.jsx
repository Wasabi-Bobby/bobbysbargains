import { useCallback, useMemo, useRef, useState } from 'react'
import FilterSidebar from '../components/FilterSidebar'
import ActiveFilters from '../components/ActiveFilters'
import ItemGrid from '../components/ItemGrid'
import { DEFAULT_FILTERS, SORT_OPTIONS, applyFilters, buildChips } from '../lib/filters'
import { getDisplayStatus } from '../lib/itemStatus'
import useNow from '../lib/useNow'
import useListings, { SEARCH_LOAD } from '../hooks/useListings'
import useAuth from '../hooks/useAuth'
import './Listings.css'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

function Listings() {
    const [filters, setFilters] = useState(DEFAULT_FILTERS)
    const [sort, setSort] = useState('newest')
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [cartIds, setCartIds] = useState([])
    const toggleRef = useRef(null)
    const now = useNow()

    const { user } = useAuth()
    const uid = user?.uid ?? null
    const searching = filters.search.trim() !== ''
    const { items, loading, error, hasMore, loadMore } = useListings({ minCount: searching ? SEARCH_LOAD : 0 })  // sample data until Firebase is configured

    // 1. Work out each item's on-screen status
    const withStatus = useMemo(
        () => items.map((item) => ({ ...item, displayStatus: getDisplayStatus(item, uid, now) })),
        [items, uid, now]
    )

    // 2. Item counts per category for the sidebar
    const counts = useMemo(() => {
        const c = { All: withStatus.length }
        for (const item of withStatus) c[item.category] = (c[item.category] ?? 0) + 1
        return c
    }, [withStatus])

    // 3. Filter, then sort
    const visible = useMemo(() => {
        const { compare } = SORT_OPTIONS.find((o) => o.value === sort)
        return applyFilters(withStatus, filters).sort(compare)
    }, [withStatus, filters, sort])

    const availableCount = visible.filter((i) => i.displayStatus === 'available').length
    const activeCount = buildChips(filters).length

    const updateFilters = useCallback(
        (patch) => setFilters((prev) => ({ ...prev, ...patch })),
        []
    )
    const clearFilters = useCallback(() => setFilters(DEFAULT_FILTERS), [])

    const openFilters = () => setFiltersOpen(true)
    const closeFilters = useCallback(() => {
        setFiltersOpen(false)
        toggleRef.current?.focus()
    }, [])

    const addToCart = useCallback(
        (id) => setCartIds((prev) => (prev.includes(id) ? prev : [...prev, id])),
        []
    )
    const notifyMe = useCallback((id) => {
        console.log('TODO: add a watcher for', id)
    }, [])
    const seeSimilar = useCallback((category) => {
        setFilters({ ...DEFAULT_FILTERS, category })
        window.scrollTo(0, 0)
    }, [])

    const heading = searching
        ? `Results for "${filters.search.trim()}"`
        : filters.category === 'All' ? 'All listings' : filters.category

    return (
        <main id="main-content" className="listings">
            <form
                role="search"
                className="listings__search"
                onSubmit={(e) => {
                    e.preventDefault()
                    e.currentTarget.querySelector('input')?.blur() // hides the phone keyboard
                }}
            >
                <label htmlFor="listing-search" className="visually-hidden">Search listings</label>
                <input
                    id="listing-search"
                    maxLength={80}
                    type="search"
                    className="control listings__search-input"
                    placeholder="Search: lamp, skillet, jeans…"
                    enterKeyHint="search"
                    autoComplete="off"
                    value={filters.search}
                    onChange={(e) => updateFilters({ search: e.target.value })}
                />
            </form>

            <header className="listings__header">
                <div>
                    <h1 className="listings__title">{heading}</h1>
                    <p className="listings__count" aria-live="polite">
                        {plural(visible.length, 'item')}, {availableCount} available now
                    </p>
                </div>

                <div className="listings__controls">
                    <button
                        ref={toggleRef}
                        type="button"
                        className="btn btn--outline listings__filter-toggle"
                        aria-expanded={filtersOpen}
                        aria-controls="filters"
                        onClick={openFilters}
                    >
                        Filters{activeCount > 0 && ` (${activeCount})`}
                    </button>

                    <label htmlFor="sort" className="listings__sort-label">Sort by</label>
                    <select
                        id="sort"
                        className="control"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        {SORT_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                </div>
            </header>

            <div className="listings__body">
                <FilterSidebar
                    filters={filters}
                    counts={counts}
                    resultCount={visible.length}
                    onChange={updateFilters}
                    open={filtersOpen}
                    onClose={closeFilters}
                />

                <section className="listings__results" aria-label="Results">
                    <ActiveFilters filters={filters} onChange={updateFilters} onClearAll={clearFilters} />

                    {error && (
                        <p className="listings__error" role="alert">
                            Couldn't load listings. Check your connection and refresh the page.
                        </p>
                    )}

                    {loading ? (
                        <p className="listings__loading">Loading listings…</p>
                    ) : (
                        <ItemGrid
                            items={visible}
                            cartIds={cartIds}
                            onAddToCart={addToCart}
                            onNotify={notifyMe}
                            onSeeSimilar={seeSimilar}
                        />
                    )}

                    {hasMore && (
                        <div className="listings__more">
                            <button type="button" className="btn btn--outline" onClick={loadMore}>Load more</button>
                        </div>
                    )}
                </section>
            </div>
        </main>
    )
}

export default Listings
