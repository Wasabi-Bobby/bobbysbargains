import { Link } from 'react-router-dom'
import { formatPrice, isNew } from '../lib/itemStatus'
import { CheckIcon } from './icons'
import { SHOPPING_ENABLED, getLocation } from '../lib/config'

function ItemCard({ item, inCart, onAddToCart, onNotify, onSeeSimilar }) {
    const status = item.displayStatus
    const sold = status === 'sold'
    const showNew = !sold && isNew(item)
    const showDrop = !sold && item.wasPrice != null && item.wasPrice > item.price

    // Checked in priority order: sold > held > mine > in cart > available
    function renderAction() {
        if (sold) {
            return (
                <button type="button" className="btn btn--outline btn--block"
                    onClick={() => onSeeSimilar(item.category)}>
                    See similar items
                </button>
            )
        }
        // Until checkout is switched on, every unsold item links to its page with the question form
        if (!SHOPPING_ENABLED) {
            return (
                <Link to={`/item/${item.id}`} className="btn btn--primary btn--block"
                    aria-label={`View details and ask about ${item.title}`}>
                    View details
                </Link>
            )
        }
        if (status === 'held') {
            return (
                <button type="button" className="btn btn--outline btn--block"
                    aria-label={`Notify me if ${item.title} is released`}
                    onClick={() => onNotify(item.id)}>
                    Notify me if it's released
                </button>
            )
        }
        if (status === 'mine') {
            return (
                <Link to="/checkout" className="btn btn--primary btn--block">
                    Finish checkout
                </Link>
            )
        }
        if (inCart) {
            return (
                <p className="item-card__in-cart">
                    <CheckIcon /> In your cart
                </p>
            )
        }
        return (
            <button type="button" className="btn btn--primary btn--block"
                aria-label={`Add ${item.title} to cart`}
                onClick={() => onAddToCart(item.id)}>
                Add to cart
            </button>
        )
    }

    return (
        <li className={`item-card item-card--${status}`}>
            <div className="item-card__media">
                {item.image ? (
                    <img src={item.image} alt={item.title} loading="lazy" />
                ) : (
                    <div className="item-card__placeholder" aria-hidden="true">No photo yet</div>
                )}

                {(showNew || showDrop) && (
                    <div className="item-card__badges">
                        {showNew && <span className="badge badge--new">New</span>}
                        {showDrop && <span className="badge badge--drop">Price drop</span>}
                    </div>
                )}

                {status === 'held' && (
                    <p className="item-card__hold-banner">Someone's checking out</p>
                )}

                {sold && (
                    <div className="item-card__sold-overlay">
                        <span className="item-card__sold-stamp">Sold</span>
                    </div>
                )}
            </div>

            <div className="item-card__body">
                <h3 className="item-card__title">
                    <Link to={`/item/${item.id}`}>{item.title}</Link>
                </h3>
                <p className="item-card__meta">
                    {item.condition} · {item.category}
                    {getLocation(item.location) && (
                        <> · <abbr title={getLocation(item.location).label}>{getLocation(item.location).short}</abbr></>
                    )}
                </p>
                <p className="item-card__price">
                    <span className="item-card__price-now">{formatPrice(item.price)}</span>
                    {showDrop && (
                        <s className="item-card__price-was">
                            <span className="visually-hidden">Was </span>
                            {formatPrice(item.wasPrice)}
                        </s>
                    )}
                </p>
                <div className="item-card__action">{renderAction()}</div>
            </div>
        </li>
    )
}

export default ItemCard
