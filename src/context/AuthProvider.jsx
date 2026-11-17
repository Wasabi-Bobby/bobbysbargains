import { useEffect, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from '../lib/firebase'
import { AuthContext } from './authContext'

function AuthProvider({ children }) {
    const [state, setState] = useState({
        user: null,
        isAdmin: false,
        loading: isFirebaseConfigured,
    })

    useEffect(() => {
        if (!isFirebaseConfigured) return

        return onAuthStateChanged(auth, async (user) => {
            if (!user) {
                setState({ user: null, isAdmin: false, loading: false })
                return
            }
            // Visitors who sent a message get a hidden anonymous account; they're never admins
            if (user.isAnonymous) {
                setState({ user, isAdmin: false, loading: false })
                return
            }
            // A user is an admin if a doc with their uid exists in the "admins" collection
            let isAdmin
            try {
                isAdmin = (await getDoc(doc(db, 'admins', user.uid))).exists()
            } catch {
                isAdmin = false
            }
            setState({ user, isAdmin, loading: false })
        })
    }, [])

    const value = {
        ...state,
        signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
        signOut: () => signOut(auth),
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
