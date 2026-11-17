import useAuth from '../hooks/useAuth'
import { isFirebaseConfigured } from '../lib/firebase'
import '../styles/admin.css'

function AdminMessage({ title, children }) {
    return (
        <main id="main-content" className="admin admin--message">
            <h1 className="admin__title">{title}</h1>
            {children && <div className="admin__message-body">{children}</div>}
        </main>
    )
}

/** Shows children only to signed-in admins; explains what to do otherwise */
function AdminGate({ children }) {
    const { user, isAdmin, loading, signIn } = useAuth()

    if (!isFirebaseConfigured) {
        return (
            <AdminMessage title="Firebase isn't connected yet">
                <p>Copy <code>.env.example</code> to <code>.env.local</code>, fill in your project's values, then restart <code>npm run dev</code>.</p>
            </AdminMessage>
        )
    }
    if (loading) return <AdminMessage title="Checking your account…" />
    if (!user || user.isAnonymous) {
        return (
            <AdminMessage title="Admin sign-in">
                <button type="button" className="btn btn--primary" onClick={signIn}>Sign in with Google</button>
            </AdminMessage>
        )
    }
    if (!isAdmin) {
        return (
            <AdminMessage title="This account isn't an admin">
                <p>To make it one, open Firestore in the Firebase console and add a document to the <code>admins</code> collection with this document ID, then reload:</p>
                <p><code className="admin__uid">{user.uid}</code></p>
            </AdminMessage>
        )
    }
    return children
}

export default AdminGate
