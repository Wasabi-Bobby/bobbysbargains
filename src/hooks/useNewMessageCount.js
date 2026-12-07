import { useEffect, useState } from 'react'
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../lib/firebase'
import useAuth from './useAuth'

/**
 * Admins only: how many messages are still marked "new", kept live.
 * Also puts the number on the home-screen app icon where the phone supports it.
 */
export default function useNewMessageCount() {
    const { isAdmin } = useAuth()
    const [count, setCount] = useState(0)

    useEffect(() => {
        if (!isAdmin || !isFirebaseConfigured) return
        const q = query(collection(db, 'inquiries'), where('status', '==', 'new'), limit(99))
        return onSnapshot(q, (snap) => setCount(snap.size), () => setCount(0))
    }, [isAdmin])

    const shown = isAdmin ? count : 0

    useEffect(() => {
        if (!('setAppBadge' in navigator)) return
        const update = shown > 0 ? navigator.setAppBadge(shown) : navigator.clearAppBadge()
        update?.catch?.(() => {})
    }, [shown])

    return shown
}
