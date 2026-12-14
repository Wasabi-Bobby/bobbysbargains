import { Link, useParams } from 'react-router-dom'
import Gallery from '../components/Gallery'
import InquiryForm from '../components/InquiryForm'
import ShippingEstimate from '../components/ShippingEstimate'
import useItem from '../hooks/useItem'
import useAuth from '../hooks/useAuth'
import useNow from '../lib/useNow'
import { formatDate, formatPrice, getDisplayStatus, isNew } from '../lib/itemStatus'
import { SHIPPING_AREA, getLocation } from '../lib/config'
import '../styles/admin.css'
import './ItemPage.css'

function ItemPage() {
    const { id } = useParams()
    const { item, loading, error } = useItem(id)
    const { user, isAdmin } = useAuth()
    const now = useNow()

    if (loading) {
        return (
            <main id="main-content" className="item-page">
                <p className="item-page__muted">Loading item…</p>
            </main>
        )
    }

    if (error || !item) {
        return (
            <main id="main-content" className="item-page">
                <h1 className="item-page__title">We couldn't find that item</h1>
                <p className="item-page__muted">It may have been removed. <Link to="/">See everything for sale</Link>.</p>
            </main>
        )
    }

    const status = getDisplayStatus(item, user?.uid ?? null, now)
    const sold = status === 'sold'
    const images = item.images?.length ? item.images : item.image ? [item.image] : []
    const showDrop = !sold && item.wasPrice != null && item.wasPrice > item.price
    const place = getLocation(item.location)

    return (
        <main id="main-content" className="item-page">
            <nav className="item-page__crumbs" aria-label="Breadcrumb">
                <Link to="/">All listings</Link>
                <span aria-hidden="true"> / </span>
                <span>{item.category}</span>
            </nav>

            <div className="item-page__layout">
                <Gallery key={item.id} images={images} title={item.title} sold={sold} />

                <div className="item-page__info">
                    {(showDrop || (!sold && isNew(item))) && (
                        <div className="item-page__badges">
                            {!sold && isNew(item) && <span className="badge badge--new">New</span>}
                            {showDrop && <span className="badge badge--drop">Price drop</span>}
                        </div>
                    )}

                    <h1 className="item-page__title">{item.title}</h1>

                    <p className="item-page__price">
                        <span className={`item-page__price-now${sold ? ' item-page__price-now--sold' : ''}`}>
                            {formatPrice(item.price)}
                        </span>
                        {showDrop && (
                            <s className="item-page__price-was">
                                <span className="visually-hidden">Was </span>
                                {formatPrice(item.wasPrice)}
                            </s>
                        )}
                    </p>

                    {sold && (
                        <p className="item-page__notice">
                            This one has sold. <Link to="/">See what's still available</Link>.
                        </p>
                    )}

                    <dl className="item-page__facts">
                        <div><dt>Condition</dt><dd>{item.condition}</dd></div>
                        <div><dt>Category</dt><dd>{item.category}</dd></div>
                        {item.createdAt && <div><dt>Listed</dt><dd>{formatDate(item.createdAt)}</dd></div>}
                        <div>
                            <dt>Location</dt>
                            <dd>{place ? place.label : 'Ask us where this one is'}</dd>
                        </div>
                        <div>
                            <dt>{item.pickupOnly ? 'Pickup' : 'Shipping'}</dt>
                            <dd>
                                {item.pickupOnly
                                    ? `Local pickup only${place ? `, near ${place.label}` : ''}.`
                                    : `Ships within ${SHIPPING_AREA}, or ask about local pickup.`}
                            </dd>
                        </div>
                    </dl>

                    {!sold && <ShippingEstimate key={item.id} item={item} />}

                    {item.description && (
                        <section className="item-page__section">
                            <h2 className="item-page__subtitle">Details</h2>
                            <p className="item-page__description">{item.description}</p>
                        </section>
                    )}

                    {isAdmin && (
                        <p className="item-page__admin">
                            <Link to={`/admin/items/${item.id}/edit`} className="btn btn--outline">Edit this listing</Link>
                        </p>
                    )}

                    {!sold && <InquiryForm key={item.id} item={item} />}
                </div>
            </div>
        </main>
    )
}

export default ItemPage
