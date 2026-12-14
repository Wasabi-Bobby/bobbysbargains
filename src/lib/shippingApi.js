import { signInAnonymously } from 'firebase/auth'
import { httpsCallable } from 'firebase/functions'
import { auth, functions, isFirebaseConfigured } from './firebase'

/**
 * Asks the server for USPS prices to a ZIP code.
 * Returns { from, options: [{ service, price }], usedDefaultBox, cached }.
 */
export async function getShippingQuote(itemId, zip) {
    if (!isFirebaseConfigured) throw new Error("the site isn't connected to the database yet")
    // Same hidden visitor sign-in the question form uses; lets the server limit quotes per visitor
    if (!auth.currentUser) await signInAnonymously(auth)
    const quote = httpsCallable(functions, 'quoteShipping')
    const result = await quote({ itemId, zip })
    return result.data
}
