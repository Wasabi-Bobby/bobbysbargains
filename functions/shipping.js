/**
 * USPS shipping estimates for the "Estimate shipping" box on item pages.
 *
 * Privacy: the exact ship-from ZIP codes live only here on the server
 * (functions/.env.<project>, gitignored) and are never sent to the browser.
 *
 * Cost control: USPS allows about 60 price lookups an hour on a new account, so
 *  - each item + ZIP answer is remembered for 24 hours (repeat checks are free),
 *  - each visitor gets a few checks an hour,
 *  - the whole site stays under the USPS hourly limit.
 */
import { createHash } from 'node:crypto'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineSecret, defineString } from 'firebase-functions/params'
import { logger } from 'firebase-functions'
import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'

if (getApps().length === 0) initializeApp()
const db = getFirestore()

// From the USPS Developer Portal app ("Consumer Key" and "Consumer Secret"):
//   firebase functions:secrets:set USPS_CLIENT_ID
//   firebase functions:secrets:set USPS_CLIENT_SECRET
const uspsClientId = defineSecret('USPS_CLIENT_ID')
const uspsClientSecret = defineSecret('USPS_CLIENT_SECRET')

// Asked on first deploy; kept private on the server
const originZipFL = defineString('ORIGIN_ZIP_FL', {
    description: 'ZIP code you ship Florida items from (kept private, never shown on the site)',
})
const originZipTX = defineString('ORIGIN_ZIP_TX', {
    description: 'ZIP code you ship Texas items from (kept private, never shown on the site)',
})

const USPS_BASE = 'https://apis.usps.com'
const PER_VISITOR_PER_HOUR = 8 // quotes per visitor per hour
const USPS_CALLS_PER_HOUR = 50 // stay under USPS's default 60/hour
const CACHE_HOURS = 24
const DEFAULT_BOX = { lengthIn: 12, widthIn: 9, heightIn: 4 } // used when a listing has no box size

// Must match LOCATIONS in src/lib/config.js
const PLACES = {
    fl: { label: 'Hillsborough County, FL', zip: () => originZipFL.value() },
    tx: { label: 'Dallas–Fort Worth, TX', zip: () => originZipTX.value() },
}

// Which USPS services to price, and what to call them on the site
const SERVICES = [
    { mailClass: 'USPS_GROUND_ADVANTAGE', name: 'USPS Ground Advantage' },
    { mailClass: 'PRIORITY_MAIL', name: 'USPS Priority Mail' },
    { mailClass: 'MEDIA_MAIL', name: 'USPS Media Mail', mediaOnly: true },
]

/** Same rules as the site: 5-digit ZIP (or ZIP+4) in the contiguous US */
function cleanZip(value) {
    const zip = String(value ?? '').trim()
    if (!/^\d{5}(-\d{4})?$/.test(zip)) return null
    const p = Number(zip.slice(0, 3))
    const outside = p < 5 || (p >= 6 && p <= 9) || (p >= 90 && p <= 98) || p === 340 ||
        (p >= 962 && p <= 966) || p === 967 || p === 968 || p === 969 || p >= 995
    return outside ? 'outside' : zip.slice(0, 5)
}

/* ---------- USPS sign-in token, reused until it expires ---------- */
let cachedToken = null // { value, expiresAt }

async function getUspsToken() {
    if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value
    const res = await fetch(`${USPS_BASE}/oauth2/v3/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            grant_type: 'client_credentials',
            client_id: uspsClientId.value(),
            client_secret: uspsClientSecret.value(),
        }),
    })
    if (!res.ok) {
        logger.error('USPS sign-in failed', { status: res.status, body: (await res.text()).slice(0, 500) })
        throw new HttpsError('unavailable', 'Shipping estimates are unavailable right now.')
    }
    const data = await res.json()
    cachedToken = { value: data.access_token, expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000 }
    return cachedToken.value
}

/** Today's date in Eastern time, as USPS wants it (YYYY-MM-DD) */
function mailingDate() {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date())
}

async function priceOne(token, service, pkg) {
    const res = await fetch(`${USPS_BASE}/prices/v3/base-rates/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
            originZIPCode: pkg.from,
            destinationZIPCode: pkg.to,
            weight: pkg.weightLb,
            length: pkg.box.lengthIn,
            width: pkg.box.widthIn,
            height: pkg.box.heightIn,
            mailClass: service.mailClass,
            processingCategory: 'MACHINABLE',
            destinationEntryFacilityType: 'NONE',
            rateIndicator: 'SP',
            priceType: 'RETAIL',
            mailingDate: mailingDate(),
        }),
    })
    if (!res.ok) {
        // One service failing (e.g. too big for it) shouldn't hide the others
        logger.warn('USPS price lookup failed', {
            mailClass: service.mailClass, status: res.status, body: (await res.text()).slice(0, 500),
        })
        return null
    }
    const data = await res.json()
    const price = Number(data.totalBasePrice ?? data.rates?.[0]?.price)
    if (!Number.isFinite(price) || price <= 0) return null
    return { service: service.name, price: Math.round(price * 100) / 100 }
}

