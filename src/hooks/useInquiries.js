import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'

/** Admin only: newest 100 messages, live */
export default function useInquiries() {
    const [state, setState] = useState({ inquiries: [], loading: isFirebaseConfigured, error: null })

    useEffect(() => {
        if (!isFirebaseConfigured) return

        const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100))
        return onSnapshot(
            q,
            (snap) => setState({
                inquiries: snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })),
                loading: false,
                error: null,
            }),
            (error) => setState((prev) => ({ ...prev, loading: false, error }))
        )
    }, [])

    return state
}
