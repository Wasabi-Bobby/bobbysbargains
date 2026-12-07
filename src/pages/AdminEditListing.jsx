import { Link, useNavigate, useParams } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import ListingForm from '../components/ListingForm'
import useItem from '../hooks/useItem'
import { updateListing } from '../lib/listingsApi'

function EditListing() {
    const { id } = useParams()
    const { item, loading, error } = useItem(id)
    const navigate = useNavigate()

    async function handleSave(fields, photos, onProgress) {
        await updateListing(item, fields, photos, onProgress)
        navigate('/admin/items', { state: { message: `Saved changes to "${fields.title.trim()}".` } })
    }

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            {loading ? (
                <p className="admin-form__hint">Loading item…</p>
            ) : error || !item ? (
                <>
                    <h1 className="admin__title">Item not found</h1>
                    <p><Link to="/admin/items">Back to items</Link></p>
                </>
            ) : (
                <>
                    <header className="admin__header">
                        <h1 className="admin__title">Edit listing</h1>
                        <Link to={`/item/${item.id}`} className="admin__done">View item page</Link>
                    </header>
                    <ListingForm key={item.id} initialItem={item} submitLabel="Save changes" onSubmit={handleSave} />
                </>
            )}
        </main>
    )
}

function AdminEditListing() {
    return (
        <AdminGate>
            <EditListing />
        </AdminGate>
    )
}

export default AdminEditListing
