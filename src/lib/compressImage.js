/**
 * Shrinks a photo before upload. Phone photos are often 4-8 MB; a 1600px JPEG
 * is usually 200-400 KB and looks the same in a product grid.
 */
export async function compressImage(file, maxSize = 1600, quality = 0.82) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))

    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()

    return new Promise((resolve, reject) => {
        canvas.toBlob(
            (blob) => (blob ? resolve(blob) : reject(new Error(`Couldn't process ${file.name}`))),
            'image/jpeg',
            quality
        )
    })
}
