import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import useAuth from './useAuth'

/** Admins only: drafts waiting to be finished, newest first, live */
export default function useDrafts() {
    const { isAdmin } = useAuth()
    const [state, setState] = useState({ drafts: [], loading: true, error: null })

    useEffect(() => {
        if (!isAdmin || !isFirebaseConfigured) return
        const q = query(collection(db, 'drafts'), orderBy('createdAt', 'desc'), limit(300))
        return onSnapshot(
            q,
            (snap) => setState({
                drafts: snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })),
                loading: false,
                error: null,
            }),
            (error) => setState((prev) => ({ ...prev, loading: false, error }))
        )
    }, [isAdmin])

    if (!isAdmin || !isFirebaseConfigured) return { drafts: [], loading: false, error: null }
    return state
}
