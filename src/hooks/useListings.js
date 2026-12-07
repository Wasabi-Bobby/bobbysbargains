import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import { SAMPLE_ITEMS } from '../lib/sampleItems'

const PAGE_SIZE = 48
// While someone is searching, load up to this many so the search covers (nearly) everything
export const SEARCH_LOAD = 500

/**
 * Live list of items, newest first. Cards update on their own when an item
 * is reserved or sold, because onSnapshot pushes every change.
 */
export default function useListings({ minCount = 0 } = {}) {
    const [pages, setPages] = useState(1)
    const [state, setState] = useState({
        items: isFirebaseConfigured ? [] : SAMPLE_ITEMS,
        loading: isFirebaseConfigured,
        error: null,
        hasMore: false,
    })

    useEffect(() => {
        if (!isFirebaseConfigured) return

        const max = Math.max(PAGE_SIZE * pages, minCount)
        const q = query(collection(db, 'items'), orderBy('createdAt', 'desc'), limit(max))

        return onSnapshot(
            q,
            (snap) => {
                setState({
                    // 'estimate' fills in createdAt for items you just saved, before the server confirms it
                    items: snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })),
                    loading: false,
                    error: null,
                    hasMore: snap.size === max,
                })
            },
            (error) => setState((prev) => ({ ...prev, loading: false, error }))
        )
    }, [pages, minCount])

    return { ...state, loadMore: () => setPages((n) => n + 1) }
}
