// Match the backend's orientation-aware portrait check before uploading.
export async function validCover(file?: File | null, featured = false) {
  if (!file) return true;
  if (file.size > 5 * 1024 * 1024) return false;
  try {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const ratio = featured ? image.width * 9 === image.height * 16 : image.width * 16 === image.height * 9;
    const valid = ratio && image.width * image.height <= 25000000;
    image.close();
    return valid;
  } catch {
    return false;
  }
}

// Import external covers through the same validated file endpoint.
export async function importCover(url: string) {
  const source = new URL(url);
  if (source.username || source.password ||
    (source.protocol !== 'https:' && !(import.meta.env.DEV && source.protocol === 'http:'))) throw new Error();
  const response = await fetch(source, { redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
  if (!response.ok || Number(response.headers.get('Content-Length')) > 5 * 1024 * 1024) throw new Error();
  const blob = await response.blob();
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) throw new Error();
  const file = new File([blob], 'cover', { type: blob.type });
  if (!await validCover(file)) throw new Error();
  return file;
}
