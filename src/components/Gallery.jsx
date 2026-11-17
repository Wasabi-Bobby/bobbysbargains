import { useState } from 'react'

/** Big photo + row of thumbnails. Thumbnails are buttons so they work with a keyboard. */
function Gallery({ images, title, sold }) {
    const [index, setIndex] = useState(0)
    const current = images[Math.min(index, images.length - 1)]

    return (
        <div className="gallery">
            <div className="gallery__main">
                {current ? (
                    <img src={current} alt={`${title}, photo ${index + 1} of ${images.length}`} />
                ) : (
                    <div className="gallery__placeholder">No photo yet</div>
                )}
                {sold && (
                    <div className="item-card__sold-overlay">
                        <span className="item-card__sold-stamp">Sold</span>
                    </div>
                )}
            </div>

            {images.length > 1 && (
                <ul className="gallery__thumbs">
                    {images.map((src, i) => (
                        <li key={src}>
                            <button
                                type="button"
                                className="gallery__thumb"
                                aria-label={`Show photo ${i + 1} of ${images.length}`}
                                aria-current={i === index ? 'true' : undefined}
                                onClick={() => setIndex(i)}
                            >
                                <img src={src} alt="" loading="lazy" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

export default Gallery
