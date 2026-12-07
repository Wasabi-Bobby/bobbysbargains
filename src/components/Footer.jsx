import { Link } from 'react-router-dom'
import { SITE } from '../lib/siteContent'

function Footer() {
    return (
        <footer className="footer">
            <div className="footer__inner">
                <div className="footer__brand">
                    <p className="footer__name">{SITE.name}</p>
                    <p className="footer__tagline">{SITE.tagline}</p>
                </div>

                <nav className="footer__nav" aria-label="Footer">
                    <Link to="/">Shop</Link>
                    <Link to="/about">About</Link>
                    <Link to="/contact">Contact</Link>
                    {SITE.facebook && <a href={SITE.facebook} target="_blank" rel="noreferrer">Facebook</a>}
                    {SITE.instagram && <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a>}
                </nav>

                <p className="footer__small">
                    © {new Date().getFullYear()} {SITE.name} · <Link to="/admin">Admin sign-in</Link>
                </p>
            </div>
        </footer>
    )
}

export default Footer
