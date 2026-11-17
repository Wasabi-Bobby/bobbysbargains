import { useEffect, useState } from 'react'
import { doc, onSnapshot } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { SAMPLE_ITEMS } from '../lib/sampleItems'

/** One item, kept live (so a page flips to "Sold" the moment it's marked sold) */
export default function useItem(id) {
    const [state, setState] = useState({ id: null, item: null, loading: true, error: null })

    useEffect(() => {
        if (!isFirebaseConfigured) return

        return onSnapshot(
            doc(db, 'items', id),
            (snap) => setState({
                id,
                item: snap.exists() ? { id: snap.id, ...snap.data({ serverTimestamps: 'estimate' }) } : null,
                loading: false,
                error: null,
            }),
            (error) => setState({ id, item: null, loading: false, error })
        )
    }, [id])

    if (!isFirebaseConfigured) {
        return { item: SAMPLE_ITEMS.find((i) => i.id === id) ?? null, loading: false, error: null }
    }
    // When moving to a different item, don't flash the previous one
    if (state.id !== id) return { item: null, loading: true, error: null }
    return state
}
