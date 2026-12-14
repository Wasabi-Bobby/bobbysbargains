import { signInAnonymously } from 'firebase/auth'
import { collection, deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore'
import { auth, db, isFirebaseConfigured } from './firebase'

/**
 * Saves a question about an item. Visitors don't need an account: they get a
 * hidden anonymous one, which lets the security rules limit each visitor to
 * one message per minute (see firestore.rules → rateLimits).
 */
export async function sendInquiry({ item, name, email, phone, zip, message }) {
    if (!isFirebaseConfigured) {
        throw new Error("the site isn't connected to the database yet")
    }

    const user = auth.currentUser ?? (await signInAnonymously(auth)).user
    const batch = writeBatch(db)

    batch.set(doc(collection(db, 'inquiries')), {
        itemId: item?.id ?? null,
        itemTitle: item?.title ?? null,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        zip: zip.trim(),
        message: message.trim(),
        uid: user.uid,
        status: 'new',
        createdAt: serverTimestamp(),
    })
    // Written in the same batch so the rules can check the time since the last message
    batch.set(doc(db, 'rateLimits', user.uid), { lastInquiry: serverTimestamp() })

    await batch.commit()
}

export function setInquiryStatus(id, status) {
    return updateDoc(doc(db, 'inquiries', id), { status })
}

/** Removes a message (and the customer's contact details in it) for good */
export function deleteInquiry(id) {
    return deleteDoc(doc(db, 'inquiries', id))
}
