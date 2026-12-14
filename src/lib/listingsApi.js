import { collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from './firebase'
import { compressImage } from './compressImage'
import { DEFAULT_LOCATION, getLocation } from './config'

/** Lowercase words from the title + category, for simple search later */
export function makeKeywords(title, category) {
    const words = `${title} ${category}`.toLowerCase().split(/[^a-z0-9]+/)
    return [...new Set(words.filter((w) => w.length > 1))]
}

const toNumberOrNull = (value) => (value === '' || value == null ? null : Number(value))

/** Box size is only saved when all three sides are filled in */
function toBox(fields) {
    const sides = [fields.lengthIn, fields.widthIn, fields.heightIn].map(toNumberOrNull)
    if (sides.some((n) => n == null || !(n > 0))) return null
    const [lengthIn, widthIn, heightIn] = sides
    return { lengthIn, widthIn, heightIn }
}

/** The editable fields, cleaned up the same way for create and edit */
function itemFields(fields) {
    return {
        title: fields.title.trim(),
        category: fields.category,
        condition: fields.condition,
        price: Number(fields.price),
        wasPrice: toNumberOrNull(fields.wasPrice),
        description: fields.description.trim(),
        weightLb: toNumberOrNull(fields.weightLb),
        box: toBox(fields),
        pickupOnly: Boolean(fields.pickupOnly),
        mediaMail: Boolean(fields.mediaMail),
        location: getLocation(fields.location) ? fields.location : DEFAULT_LOCATION,
        keywords: makeKeywords(fields.title, fields.category),
    }
}

/**
 * photos: [{ url, file? }] in display order.
 * Photos with a `file` are new: they're compressed and uploaded. Existing ones keep their URL.
 */
async function resolvePhotos(itemId, photos, onProgress) {
    const total = photos.filter((p) => p.file).length
    let done = 0
    onProgress?.(done, total)

    return Promise.all(
        photos.map(async (photo) => {
            if (!photo.file) return photo.url
            const blob = await compressImage(photo.file)
            const imageRef = ref(storage, `items/${itemId}/${crypto.randomUUID()}.jpg`)
            await uploadBytes(imageRef, blob, { contentType: 'image/jpeg' })
            done += 1
            onProgress?.(done, total)
            return getDownloadURL(imageRef)
        })
    )
}

/** Best effort: a photo that's already gone shouldn't block saving */
async function deletePhotos(urls) {
    await Promise.allSettled(urls.map((url) => deleteObject(ref(storage, url))))
}

export async function createListing(fields, photos, onProgress) {
    const itemRef = doc(collection(db, 'items'))
    const images = await resolvePhotos(itemRef.id, photos, onProgress)

    await setDoc(itemRef, {
        ...itemFields(fields),
        image: images[0] ?? '',
        images,
        status: 'available',
        reservedBy: null,
        reservedUntil: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    })

    return itemRef.id
}

export async function updateListing(item, fields, photos, onProgress) {
    const images = await resolvePhotos(item.id, photos, onProgress)

    await updateDoc(doc(db, 'items', item.id), {
        ...itemFields(fields),
        image: images[0] ?? '',
        images,
        updatedAt: serverTimestamp(),
    })

    const removed = (item.images ?? []).filter((url) => !images.includes(url))
    await deletePhotos(removed)
}

/** 'available' or 'sold' — e.g. when something sells in person */
export function setItemStatus(id, status) {
    return updateDoc(doc(db, 'items', id), {
        status,
        reservedBy: null,
        reservedUntil: null,
        soldAt: status === 'sold' ? serverTimestamp() : null,
        updatedAt: serverTimestamp(),
    })
}

export async function deleteListing(item) {
    await deleteDoc(doc(db, 'items', item.id))
    await deletePhotos(item.images ?? [])
}

/**
 * Change an item's price. Marking it down keeps the old price as "was price",
 * so the "Price drop" badge shows automatically. Raising it back clears that.
 */
export function changePrice(item, newPrice) {
    const price = Number(newPrice)
    let wasPrice = item.wasPrice ?? null
    if (price < item.price) wasPrice = Math.max(wasPrice ?? 0, item.price)
    if (wasPrice != null && price >= wasPrice) wasPrice = null

    return updateDoc(doc(db, 'items', item.id), { price, wasPrice, updatedAt: serverTimestamp() })
}

/* =====================
   DRAFTS
   Drafts live in their own "drafts" collection that only admins can read,
   so half-finished items never show on the site. Publishing moves a draft
   into "items" with the same ID (its photos are already stored under that ID).
   ===================== */

/** Like itemFields, but nothing is required yet */
function draftFields(fields) {
    return {
        ...itemFields({ ...fields, title: fields.title ?? '', description: fields.description ?? '' }),
        price: toNumberOrNull(fields.price),
    }
}

export async function createDraft(fields, photos, onProgress) {
    const draftRef = doc(collection(db, 'drafts'))
    const images = await resolvePhotos(draftRef.id, photos, onProgress)

    await setDoc(draftRef, {
        ...draftFields(fields),
        image: images[0] ?? '',
        images,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    })
    return draftRef.id
}

export async function updateDraft(draft, fields, photos, onProgress) {
    const images = await resolvePhotos(draft.id, photos, onProgress)

    await updateDoc(doc(db, 'drafts', draft.id), {
        ...draftFields(fields),
        image: images[0] ?? '',
        images,
        updatedAt: serverTimestamp(),
    })

    const removed = (draft.images ?? []).filter((url) => !images.includes(url))
    await deletePhotos(removed)
}

/** Saves the draft's latest changes as a live item and removes the draft, in one step */
export async function publishDraft(draft, fields, photos, onProgress) {
    const images = await resolvePhotos(draft.id, photos, onProgress)

    const batch = writeBatch(db)
    batch.set(doc(db, 'items', draft.id), {
        ...itemFields(fields),
        image: images[0] ?? '',
        images,
        status: 'available',
        reservedBy: null,
        reservedUntil: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    })
    batch.delete(doc(db, 'drafts', draft.id))
    await batch.commit()

    const removed = (draft.images ?? []).filter((url) => !images.includes(url))
    await deletePhotos(removed)
}

export async function deleteDraft(draft) {
    await deleteDoc(doc(db, 'drafts', draft.id))
    await deletePhotos(draft.images ?? [])
}

/**
 * One draft per photo, uploaded one at a time (kinder to phone memory and cell data).
 * onProgress(done, total) after each one.
 */
export async function createDraftsFromPhotos(files, defaults, onProgress) {
    let done = 0
    onProgress?.(done, files.length)
    for (const file of files) {
        await createDraft(
            { title: '', price: '', description: '', ...defaults },
            [{ file }]
        )
        done += 1
        onProgress?.(done, files.length)
    }
}
