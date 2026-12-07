import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { SAMPLE_ITEMS } from '../lib/sampleItems'

/**
 * One item (or draft), kept live so a page flips to "Sold" the moment it's marked sold.
 * Pass id = null to load nothing. collectionName: 'items' (default) or 'drafts'.
 */
export default function useItem(id, { collectionName = 'items' } = {}) {
    const key = id ? `${collectionName}/${id}` : null
    const [state, setState] = useState({ key: null, item: null, loading: true, error: null })

    useEffect(() => {
        if (!isFirebaseConfigured || !id) return

        return onSnapshot(
            doc(db, collectionName, id),
            (snap) => setState({
                key: `${collectionName}/${id}`,
                item: snap.exists() ? { id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) } : null,
                loading: false,
                error: null,
            }),
            (error) => setState({ key: `${collectionName}/${id}`, item: null, loading: false, error })
        )
    }, [id, collectionName])

    if (!id) return { item: null, loading: false, error: null }
    if (!isFirebaseConfigured) {
        const item = collectionName === 'items' ? SAMPLE_ITEMS.find((i) => i.id === id) ?? null : null
        return { item, loading: false, error: null }
    }
    // When moving to a different item, don't flash the previous one
    if (state.key !== key) return { item: null, loading: true, error: null }
    return state
}
