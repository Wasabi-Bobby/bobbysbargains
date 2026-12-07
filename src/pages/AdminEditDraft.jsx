import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import ListingForm from '../components/ListingForm'
import useItem from '../hooks/useItem'
import useDrafts from '../hooks/useDrafts'
import { publishDraft, updateDraft } from '../lib/listingsApi'

const ACTIONS = [
    { value: 'publish', label: 'Publish' },
    { value: 'draft', label: 'Save draft' },
]

function EditDraft() {
    const { id } = useParams()
    const { item: draft, loading, error } = useItem(id, { collectionName: 'drafts' })
    const { drafts } = useDrafts()
    const navigate = useNavigate()

    // After saving, jump straight to the next draft so a whole pile can be finished in a row
    const nextDraft = drafts.find((d) => d.id !== id)

    async function handleSave(fields, photos, onProgress, action) {
        const title = fields.title.trim() || 'Untitled draft'
        if (action === 'publish') {
            await publishDraft(draft, fields, photos, onProgress)
        } else {
            await updateDraft(draft, fields, photos, onProgress)
        }
        const message = action === 'publish' ? `Published "${title}".` : `Saved "${title}".`
        if (nextDraft) {
            navigate(`/admin/drafts/${nextDraft.id}`, { state: { message } })
        } else {
            navigate('/admin/drafts', { state: { message: `${message} That was the last draft.` } })
        }
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            {loading ? (
                <p className="admin-form__hint">Loading draft…</p>
            ) : error || !draft ? (
                <>
                    <h1 className="admin__title">Draft not found</h1>
                    <p className="admin-form__hint">It may have been published or deleted. <Link to="/admin/drafts">Back to drafts</Link></p>
                </>
            ) : (
                <>
                    <header className="admin__header">
                        <h1 className="admin__title">Finish draft</h1>
                        <span className="admin__done">
                            {drafts.length > 1 ? `${drafts.length - 1} more after this` : 'Last draft'}
                        </span>
                    </header>
                    <DraftNotice />
                    <ListingForm key={draft.id} initialItem={draft} actions={ACTIONS} onSubmit={handleSave} />
                </>
            )}
        </main>
    )
}

/** Shows "Published …" from the previous draft, if there was one */
function DraftNotice() {
    const { state } = useLocation()
    if (!state?.message) return null
    return (
        <div className="admin-form__status" role="status" aria-live="polite">
            <p className="admin-form__message admin-form__message--success">{state.message}</p>
        </div>
    )
}

function AdminEditDraft() {
    return (
        <AdminGate>
            <EditDraft />
        </AdminGate>
    )
}

export default AdminEditDraft
