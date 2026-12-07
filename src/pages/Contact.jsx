import InquiryForm from '../components/InquiryForm'
import { SITE } from '../lib/siteContent'
import '../styles/admin.css'
import './ItemPage.css'
import './InfoPages.css'

function Contact() {
    return (
        <main id="main-content" className="info-page">
            <header className="info-page__header">
                <h1 className="info-page__title">Contact us</h1>
                <p className="info-page__lede">
                    Asking about a specific item? Use the form on that item's page so we know which one you mean.
                    For anything else, send us a message here.
                </p>
            </header>

            <div className="info-page__layout">
                <div className="info-page__main">
                    <InquiryForm />
                </div>

                <aside className="info-card" aria-labelledby="details-heading">
                    <h2 id="details-heading" className="info-page__subtitle">Details</h2>
                    <dl className="info-card__list">
                        <div>
                            <dt>Location</dt>
                            <dd>{SITE.location}</dd>
                        </div>
                        <div>
                            <dt>Pickup</dt>
                            <dd>{SITE.pickupNote || `Local pickup in ${SITE.location} can be arranged. Just ask.`}</dd>
                        </div>
                        <div>
                            <dt>Shipping</dt>
                            <dd>Send your ZIP code and we'll quote shipping on any item.</dd>
                        </div>
                        {SITE.email && (
                            <div>
                                <dt>Email</dt>
                                <dd><a href={`mailto:${SITE.email}`}>{SITE.email}</a></dd>
                            </div>
                        )}
                        {SITE.phone && (
                            <div>
                                <dt>Phone</dt>
                                <dd><a href={`tel:${SITE.phone}`}>{SITE.phone}</a></dd>
                            </div>
                        )}
                    </dl>

                    {(SITE.facebook || SITE.instagram) && (
                        <p className="info-card__social">
                            {SITE.facebook && <a href={SITE.facebook} target="_blank" rel="noreferrer">Facebook</a>}
                            {SITE.instagram && <a href={SITE.instagram} target="_blank" rel="noreferrer">Instagram</a>}
                        </p>
                    )}
                </aside>
            </div>
        </main>
    )
}

export default Contact
