import { collection, deleteDoc, doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { db, storage } from './firebase'
import { compressImage } from './compressImage'

/** Lowercase words from the title + category, for simple search later */
export function makeKeywords(title, category) {
    const words = `${title} ${category}`.toLowerCase().split(/[^a-z0-9]+/)
    return [...new Set(words.filter((w) => w.length > 1))]
}

const toNumberOrNull = (value) => (value === '' || value == null ? null : Number(value))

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
        pickupOnly: Boolean(fields.pickupOnly),
        keywords: makeKeywords(fields.title, fields.category),
    }
}

/**
 * photos: [{ url, file? }] in display order.
 * Photos with a `file` are new: they're compressed and uploaded. Existing ones keep their URL.
 */
async function resolvePhotos(itemId, photos) {
    return Promise.all(
        photos.map(async (photo) => {
            if (!photo.file) return photo.url
            const blob = await compressImage(photo.file)
            const imageRef = ref(storage, `items/${itemId}/${crypto.randomUUID()}.jpg`)
            await uploadBytes(imageRef, blob, { contentType: 'image/jpeg' })
            return getDownloadURL(imageRef)
        })
    )
}

/** Best effort: a photo that's already gone shouldn't block saving */
async function deletePhotos(urls) {
    await Promise.allSettled(urls.map((url) => deleteObject(ref(storage, url))))
}

export async function createListing(fields, photos) {
    const itemRef = doc(collection(db, 'items'))
    const images = await resolvePhotos(itemRef.id, photos)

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

export async function updateListing(item, fields, photos) {
    const images = await resolvePhotos(item.id, photos)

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
