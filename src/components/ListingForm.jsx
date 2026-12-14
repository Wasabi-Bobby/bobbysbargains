import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, CONDITIONS } from '../lib/filters'
import { DEFAULT_LOCATION, LOCATIONS, getLocation } from '../lib/config'
import { cleanText, parseMeasure, parseMoney } from '../lib/validate'
import { XIcon } from './icons'
import FieldError from './FieldError'

const ITEM_CATEGORIES = CATEGORIES.filter((c) => c !== 'All')

function toFields(item) {
    return {
        title: item?.title ?? '',
        price: item?.price != null ? String(item.price) : '',
        wasPrice: item?.wasPrice != null ? String(item.wasPrice) : '',
        description: item?.description ?? '',
        weightLb: item?.weightLb != null ? String(item.weightLb) : '',
        lengthIn: item?.box?.lengthIn != null ? String(item.box.lengthIn) : '',
        widthIn: item?.box?.widthIn != null ? String(item.box.widthIn) : '',
        heightIn: item?.box?.heightIn != null ? String(item.box.heightIn) : '',
        pickupOnly: item?.pickupOnly ?? false,
        mediaMail: item?.mediaMail ?? false,
    }
}

/** A draft of the text fields, kept in this browser in case the app closes mid-listing */
function readDraft(key) {
    if (!key) return null
    try {
        return JSON.parse(localStorage.getItem(key))
    } catch {
        return null
    }
}

/**
 * Checks the form. strict = publishing (everything required); otherwise (drafts)
 * only checks that whatever was typed makes sense. Returns { field: 'what to fix' }.
 */
function validateListing(f, { category, location, strict }) {
    const e = {}
    const title = cleanText(f.title, { max: 120 })
    if (strict && title.length < 2) e.title = 'Give it a title (at least 2 characters).'

    const priceText = f.price.trim()
    const price = parseMoney(priceText)
    if (strict && !priceText) e.price = 'Enter a price.'
    else if (priceText && !(price > 0)) e.price = 'Use a price like 12 or 12.50 (more than $0 and under $100,000).'

    if (strict && !category) e.category = 'Choose a category.'
    if (strict && !getLocation(location)) e.location = 'Choose where the item is.'

    const wasText = f.wasPrice.trim()
    if (wasText) {
        const was = parseMoney(wasText)
        if (!(was > 0)) e.wasPrice = 'Use a price like 20 or 19.99, or leave it blank.'
        else if (price > 0 && was <= price) e.wasPrice = 'The "was" price should be higher than the current price.'
    }

    if (f.weightLb.trim() && Number.isNaN(parseMeasure(f.weightLb, 150))) {
        e.weightLb = 'Enter a weight from 0.1 to 150 lb, or leave it blank.'
    }

    const sides = [f.lengthIn, f.widthIn, f.heightIn].map((x) => x.trim())
    const filled = sides.filter(Boolean).length
    if (filled > 0 && filled < 3) e.box = 'Fill in all three sides, or leave them all blank.'
    else if (filled === 3 && sides.some((x) => Number.isNaN(parseMeasure(x, 108)))) {
        e.box = 'Each side should be from 0.1 to 108 inches.'
    }
    return e
}

/** The cleaned-up values that get saved */
function cleanFields(f) {
    const money = (x) => (x.trim() && !Number.isNaN(parseMoney(x)) ? String(parseMoney(x)) : '')
    const measure = (x, max) => (x.trim() && !Number.isNaN(parseMeasure(x, max)) ? String(parseMeasure(x, max)) : '')
    return {
        ...f,
        title: cleanText(f.title, { max: 120 }),
        description: cleanText(f.description, { max: 4000, multiline: true }),
        price: money(f.price),
        wasPrice: money(f.wasPrice),
        weightLb: measure(f.weightLb, 150),
        lengthIn: measure(f.lengthIn, 108),
        widthIn: measure(f.widthIn, 108),
        heightIn: measure(f.heightIn, 108),
    }
}

// Where each error's field is, so the first problem can be focused
const ERROR_TARGETS = [
    ['title', '#title'], ['price', '#price'], ['category', '#category'], ['location', 'input[name="location"]'],
    ['wasPrice', '#was-price'], ['weightLb', '#weight'], ['box', '#box-lengthIn'],
]
const EXTRA_FIELDS = ['wasPrice', 'weightLb', 'box']