/* ---------- Limits ---------- */
async function takeAllowance(visitorKey, uspsCalls) {
    const hour = new Date().toISOString().slice(0, 13) // e.g. 2026-12-14T05
    const ref = db.doc(`quoteLimits/${hour}`)
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        const data = snap.exists ? snap.data() : { uspsCalls: 0, visitors: {} }
        const mine = data.visitors?.[visitorKey] ?? 0
        if (mine >= PER_VISITOR_PER_HOUR) return 'visitor'
        if ((data.uspsCalls ?? 0) + uspsCalls > USPS_CALLS_PER_HOUR) return 'site'
        tx.set(ref, {
            uspsCalls: (data.uspsCalls ?? 0) + uspsCalls,
            visitors: { ...data.visitors, [visitorKey]: mine + 1 },
            updatedAt: FieldValue.serverTimestamp(),
            // Lets a Firestore TTL policy delete old counters automatically
            expireAt: new Date(Date.now() + 2 * 3_600_000),
        })
        return null
    })
}

const toMillis = (v) => (v && typeof v.toMillis === 'function' ? v.toMillis() : 0)

/**
 * Called from the item page: quoteShipping({ itemId, zip })
 * Returns { from, options: [{ service, price }], usedDefaultBox, cached }
 */
export const quoteShipping = onCall(
    {
        secrets: [uspsClientId, uspsClientSecret],
        maxInstances: 3,
        timeoutSeconds: 20,
        // Turn this on once App Check is set up (see the reminder card in the app)
        enforceAppCheck: false,
    },
    async (request) => {
        // Visitors get a hidden anonymous sign-in (like the question form), which gives
        // each one an ID to count quotes against. IP addresses behind Google's servers
        // aren't reliable for this.
        if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Please reload the page and try again.')

        const itemId = String(request.data?.itemId ?? '')
        if (!/^[A-Za-z0-9_-]{1,64}$/.test(itemId)) {
            throw new HttpsError('invalid-argument', 'Unknown item.')
        }
        const zip = cleanZip(request.data?.zip)
        if (!zip) throw new HttpsError('invalid-argument', 'Enter a 5-digit ZIP code.')
        if (zip === 'outside') {
            throw new HttpsError('invalid-argument',
                'We only ship within the contiguous US (lower 48 states and D.C.).')
        }

        const itemSnap = await db.doc(`items/${itemId}`).get()
        if (!itemSnap.exists) throw new HttpsError('not-found', 'Unknown item.')
        const item = itemSnap.data()
        if (item.status === 'sold') throw new HttpsError('failed-precondition', 'This item has sold.')
        if (item.pickupOnly) throw new HttpsError('failed-precondition', 'This item is local pickup only.')
        const weightLb = Number(item.weightLb)
        if (!(weightLb > 0)) {
            throw new HttpsError('failed-precondition', 'No shipping weight yet. Ask us for a quote below.')
        }
        const place = PLACES[item.location] ?? PLACES.fl
        const from = place.zip()
        if (!/^\d{5}$/.test(from)) {
            logger.error('Origin ZIP not set for', item.location)
            throw new HttpsError('unavailable', 'Shipping estimates are unavailable right now.')
        }

        // Remembered answer for this item + ZIP?
        const cacheRef = db.doc(`shippingQuotes/${itemId}_${zip}`)
        const cached = await cacheRef.get()
        if (cached.exists) {
            const c = cached.data()
            const fresh = Date.now() - toMillis(c.createdAt) < CACHE_HOURS * 3_600_000
            if (fresh && c.itemUpdatedAt === toMillis(item.updatedAt)) {
                return { from: place.label, options: c.options, usedDefaultBox: c.usedDefaultBox, cached: true }
            }
        }

        const services = SERVICES.filter((s) => !s.mediaOnly || item.mediaMail === true)

        // Who's asking (a one-way hash of their visitor ID)
        const visitorKey = createHash('sha256').update(`bb-quotes:${request.auth.uid}`).digest('hex').slice(0, 16)
        const blocked = await takeAllowance(visitorKey, services.length)
        if (blocked === 'visitor') {
            throw new HttpsError('resource-exhausted', "You've checked a lot of quotes. Try again in an hour, or ask us below.")
        }
        if (blocked === 'site') {
            throw new HttpsError('resource-exhausted', 'Lots of people are checking right now. Try again later, or ask us below.')
        }

        const hasBox = item.box && item.box.lengthIn > 0 && item.box.widthIn > 0 && item.box.heightIn > 0
        const pkg = { from, to: zip, weightLb, box: hasBox ? item.box : DEFAULT_BOX }

        const token = await getUspsToken()
        const results = await Promise.all(services.map((s) => priceOne(token, s, pkg)))
        const options = results.filter(Boolean).sort((a, b) => a.price - b.price)
        if (options.length === 0) {
            throw new HttpsError('unavailable', "We couldn't get a USPS price for this one. Ask us below and we'll quote it.")
        }

        await cacheRef.set({
            options,
            usedDefaultBox: !hasBox,
            itemUpdatedAt: toMillis(item.updatedAt),
            createdAt: FieldValue.serverTimestamp(),
            expireAt: new Date(Date.now() + 2 * 86_400_000),
        })

        return { from: place.label, options, usedDefaultBox: !hasBox, cached: false }
    }
)
