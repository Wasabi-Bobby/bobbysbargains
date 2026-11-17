import { NavLink } from 'react-router-dom'

/** Tabs across the top of every admin page. NavLink sets aria-current="page" on the active one. */
function AdminNav() {
    return (
        <nav className="admin-nav" aria-label="Admin">
            <NavLink to="/admin/items" end className="admin-nav__link">Items</NavLink>
            <NavLink to="/admin/new" className="admin-nav__link">Add listing</NavLink>
            <NavLink to="/admin/inquiries" className="admin-nav__link">Messages</NavLink>
        </nav>
    )
}

export default AdminNav
