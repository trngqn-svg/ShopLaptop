const SIDE = 256
const MAX_BYTES = 65536 // docs/api/profile.md

// Crops the middle square of an image file and returns it as a small JPEG data URL.
export async function toAvatarDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('We can’t read that file. Choose a picture, such as a JPG or PNG.')
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIDE
  const context = canvas.getContext('2d')!
  context.fillStyle = 'white' // JPEG has no transparency
  context.fillRect(0, 0, SIDE, SIDE)
  context.imageSmoothingQuality = 'high'
  const crop = Math.min(bitmap.width, bitmap.height)
  context.drawImage(bitmap, (bitmap.width - crop) / 2, (bitmap.height - crop) / 2, crop, crop, 0, 0, SIDE, SIDE)
  bitmap.close()

  // Very detailed pictures need more compression to fit.
  for (const quality of [0.85, 0.6, 0.3]) {
    const url = canvas.toDataURL('image/jpeg', quality)
    if (atob(url.slice(url.indexOf(',') + 1)).length <= MAX_BYTES) return url
  }
  throw new Error('That picture is too detailed. Please choose another one.')
}