function toPhotos(item) {
    const urls = item?.images?.length ? item.images : item?.image ? [item.image] : []
    return urls.map((url) => ({ id: url, url }))
}

/**
 * The listing form, used for Add listing, Edit, and finishing drafts.
 * - actions: the buttons. The first is the main one (Ctrl+Enter, required fields enforced).
 *   Others (e.g. "Save as draft") skip the required-field check.
 * - onSubmit(fields, photos, onProgress, actionValue) does the saving and may throw.
 *   It can return a message to show after a reset. photos are [{ url, file? }].
 * - resetAfterSave clears the form for the next item but keeps category + condition.
 * - draftKey (optional) keeps typed text in this browser until it's saved.
 */
function ListingForm({
    initialItem = null,
    submitLabel = 'Save',
    actions = null,
    onSubmit,
    resetAfterSave = false,
    draftKey = null,
}) {
    const buttons = actions ?? [{ value: 'save', label: submitLabel }]
    const [draft] = useState(() => readDraft(draftKey))
    const [fields, setFields] = useState(() => ({ ...toFields(initialItem), ...draft?.fields }))
    const [category, setCategory] = useState(draft?.category ?? initialItem?.category ?? '')
    const [condition, setCondition] = useState(draft?.condition ?? initialItem?.condition ?? 'Good')
    const [location, setLocation] = useState(draft?.location ?? initialItem?.location ?? DEFAULT_LOCATION)
    const [errors, setErrors] = useState({})
    const [photos, setPhotos] = useState(() => toPhotos(initialItem)) // [{ id, url, file? }]
    const [saving, setSaving] = useState(null) // the action being saved, or null
    const [progress, setProgress] = useState('')
    const [message, setMessage] = useState(() =>
        draft?.fields?.title || draft?.fields?.price
            ? { type: 'info', text: 'We kept what you typed last time. Add the photos again before saving.' }
            : null
    ) // { type: 'success' | 'error' | 'info', text }
    const [dragging, setDragging] = useState(false)
    // Open "More details" straight away when editing something that already has them
    const [extrasOpen] = useState(() => {
        const f = toFields(initialItem)
        return Boolean(f.wasPrice || f.description || f.weightLb || f.lengthIn || f.pickupOnly || f.mediaMail)
    })

    const formRef = useRef(null)
    const detailsRef = useRef(null)
    const fileInputRef = useRef(null)
    const cameraInputRef = useRef(null)
    const addPhotosRef = useRef(null)
    const photosRef = useRef(photos)

    // Free the preview URLs of new photos when leaving the page
    useEffect(() => {
        photosRef.current = photos
    }, [photos])
    useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), [])

    // Keep the typed text if the phone app gets closed (photos can't be kept this way)
    useEffect(() => {
        if (!draftKey) return
        try {
            localStorage.setItem(draftKey, JSON.stringify({ fields, category, condition, location }))
        } catch {
            // Storage blocked (private browsing): drafts just aren't kept
        }
    }, [draftKey, fields, category, condition, location])

    const clearError = (key) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev))
    const setField = (key) => (e) => {
        setFields((prev) => ({ ...prev, [key]: e.target.value }))
        clearError(['lengthIn', 'widthIn', 'heightIn'].includes(key) ? 'box' : key)
    }
    // Connects a field to its error message for screen readers
    const errorProps = (key, id = `${key}-error`) => ({
        'aria-invalid': errors[key] ? 'true' : undefined,
        'aria-describedby': errors[key] ? id : undefined,
    })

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

        // Which button was pressed (Ctrl+Enter has no button, so it's the main action)
        const action = e.nativeEvent.submitter?.value || buttons[0].value
        // The main button publishes, so everything is required; "Save as draft" is relaxed
        const strict = buttons.findIndex((b) => b.value === action) === 0

        const found = validateListing(fields, { category, location, strict })
        setErrors(found)
        const first = ERROR_TARGETS.find(([key]) => found[key])
        if (first) {
            if (EXTRA_FIELDS.includes(first[0]) && detailsRef.current) detailsRef.current.open = true
            setMessage({ type: 'error', text: 'Please fix the highlighted fields.' })
            requestAnimationFrame(() => formRef.current?.querySelector(first[1])?.focus())
            return
        }

        setSaving(action)
        setMessage(null)
        try {
            const clean = cleanFields(fields)
            const title = clean.title
            const onProgress = (done, total) =>
                setProgress(total > 0 && done < total ? `Uploading photos ${done} of ${total}…` : 'Saving…')
            const resultText = await onSubmit({ ...clean, category, condition, location }, photos, onProgress, action)

            if (resetAfterSave) {
                photos.forEach((p) => p.file && URL.revokeObjectURL(p.url))
                setPhotos([])
                setFields(toFields(null))
                setMessage({
                    type: 'success',
                    text: resultText ?? `Listed "${title}". Category and condition are kept for the next one.`,
                })
                addPhotosRef.current?.focus()
            }
        } catch (err) {
            setMessage({ type: 'error', text: `Couldn't save: ${err.message}` })
        } finally {
            setSaving(null)
            setProgress('')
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
        <form ref={formRef} className="admin-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate>
            {/* Photos */}
            <div className="admin-form__field">
                <span className="admin-form__label" id="photos-label">Photos</span>
                <div
                    className={`photo-drop${dragging ? ' photo-drop--active' : ''}`}
                    onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files) }}
                >
                    {/* Opens the camera straight away on phones */}
                    <input
                        ref={cameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        hidden
                        onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
                    />
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        hidden
                        onChange={(e) => { addFiles(e.target.files); e.target.value = '' }}
                    />
                    <div className="photo-drop__buttons">
                        <button
                            type="button"
                            className="btn btn--primary photo-drop__camera"
                            aria-describedby="photos-label"
                            onClick={() => cameraInputRef.current?.click()}
                        >
                            Take photo
                        </button>
                        <button
                            ref={addPhotosRef}
                            type="button"
                            className="btn btn--outline"
                            aria-describedby="photos-label photos-hint"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            Choose photos
                        </button>
                    </div>
                    <p id="photos-hint" className="admin-form__hint">
                        <span className="photo-drop__desktop-hint">Or drag them here. </span>
                        The first photo is the cover. {photos.length > 0 && `${photos.length} added.`}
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
                    autoCapitalize="sentences"
                    placeholder="e.g. Cast iron skillet, 10 in"
                    value={fields.title}
                    onChange={setField('title')}
                    {...errorProps('title')}
                />
                <FieldError id="title-error" message={errors.title} />
            </div>

            {/* Price + category side by side on wider screens */}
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
                        max="99999.99"
                        required
                        value={fields.price}
                        onChange={setField('price')}
                        {...errorProps('price')}
                    />
                    <FieldError id="price-error" message={errors.price} />
                </div>
                <div className="admin-form__field">
                    <label htmlFor="category" className="admin-form__label">Category</label>
                    <select
                        id="category"
                        className="control"
                        required
                        value={category}
                        onChange={(e) => {
                            const next = e.target.value
                            setCategory(next)
                            clearError('category')
                            // Records and books almost always qualify for USPS Media Mail
                            if (next === 'Records' || next === 'Books') setFields((prev) => ({ ...prev, mediaMail: true }))
                        }}
                        {...errorProps('category')}
                    >
                        <option value="" disabled>Choose a category</option>
                        {ITEM_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                        ))}
                    </select>
                    <FieldError id="category-error" message={errors.category} />
                </div>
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

            {/* Location (kept for the next item, like category and condition) */}
            <fieldset className="admin-form__field admin-form__fieldset" {...errorProps('location')}>
                <legend className="admin-form__label">Where is it?</legend>
                <div className="segmented">
                    {LOCATIONS.map((l) => (
                        <label key={l.id} className="segmented__option">
                            <input
                                type="radio"
                                name="location"
                                value={l.id}
                                checked={location === l.id}
                                onChange={() => { setLocation(l.id); clearError('location') }}
                            />
                            <span>{l.label}</span>
                        </label>
                    ))}
                </div>
                <FieldError id="location-error" message={errors.location} />
            </fieldset>

            {/* Optional fields, folded away so the phone form stays short */}
            <details ref={detailsRef} className="admin-form__more" open={extrasOpen}>
                <summary className="admin-form__more-summary">More details (optional)</summary>

                <div className="admin-form__more-body">
                    <div className="admin-form__field">
                        <label htmlFor="description" className="admin-form__label">Description</label>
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

                    <div className="admin-form__field">
                        <label htmlFor="was-price" className="admin-form__label">Was price ($)</label>
                        <input
                            id="was-price"
                            className="control"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            max="99999.99"
                            aria-describedby={errors.wasPrice ? 'wasPrice-error was-price-hint' : 'was-price-hint'}
                            aria-invalid={errors.wasPrice ? 'true' : undefined}
                            value={fields.wasPrice}
                            onChange={setField('wasPrice')}
                        />
                        <FieldError id="wasPrice-error" message={errors.wasPrice} />
                        <p id="was-price-hint" className="admin-form__hint">Only if it's been marked down. Shows a "Price drop" badge.</p>
                    </div>

                    <fieldset className="admin-form__field admin-form__fieldset">
                        <legend className="admin-form__label">Shipping</legend>
                        <div className="admin-form__field">
                            <label htmlFor="weight" className="admin-form__label admin-form__label--sub">Packed weight (lb)</label>
                            <input
                                id="weight"
                                className="control admin-form__short"
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step="0.1"
                                max="150"
                                value={fields.weightLb}
                                onChange={setField('weightLb')}
                                {...errorProps('weightLb')}
                            />
                            <FieldError id="weightLb-error" message={errors.weightLb} />
                        </div>
                        <div className="admin-form__field">
                            <span className="admin-form__label admin-form__label--sub" id="box-label">Box size (inches)</span>
                            <div className="box-size" role="group" aria-labelledby="box-label" aria-describedby="box-hint">
                                {[
                                    ['lengthIn', 'Length'],
                                    ['widthIn', 'Width'],
                                    ['heightIn', 'Height'],
                                ].map(([key, label]) => (
                                    <div key={key} className="box-size__field">
                                        <label htmlFor={`box-${key}`} className="box-size__label">{label}</label>
                                        <input
                                            id={`box-${key}`}
                                            className="control"
                                            type="number"
                                            inputMode="decimal"
                                            min="0"
                                            step="0.5"
                                            max="108"
                                            value={fields[key]}
                                            onChange={setField(key)}
                                            aria-invalid={errors.box ? 'true' : undefined}
                                            aria-describedby={errors.box ? 'box-error' : undefined}
                                        />
                                    </div>
                                ))}
                            </div>
                            <FieldError id="box-error" message={errors.box} />
                            <p id="box-hint" className="admin-form__hint">Weight and box size are needed later for shipping prices by ZIP.</p>
                        </div>
                        <label className="admin-form__check">
                            <input
                                type="checkbox"
                                checked={fields.pickupOnly}
                                onChange={(e) => setFields((prev) => ({ ...prev, pickupOnly: e.target.checked }))}
                            />
                            Local pickup only (too big or fragile to ship)
                        </label>
                        <label className="admin-form__check">
                            <input
                                type="checkbox"
                                checked={fields.mediaMail}
                                aria-describedby="media-mail-hint"
                                onChange={(e) => setFields((prev) => ({ ...prev, mediaMail: e.target.checked }))}
                            />
                            Media Mail eligible
                        </label>
                        <p id="media-mail-hint" className="admin-form__hint">
                            Records, CDs, tapes, DVDs and books (no games, magazines or comics). Adds the cheaper Media Mail price to estimates.
                        </p>
                    </fieldset>
                </div>
            </details>

            <div className="admin-form__status" role="status" aria-live="polite">
                {message && (
                    <p className={`admin-form__message admin-form__message--${message.type}`}>{message.text}</p>
                )}
            </div>

            <div className="admin-form__actions">
                {buttons.map((b, i) => (
                    <button
                        key={b.value}
                        type="submit"
                        value={b.value}
                        formNoValidate={i > 0}
                        className={`btn ${i === 0 ? 'btn--primary' : 'btn--outline'}`}
                        disabled={saving !== null}
                    >
                        {saving === b.value ? progress || 'Saving…' : b.label}
                    </button>
                ))}
                <span className="admin-form__hint admin-form__shortcut">Ctrl + Enter = {buttons[0].label}</span>
            </div>
        </form>
    )
}

export default ListingForm
