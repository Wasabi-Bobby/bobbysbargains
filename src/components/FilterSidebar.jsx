import { useEffect, useRef } from 'react'
import { CATEGORIES, CONDITIONS, QUICK_PRICES } from '../lib/filters'
import { LOCATIONS } from '../lib/config'

// Price boxes accept digits and one decimal point only
const cleanPrice = (value) => value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 8)
import { XIcon } from './icons'

function FilterSidebar({ filters, counts, resultCount, onChange, open, onClose }) {
    const closeRef = useRef(null)

    // Move focus into the sheet when it opens
    useEffect(() => {
        if (open) closeRef.current?.focus()
    }, [open])

    // Esc closes it; lock page scroll behind it
    useEffect(() => {
        if (!open) return
        const onKey = (e) => {
            if (e.key === 'Escape') onClose()
        }
        const prevOverflow = document.body.style.overflow
        document.addEventListener('keydown', onKey)
        document.body.style.overflow = 'hidden'
        return () => {
            document.removeEventListener('keydown', onKey)
            document.body.style.overflow = prevOverflow
        }
    }, [open, onClose])

    function toggleCondition(cond) {
        const next = filters.conditions.includes(cond)
            ? filters.conditions.filter((c) => c !== cond)
            : [...filters.conditions, cond]
        onChange({ conditions: next })
    }

    return (
        <aside
            id="filters"
            className={`filters${open ? ' filters--open' : ''}`}
            aria-label="Filters"
        >
            {/* Phone-only header */}
            <div className="filters__top">
                <h2 className="filters__title">Filters</h2>
                <button
                    ref={closeRef}
                    type="button"
                    className="filters__close"
                    aria-label="Close filters"
                    onClick={onClose}
                >
                    <XIcon />
                </button>
            </div>

            <section>
                <h2 className="filters__heading">Category</h2>
                <ul className="filters__list">
                    {CATEGORIES.map((cat) => (
                        <li key={cat}>
                            <button
                                type="button"
                                className="filters__cat"
                                aria-pressed={filters.category === cat}
                                onClick={() => onChange({ category: cat })}
                            >
                                <span>{cat}</span>
                                <span className="filters__count">{counts[cat] ?? 0}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <section>
                <h2 className="filters__heading">Location</h2>
                <ul className="filters__list">
                    {[{ id: 'all', label: 'Anywhere' }, ...LOCATIONS].map((loc) => (
                        <li key={loc.id}>
                            <button
                                type="button"
                                className="filters__cat"
                                aria-pressed={filters.location === loc.id}
                                onClick={() => onChange({ location: loc.id })}
                            >
                                <span>{loc.label}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <section>
                <h2 className="filters__heading">Price</h2>
                <div className="filters__price">
                    <label htmlFor="price-min" className="visually-hidden">Minimum price</label>
                    <input
                        id="price-min"
                        className="control"
                        type="text"
                        inputMode="decimal"
                        maxLength={8}
                        placeholder="$ Min"
                        value={filters.priceMin}
                        onChange={(e) => onChange({ priceMin: cleanPrice(e.target.value) })}
                    />
                    <span aria-hidden="true">–</span>
                    <label htmlFor="price-max" className="visually-hidden">Maximum price</label>
                    <input
                        id="price-max"
                        className="control"
                        type="text"
                        inputMode="decimal"
                        maxLength={8}
                        placeholder="$ Max"
                        value={filters.priceMax}
                        onChange={(e) => onChange({ priceMax: cleanPrice(e.target.value) })}
                    />
                </div>
                <div className="filters__quick">
                    {QUICK_PRICES.map((p) => (
                        <button
                            key={p}
                            type="button"
                            className="chip"
                            aria-pressed={filters.priceMin === '' && filters.priceMax === String(p)}
                            onClick={() => onChange({ priceMin: '', priceMax: String(p) })}
                        >
                            ${p} &amp; under
                        </button>
                    ))}
                </div>
            </section>

            <fieldset className="filters__group">
                <legend className="filters__heading">Condition</legend>
                <div className="filters__checks">
                    {CONDITIONS.map((cond) => (
                        <label key={cond} className="filters__check">
                            <input
                                type="checkbox"
                                checked={filters.conditions.includes(cond)}
                                onChange={() => toggleCondition(cond)}
                            />
                            {cond}
                        </label>
                    ))}
                </div>
            </fieldset>

            <section>
                <h2 className="filters__heading">Availability</h2>
                <button
                    type="button"
                    role="switch"
                    aria-checked={filters.isNew}
                    className="switch"
                    onClick={() => onChange({ isNew: !filters.isNew })}
                >
                    <span>New this week</span>
                    <span className="switch__track" aria-hidden="true">
                        <span className="switch__thumb" />
                    </span>
                </button>
                <button
                    type="button"
                    role="switch"
                    aria-checked={filters.hideSold}
                    className="switch"
                    onClick={() => onChange({ hideSold: !filters.hideSold })}
                >
                    <span>Hide sold items</span>
                    <span className="switch__track" aria-hidden="true">
                        <span className="switch__thumb" />
                    </span>
                </button>
            </section>

            {/* Phone-only footer */}
            <div className="filters__apply">
                <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
                    Show {resultCount} {resultCount === 1 ? 'item' : 'items'}
                </button>
            </div>
        </aside>
    )
}

export default FilterSidebar
