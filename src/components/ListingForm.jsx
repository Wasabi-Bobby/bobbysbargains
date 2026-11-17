import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, CONDITIONS } from '../lib/filters'
import { XIcon } from './icons'

const ITEM_CATEGORIES = CATEGORIES.filter((c) => c !== 'All')

function toFields(item) {
    return {
        title: item?.title ?? '',
        price: item?.price != null ? String(item.price) : '',
        wasPrice: item?.wasPrice != null ? String(item.wasPrice) : '',
        description: item?.description ?? '',
        weightLb: item?.weightLb != null ? String(item.weightLb) : '',
        pickupOnly: item?.pickupOnly ?? false,
    }
}

function toPhotos(item) {
    const urls = item?.images?.length ? item.images : item?.image ? [item.image] : []
    return urls.map((url) => ({ id: url, url }))
}

/**
 * The listing form, used for both "Add listing" and "Edit".
 * - onSubmit(fields, photos) does the saving and may throw; photos are [{ url, file? }].
 * - resetAfterSave clears the form for the next item but keeps category + condition.
 */
function ListingForm({ initialItem = null, submitLabel, onSubmit, resetAfterSave = false }) {
    const [fields, setFields] = useState(() => toFields(initialItem))
    const [category, setCategory] = useState(initialItem?.category ?? '')
    const [condition, setCondition] = useState(initialItem?.condition ?? 'Good')
    const [photos, setPhotos] = useState(() => toPhotos(initialItem)) // [{ id, url, file? }]
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState(null) // { type: 'success' | 'error', text }
    const [dragging, setDragging] = useState(false)

    const formRef = useRef(null)
    const fileInputRef = useRef(null)
    const addPhotosRef = useRef(null)
    const photosRef = useRef(photos)

    // Free the preview URLs of new photos when leaving the page
    useEffect(() => {
        photosRef.current = photos
    }, [photos])
    useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), [])

    const setField = (key) => (e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))

    function addFiles(fileList) {
        const added = Array.from(fileList)
            .filter((file) => file.type.startsWith('image/'))
            .map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))
        setPhotos((prev) => [...prev, ...added])
    }

    function removePhoto(id) {
        const photo = photos.find((p) => p.id === id)
        if (photo?.file) URL.revokeObjectURL(photo.url)
        setPhotos((prev) => prev.filter((p) => p.id !== id))
    }

    function makeCover(id) {
        setPhotos((prev) => {
            const chosen = prev.find((p) => p.id === id)
            return [chosen, ...prev.filter((p) => p.id !== id)]
        })
    }

    async function handleSubmit(e) {
        e.preventDefault()
        if (saving) return

        setSaving(true)
        setMessage(null)
        try {
            const title = fields.title.trim()
            await onSubmit({ ...fields, category, condition }, photos)

            if (resetAfterSave) {
                photos.forEach((p) => p.file && URL.revokeObjectURL(p.url))
                setPhotos([])
                setFields(toFields(null))
                setMessage({ type: 'success', text: `Listed "${title}". Category and condition are kept for the next one.` })
                addPhotosRef.current?.focus()
            }
        } catch (err) {
            setMessage({ type: 'error', text: `Couldn't save: ${err.message}` })
        } finally {
            setSaving(false)
        }
    }

    // Ctrl+Enter (Cmd+Enter on Mac) saves from any field
    function handleKeyDown(e) {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault()
            formRef.current?.requestSubmit()
        }
    }

    return (
        <form ref={formRef} className="admin-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
            {/* Photos */}
            <div className="admin-form__field">
                <span className="admin-form__label" id="photos-label">Photos</span>
                <div
                    className={`photo-drop${dragging ? ' photo-drop--active' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
                    />
                    <button
                        ref={addPhotosRef}
                        type="button"
                        className="btn btn--outline"
                        aria-describedby="photos-label photos-hint"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        Add photos
                    </button>
                    <p id="photos-hint" className="admin-form__hint">
                        Or drag them here. On a phone you can take them with the camera. The first photo is the cover.
                    </p>
                </div>

                {photos.length > 0 && (
                    <ul className="photo-list">
                        {photos.map((p, i) => (
                            <li key={p.id} className="photo-list__item">
                                <img src={p.url} alt={`Photo ${i + 1}`} />
                                {i === 0 ? (
                                    <span className="photo-list__cover">Cover</span>
                                ) : (
                                    <button type="button" className="photo-list__make-cover" onClick={() => makeCover(p.id)}>
                                        Make cover
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className="photo-list__remove"
                                    aria-label={`Remove photo ${i + 1}`}
                                    onClick={() => removePhoto(p.id)}
                                >
                                    <XIcon />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            {/* Title */}
            <div className="admin-form__field">
                <label htmlFor="title" className="admin-form__label">Title</label>
                <input
                    id="title"
                    className="control"
                    required
                    maxLength={120}
                    autoComplete="off"
                    placeholder="e.g. Cast iron skillet, 10 in"
                    value={fields.title}
                    onChange={setField('title')}
                />
            </div>

            {/* Prices */}
            <div className="admin-form__row">
                <div className="admin-form__field">
                    <label htmlFor="price" className="admin-form__label">Price ($)</label>
                    <input
                        id="price"
                        className="control"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        required
                        value={fields.price}
                        onChange={setField('price')}
                    />
                </div>
                <div className="admin-form__field">
                    <label htmlFor="was-price" className="admin-form__label">Was price ($), optional</label>
                    <input
                        id="was-price"
                        className="control"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        aria-describedby="was-price-hint"
                        value={fields.wasPrice}
                        onChange={setField('wasPrice')}
                    />
                    <p id="was-price-hint" className="admin-form__hint">Only if it's been marked down. Shows a "Price drop" badge.</p>
                </div>
            </div>

            {/* Category */}
            <div className="admin-form__field">
                <label htmlFor="category" className="admin-form__label">Category</label>
                <select
                    id="category"
                    className="control"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                >
                    <option value="" disabled>Choose a category</option>
                    {ITEM_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>
            </div>

            {/* Condition */}
            <fieldset className="admin-form__field admin-form__fieldset">
                <legend className="admin-form__label">Condition</legend>
                <div className="segmented">
                    {CONDITIONS.map((c) => (
                        <label key={c} className="segmented__option">
                            <input
                                type="radio"
                                name="condition"
                                value={c}
                                checked={condition === c}
                                onChange={() => setCondition(c)}
                            />
                            <span>{c}</span>
                        </label>
                    ))}
                </div>
            </fieldset>

            {/* Shipping */}
            <fieldset className="admin-form__field admin-form__fieldset">
                <legend className="admin-form__label">Shipping</legend>
                <div className="admin-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="weight" className="admin-form__label admin-form__label--sub">Packed weight (lb), optional</label>
                        <input
                            id="weight"
                            className="control"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.1"
                            aria-describedby="weight-hint"
                            value={fields.weightLb}
                            onChange={setField('weightLb')}
                        />
                        <p id="weight-hint" className="admin-form__hint">Weight in the box. Used later to work out shipping costs.</p>
                    </div>
                </div>
                <label className="admin-form__check">
                    <input
                        type="checkbox"
                        checked={fields.pickupOnly}
                        onChange={(e) => setFields((prev) => ({ ...prev, pickupOnly: e.target.checked }))}
                    />
                    Local pickup only (too big or fragile to ship)
                </label>
            </fieldset>

            {/* Description */}
            <div className="admin-form__field">
                <label htmlFor="description" className="admin-form__label">Description, optional</label>
                <textarea
                    id="description"
                    className="control admin-form__textarea"
                    rows={4}
                    maxLength={4000}
                    placeholder="Size, brand, flaws, anything a buyer would ask about"
                    value={fields.description}
                    onChange={setField('description')}
                />
            </div>

            <div className="admin-form__status" role="status" aria-live="polite">
                {message && (
                    <p className={`admin-form__message admin-form__message--${message.type}`}>{message.text}</p>
                )}
            </div>

            <div className="admin-form__actions">
                <button type="submit" className="btn btn--primary" disabled={saving}>
                    {saving ? 'Saving…' : submitLabel}
                </button>
                <span className="admin-form__hint admin-form__shortcut">or press Ctrl + Enter</span>
            </div>
        </form>
    )
}

export default ListingForm
