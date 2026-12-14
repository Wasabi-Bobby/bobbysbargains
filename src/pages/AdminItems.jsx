import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import AdminReminders from '../components/AdminReminders'
import useListings, { SEARCH_LOAD } from '../hooks/useListings'
import { changePrice, deleteListing, setItemStatus } from '../lib/listingsApi'
import { formatPrice } from '../lib/itemStatus'
import { getLocation } from '../lib/config'
import { parseMoney } from '../lib/validate'
import FieldError from '../components/FieldError'

const STATUS_FILTERS = [
    { value: 'all', label: 'All' },
    { value: 'forSale', label: 'For sale' },
    { value: 'sold', label: 'Sold' },
]

function ManageItems() {
    const location = useLocation()
    const [search, setSearch] = useState('')
    const { items, loading, error, hasMore, loadMore } = useListings({ minCount: search.trim() ? SEARCH_LOAD : 0 })
    const [statusFilter, setStatusFilter] = useState('all')
    const [busyId, setBusyId] = useState(null)
    // Only one row is "open" at a time: { id, mode: 'more' | 'price' | 'delete' }
    const [openRow, setOpenRow] = useState(null)
    const [priceInput, setPriceInput] = useState('')
    const [priceError, setPriceError] = useState('')
    // A message passed from the edit page ("Saved changes to …")
    const [notice, setNotice] = useState(() =>
        location.state?.message ? { type: 'success', text: location.state.message } : null
    )

    const visible = useMemo(() => {
        const words = search.toLowerCase().split(/\s+/).filter(Boolean)
        return items.filter((item) => {
            const sold = item.status === 'sold'
            if (statusFilter === 'sold' && !sold) return false
            if (statusFilter === 'forSale' && sold) return false
            const title = item.title.toLowerCase()
            return words.every((w) => title.includes(w))
        })
    }, [items, search, statusFilter])

    const forSaleCount = items.filter((i) => i.status !== 'sold').length

    function toggleRow(id, mode) {
        setOpenRow((prev) => (prev?.id === id && prev.mode === mode ? null : { id, mode }))
    }

    function startPrice(item) {
        setPriceError('')
        setPriceInput(String(item.price))
        setOpenRow({ id: item.id, mode: 'price' })
    }

    async function run(id, action, successText) {
        setBusyId(id)
        setNotice(null)
        try {
            await action()
            setNotice({ type: 'success', text: successText })
            setOpenRow(null)
        } catch (err) {
            setNotice({ type: 'error', text: `Couldn't update: ${err.message}` })
        } finally {
            setBusyId(null)
        }
    }

    function savePrice(e, item) {
        e.preventDefault()
        const price = parseMoney(priceInput)
        if (!(price > 0)) {
            setPriceError('Use a price like 12 or 12.50 (more than $0 and under $100,000).')
            return
        }
        setPriceError('')
        const text = price < item.price
            ? `Marked down "${item.title}" to ${formatPrice(price)}. It now shows a Price drop badge.`
            : `"${item.title}" is now ${formatPrice(price)}.`
        run(item.id, () => changePrice(item, price), text)
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">Items</h1>
                <Link to="/admin/new" className="btn btn--primary">Add listing</Link>
            </header>

            <AdminReminders />

            <div className="manage-toolbar">
                <div className="admin-form__field manage-toolbar__search">
                    <label htmlFor="item-search" className="visually-hidden">Search items</label>
                    <input
                        id="item-search"
                        maxLength={80}
                        type="search"
                        className="control"
                        placeholder="Search by title"
                        enterKeyHint="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="manage-toolbar__filters" role="group" aria-label="Show">
                    {STATUS_FILTERS.map((f) => (
                        <button
                            key={f.value}
                            type="button"
                            className="chip"
                            aria-pressed={statusFilter === f.value}
                            onClick={() => setStatusFilter(f.value)}
                        >
                            {f.label}{f.value === 'forSale' && !loading ? ` (${forSaleCount}${hasMore ? '+' : ''})` : ''}
                        </button>
                    ))}
                </div>
            </div>

            <div className="admin-form__status" role="status" aria-live="polite">
                {notice && (
                    <p className={`admin-form__message admin-form__message--${notice.type}`}>{notice.text}</p>
                )}
            </div>

            {error && <p className="admin-form__message admin-form__message--error">Couldn't load items: {error.message}</p>}

            {loading ? (
                <p className="admin-form__hint">Loading items…</p>
            ) : visible.length === 0 ? (
                <p className="admin-form__hint">No items match.</p>
            ) : (
                <ul className="manage-list">
                    {visible.map((item) => {
                        const sold = item.status === 'sold'
                        const busy = busyId === item.id
                        const mode = openRow?.id === item.id ? openRow.mode : null
                        const extrasId = `extras-${item.id}`
                        return (
                            <li key={item.id} className={`manage-item${sold ? ' manage-item--sold' : ''}`}>
                                <div className="manage-item__thumb">
                                    {item.image ? <img src={item.image} alt="" loading="lazy" /> : <span aria-hidden="true">No photo</span>}
                                </div>

                                <div className="manage-item__info">
                                    <Link to={`/item/${item.id}`} className="manage-item__title">{item.title}</Link>
                                    <p className="manage-item__meta">
                                        {formatPrice(item.price)}
                                        {item.wasPrice != null && !sold && (
                                            <> <s><span className="visually-hidden">was </span>{formatPrice(item.wasPrice)}</s></>
                                        )}
                                        {' · '}{item.category}
                                        {getLocation(item.location) ? ` · ${getLocation(item.location).short}` : ''}{' · '}
                                        <span className={`status-pill status-pill--${sold ? 'sold' : 'available'}`}>
                                            {sold ? 'Sold' : 'For sale'}
                                        </span>
                                    </p>
                                </div>

                                <div className="manage-item__actions">
                                    <Link to={`/admin/items/${item.id}/edit`} className="btn btn--outline" aria-label={`Edit ${item.title}`}>
                                        Edit
                                    </Link>
                                    <button
                                        type="button"
                                        className="btn btn--outline"
                                        disabled={busy}
                                        aria-label={sold ? `Mark ${item.title} for sale again` : `Mark ${item.title} sold`}
                                        onClick={() => run(
                                            item.id,
                                            () => setItemStatus(item.id, sold ? 'available' : 'sold'),
                                            sold ? `"${item.title}" is for sale again.` : `Marked "${item.title}" sold.`
                                        )}
                                    >
                                        {sold ? 'Mark for sale' : 'Mark sold'}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn--outline"
                                        aria-expanded={mode === 'more' || mode === 'price' || mode === 'delete'}
                                        aria-controls={extrasId}
                                        aria-label={`More actions for ${item.title}`}
                                        onClick={() => toggleRow(item.id, 'more')}
                                    >
                                        More
                                    </button>
                                </div>

                                {mode && (
                                    <div id={extrasId} className="manage-item__extras">
                                        {mode === 'more' && (
                                            <>
                                                {!sold && (
                                                    <button type="button" className="btn btn--outline" onClick={() => startPrice(item)}>
                                                        Change price
                                                    </button>
                                                )}
                                                <Link to={`/admin/new?from=${item.id}`} className="btn btn--outline">
                                                    Duplicate
                                                </Link>
                                                <button type="button" className="btn btn--text-danger"
                                                    onClick={() => setOpenRow({ id: item.id, mode: 'delete' })}>
                                                    Delete
                                                </button>
                                            </>
                                        )}

                                        {mode === 'price' && (
                                            <form className="manage-item__price-form" onSubmit={(e) => savePrice(e, item)} noValidate>
                                                <label htmlFor={`price-${item.id}`} className="admin-form__label admin-form__label--sub">
                                                    New price ($)
                                                </label>
                                                <input
                                                    id={`price-${item.id}`}
                                                    className="control"
                                                    type="number"
                                                    inputMode="decimal"
                                                    min="0"
                                                    step="0.01"
                                                    max="99999.99"
                                                    required
                                                    autoFocus
                                                    aria-invalid={priceError ? 'true' : undefined}
                                                    aria-describedby={priceError ? `price-${item.id}-error` : undefined}
                                                    value={priceInput}
                                                    onChange={(e) => { setPriceInput(e.target.value); setPriceError('') }}
                                                />
                                                <button type="submit" className="btn btn--primary" disabled={busy}>
                                                    {busy ? 'Saving…' : 'Save'}
                                                </button>
                                                <button type="button" className="btn btn--outline" onClick={() => setOpenRow(null)}>
                                                    Cancel
                                                </button>
                                                <FieldError id={`price-${item.id}-error`} message={priceError} />
                                                <p className="admin-form__hint manage-item__price-hint">
                                                    Lower than {formatPrice(item.price)} adds a "Price drop" badge automatically.
                                                </p>
                                            </form>
                                        )}

                                        {mode === 'delete' && (
                                            <>
                                                <span className="manage-item__confirm">Delete for good? Photos are removed too.</span>
                                                <button
                                                    type="button"
                                                    className="btn btn--danger"
                                                    disabled={busy}
                                                    onClick={() => run(item.id, () => deleteListing(item), `Deleted "${item.title}".`)}
                                                >
                                                    {busy ? 'Deleting…' : 'Delete'}
                                                </button>
                                                <button type="button" className="btn btn--outline" onClick={() => setOpenRow(null)}>
                                                    Cancel
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </li>
                        )
                    })}
                </ul>
            )}

            {hasMore && (
                <div className="listings__more">
                    <button type="button" className="btn btn--outline" onClick={loadMore}>Load more</button>
                </div>
            )}
        </main>
    )
}

function AdminItems() {
    return (
        <AdminGate>
            <ManageItems />
        </AdminGate>
    )
}

export default AdminItems
