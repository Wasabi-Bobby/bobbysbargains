import ItemCard from './ItemCard'

function ItemGrid({ items, cartIds, onAddToCart, onNotify, onSeeSimilar }) {
    if (items.length === 0) {
        return (
            <p className="item-grid__empty">
                Nothing matches those filters. Try removing one, or check back soon. New stuff comes in every week.
            </p>
        )
    }

    return (
        <ul className="item-grid">
            {items.map((item) => (
                <ItemCard
                    key={item.id}
                    item={item}
                    inCart={cartIds.includes(item.id)}
                    onAddToCart={onAddToCart}
                    onNotify={onNotify}
                    onSeeSimilar={onSeeSimilar}
                />
            ))}
        </ul>
    )
}

export default ItemGrid
