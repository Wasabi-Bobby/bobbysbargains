import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import useDrafts from '../hooks/useDrafts'
import { deleteDraft } from '../lib/listingsApi'
import { formatPrice } from '../lib/itemStatus'

function DraftList() {
    const { drafts, loading, error } = useDrafts()
    const location = useLocation()
    const [confirmId, setConfirmId] = useState(null)
    const [busyId, setBusyId] = useState(null)
    const [notice, setNotice] = useState(() =>
        location.state?.message ? { type: 'success', text: location.state.message } : null
    )

    async function remove(draft) {
        setBusyId(draft.id)
        setNotice(null)
        try {
            await deleteDraft(draft)
            setNotice({ type: 'success', text: 'Draft deleted.' })
        } catch (err) {
            setNotice({ type: 'error', text: `Couldn't delete: ${err.message}` })
        } finally {
            setBusyId(null)
            setConfirmId(null)
        }
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">Drafts</h1>
                <Link to="/admin/batch" className="btn btn--primary">Upload photos</Link>
            </header>
            <p className="admin-form__hint admin__intro">
                Drafts aren't on the site yet. Tap one to add a title and price, then Publish.
            </p>

            <div className="admin-form__status" role="status" aria-live="polite">
                {notice && <p className={`admin-form__message admin-form__message--${notice.type}`}>{notice.text}</p>}
            </div>

            {error && <p className="admin-form__message admin-form__message--error">Couldn't load drafts: {error.message}</p>}

            {loading ? (
                <p className="admin-form__hint">Loading drafts…</p>
            ) : drafts.length === 0 ? (
                <p className="admin-form__hint">No drafts. Use "Upload photos" to photograph a pile of items and fill in the details later.</p>
            ) : (
                <ul className="manage-list">
                    {drafts.map((d) => (
                        <li key={d.id} className="manage-item">
                            <Link to={`/admin/drafts/${d.id}`} className="manage-item__thumb manage-item__thumb--link" aria-hidden="true" tabIndex={-1}>
                                {d.image ? <img src={d.image} alt="" loading="lazy" /> : <span>No photo</span>}
                            </Link>
                            <div className="manage-item__info">
                                <Link to={`/admin/drafts/${d.id}`} className="manage-item__title">
                                    {d.title || 'Untitled draft'}
                                </Link>
                                <p className="manage-item__meta">
                                    {d.price != null ? formatPrice(d.price) : 'No price yet'}
                                    {d.category ? ` · ${d.category}` : ''}
                                    {` · ${(d.images ?? []).length} photo${(d.images ?? []).length === 1 ? '' : 's'}`}
                                </p>
                            </div>
                            <div className="manage-item__actions">
                                {confirmId === d.id ? (
                                    <>
                                        <span className="manage-item__confirm">Delete this draft?</span>
                                        <button type="button" className="btn btn--danger" disabled={busyId === d.id} onClick={() => remove(d)}>
                                            {busyId === d.id ? 'Deleting…' : 'Delete'}
                                        </button>
                                        <button type="button" className="btn btn--outline" onClick={() => setConfirmId(null)}>Cancel</button>
                                    </>
                                ) : (
                                    <>
                                        <Link to={`/admin/drafts/${d.id}`} className="btn btn--primary" aria-label={`Finish ${d.title || 'untitled draft'}`}>
                                            Finish
                                        </Link>
                                        <button
                                            type="button"
                                            className="btn btn--text-danger"
                                            aria-label={`Delete ${d.title || 'untitled draft'}`}
                                            onClick={() => setConfirmId(d.id)}
                                        >
                                            Delete
                                        </button>
                                    </>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </main>
    )
}

function AdminDrafts() {
    return (
        <AdminGate>
            <DraftList />
        </AdminGate>
    )
}

export default AdminDrafts
