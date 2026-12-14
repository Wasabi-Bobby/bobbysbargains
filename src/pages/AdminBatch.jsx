import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AdminGate from '../components/AdminGate'
import AdminNav from '../components/AdminNav'
import { XIcon } from '../components/icons'
import { CATEGORIES, CONDITIONS } from '../lib/filters'
import { DEFAULT_LOCATION, LOCATIONS } from '../lib/config'
import { createDraftsFromPhotos } from '../lib/listingsApi'

const ITEM_CATEGORIES = CATEGORIES.filter((c) => c !== 'All')

/**
 * Photograph a pile of items now, fill in details later.
 * Every photo becomes its own draft (more photos can be added when finishing it).
 */
function BatchUpload() {
    const [photos, setPhotos] = useState([]) // [{ id, file, url }]
    const [category, setCategory] = useState('')
    const [condition, setCondition] = useState('Good')
    const [location, setLocation] = useState(DEFAULT_LOCATION)
    const [state, setState] = useState('idle') // idle | uploading | done | error
    const [progress, setProgress] = useState({ done: 0, total: 0 })
    const [errorText, setErrorText] = useState('')
    const [createdCount, setCreatedCount] = useState(0)

    const cameraRef = useRef(null)
    const libraryRef = useRef(null)
    const photosRef = useRef(photos)

    useEffect(() => {
        photosRef.current = photos
    }, [photos])
    useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

    function addFiles(fileList) {
        const added = Array.from(fileList)
            .filter((file) => file.type.startsWith('image/'))
            .map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))
        setPhotos((prev) => [...prev, ...added])
        if (state === 'done') setState('idle')
    }

    function removePhoto(id) {
        const photo = photos.find((p) => p.id === id)
        if (photo) URL.revokeObjectURL(photo.url)
        setPhotos((prev) => prev.filter((p) => p.id !== id))
    }

    async function upload() {
        if (photos.length === 0 || state === 'uploading') return
        setState('uploading')
        setErrorText('')
        const files = photos.map((p) => p.file)
        let done = 0
        try {
            await createDraftsFromPhotos(files, { category, condition, location }, (d, total) => {
                done = d
                setProgress({ done: d, total })
            })
            photos.forEach((p) => URL.revokeObjectURL(p.url))
            setPhotos([])
            setCreatedCount(files.length)
            setState('done')
        } catch (err) {
            // Drop the ones that already made it, so retrying doesn't make duplicates
            const finished = photos.slice(0, done)
            finished.forEach((p) => URL.revokeObjectURL(p.url))
            setPhotos((prev) => prev.slice(done))
            setErrorText(`Stopped after ${done} of ${files.length}: ${err.message}. The rest are still below. Tap Create drafts to try again.`)
            setState('error')
        }
    }

    const uploading = state === 'uploading'

    return (
        <main id="main-content" className="admin">
            <AdminNav />
            <header className="admin__header">
                <h1 className="admin__title">Upload photos</h1>
                <Link to="/admin/drafts" className="admin__done">See drafts</Link>
            </header>
            <p className="admin-form__hint admin__intro">
                Snap one photo of each item. Each photo becomes a draft you can finish later with a title and price.
            </p>

            <div className="admin-form batch">
                <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden
                    onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
                <input ref={libraryRef} type="file" accept="image/*" multiple hidden
                    onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />

                <div className="photo-drop">
                    <div className="photo-drop__buttons">
                        <button type="button" className="btn btn--primary photo-drop__camera" disabled={uploading}
                            onClick={() => cameraRef.current?.click()}>
                            Take photo
                        </button>
                        <button type="button" className="btn btn--outline" disabled={uploading}
                            onClick={() => libraryRef.current?.click()}>
                            Choose from library
                        </button>
                    </div>
                    <p className="admin-form__hint">
                        {photos.length === 0
                            ? 'Tip: take them all in your camera app first, then pick them all here at once.'
                            : `${photos.length} photo${photos.length === 1 ? '' : 's'} ready = ${photos.length} draft${photos.length === 1 ? '' : 's'}.`}
                    </p>
                </div>

                {photos.length > 0 && (
                    <ul className="photo-list">
                        {photos.map((p, i) => (
                            <li key={p.id} className="photo-list__item">
                                <img src={p.url} alt={`Photo ${i + 1}`} />
                                <button type="button" className="photo-list__remove" disabled={uploading}
                                    aria-label={`Remove photo ${i + 1}`} onClick={() => removePhoto(p.id)}>
                                    <XIcon />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                <div className="admin-form__row">
                    <div className="admin-form__field">
                        <label htmlFor="batch-category" className="admin-form__label">Category for all, optional</label>
                        <select id="batch-category" className="control" value={category} disabled={uploading}
                            onChange={(e) => setCategory(e.target.value)}>
                            <option value="">Mixed / decide later</option>
                            {ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div className="admin-form__field">
                        <label htmlFor="batch-location" className="admin-form__label">Where are they?</label>
                        <select id="batch-location" className="control" value={location} disabled={uploading}
                            onChange={(e) => setLocation(e.target.value)}>
                            {LOCATIONS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                        </select>
                    </div>
                    <div className="admin-form__field">
                        <label htmlFor="batch-condition" className="admin-form__label">Condition for all</label>
                        <select id="batch-condition" className="control" value={condition} disabled={uploading}
                            onChange={(e) => setCondition(e.target.value)}>
                            {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                </div>

                <div className="admin-form__status" role="status" aria-live="polite">
                    {uploading && (
                        <p className="admin-form__message admin-form__message--info">
                            Uploading {Math.min(progress.done + 1, progress.total)} of {progress.total}… Keep this screen open.
                        </p>
                    )}
                    {state === 'done' && (
                        <p className="admin-form__message admin-form__message--success">
                            Created {createdCount} draft{createdCount === 1 ? '' : 's'}. <Link to="/admin/drafts">Finish them now</Link>
                        </p>
                    )}
                    {state === 'error' && <p className="admin-form__message admin-form__message--error">{errorText}</p>}
                </div>

                {uploading && (
                    <progress className="batch__progress" max={progress.total || 1} value={progress.done}>
                        {progress.done} of {progress.total}
                    </progress>
                )}

                <div className="admin-form__actions">
                    <button type="button" className="btn btn--primary" disabled={photos.length === 0 || uploading} onClick={upload}>
                        {uploading ? 'Uploading…' : `Create ${photos.length || ''} draft${photos.length === 1 ? '' : 's'}`.replace('  ', ' ')}
                    </button>
                </div>
            </div>
        </main>
    )
}

function AdminBatch() {
    return (
        <AdminGate>
            <BatchUpload />
        </AdminGate>
    )
}

export default AdminBatch
