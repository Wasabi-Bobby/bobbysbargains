import { Link, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'

/** Floating "+ Add listing" button for admins on phones (hidden on the form pages themselves) */
function AdminQuickAdd() {
    const { isAdmin } = useAuth()
    const { pathname } = useLocation()

    // Hidden where it would cover a form's own Save button
    const onFormPage =
        pathname === '/admin/new' ||
        pathname === '/admin/batch' ||
        pathname.endsWith('/edit') ||
        pathname.startsWith('/admin/drafts/')
    if (!isAdmin || onFormPage) return null

    return (
        <Link to="/admin/new" className="quick-add" aria-label="Add a listing">
            <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="quick-add__label">Add listing</span>
        </Link>
    )
}

export default AdminQuickAdd
