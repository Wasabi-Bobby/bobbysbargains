import { Link } from 'react-router-dom'
import './InfoPages.css'

function NotFound() {
    return (
        <main id="main-content" className="info-page">
            <h1 className="info-page__title">Page not found</h1>
            <p className="info-page__lede">That link doesn't go anywhere. The item may have been removed.</p>
            <div className="info-page__cta">
                <Link to="/" className="btn btn--primary">See what's for sale</Link>
            </div>
        </main>
    )
}

export default NotFound
