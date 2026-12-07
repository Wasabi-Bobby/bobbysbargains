import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import ListingForm from '../components/ListingForm'
import useItem from '../hooks/useItem'
import { createDraft, createListing } from '../lib/listingsApi'
import { formatPrice } from '../lib/itemStatus'

const ACTIONS = [
    { value: 'publish', label: 'Save & add another' },
    { value: 'draft', label: 'Save as draft' },
]

function NewListing() {
    const [params] = useSearchParams()
    const fromId = params.get('from') // "Duplicate" from the Items page
    const { item: source, loading } = useItem(fromId)
    const [recent, setRecent] = useState([])

    async function handleSave(fields, photos, onProgress, action) {
        const title = fields.title.trim()
        if (action === 'draft') {
            await createDraft(fields, photos, onProgress)
            return `Saved "${title || 'Untitled'}" as a draft. Finish it any time under Drafts.`
        }
        const id = await createListing(fields, photos, onProgress)
        setRecent((prev) => [{ id, title, price: Number(fields.price), category: fields.category }, ...prev])
        return `Listed "${title}". Category and condition are kept for the next one.`
    }

    // A duplicate starts with the original's details but no photos (each item needs its own)
    const startingItem = source ? { ...source, images: [], image: '' } : null

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">{source ? 'Duplicate listing' : 'Add a listing'}</h1>
                <Link to="/admin/batch" className="admin__done">Lots of items? Upload photos first</Link>
            </header>

            <div className="admin__body">
                {fromId && loading ? (
                    <p className="admin-form__hint">Loading the item to copy…</p>
                ) : (
                    <ListingForm
                        key={fromId ?? 'new'}
                        initialItem={startingItem}
                        actions={ACTIONS}
                        resetAfterSave
                        draftKey={fromId ? null : 'bb:new-listing-draft'}
                        onSubmit={handleSave}
                    />
                )}

                <aside className="admin-recent" aria-labelledby="recent-heading">
                    <h2 id="recent-heading" className="admin-recent__title">
                        Listed this session ({recent.length})
                    </h2>
                    {recent.length === 0 ? (
                        <p className="admin-form__hint">New listings show up here as you save them.</p>
                    ) : (
                        <ol className="admin-recent__list">
                            {recent.map((r) => (
                                <li key={r.id} className="admin-recent__item">
                                    <Link to={`/item/${r.id}`} className="admin-recent__name">{r.title}</Link>
                                    <span className="admin-recent__meta">
                                        {r.category} · {formatPrice(r.price)} · <Link to={`/admin/items/${r.id}/edit`}>Edit</Link>
                                    </span>
                                </li>
                            ))}
                        </ol>
                    )}
                </aside>
            </div>
        </main>
    )
}

function AdminNewListing() {
    return (
        <AdminGate>
            <NewListing />
        </AdminGate>
    )
}

export default AdminNewListing
