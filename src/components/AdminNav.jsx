import { NavLink } from 'react-router-dom'
import useNewMessageCount from '../hooks/useNewMessageCount'
import useDrafts from '../hooks/useDrafts'
import MessageBadge from './MessageBadge'

/** Tabs across the top of every admin page. NavLink sets aria-current="page" on the active one. */
function AdminNav() {
    const newMessages = useNewMessageCount()
    const { drafts } = useDrafts()

    return (
        <nav className="admin-nav" aria-label="Admin">
            <NavLink to="/admin/items" end className="admin-nav__link">Items</NavLink>
            <NavLink to="/admin/new" className="admin-nav__link">Add</NavLink>
            <NavLink to="/admin/drafts" className="admin-nav__link">
                Drafts<MessageBadge count={drafts.length} noun="draft" />
            </NavLink>
            <NavLink to="/admin/inquiries" className="admin-nav__link">
                Messages<MessageBadge count={newMessages} />
            </NavLink>
        </nav>
    )
}

export default AdminNav
