import { useState } from 'react'
import { Link } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import ListingForm from '../components/ListingForm'
import { createListing } from '../lib/listingsApi'
import { formatPrice } from '../lib/itemStatus'

function NewListing() {
    const [recent, setRecent] = useState([])

    async function handleSave(fields, photos) {
        const id = await createListing(fields, photos)
        setRecent((prev) => [
            { id, title: fields.title.trim(), price: Number(fields.price), category: fields.category },
            ...prev,
        ])
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">Add a listing</h1>
            </header>

            <div className="admin__body">
                <ListingForm submitLabel="Save & add another" resetAfterSave onSubmit={handleSave} />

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
