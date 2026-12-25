// Getting files to the server quickly: phone photos are made smaller before they leave the device, and the real progress is reported.

const MAX_SIDE = 2400, SMALL = 500 * 1024;
const cache = new WeakMap<File, Promise<File>>();

// A photo from a phone is 3 to 8 MB; at 2400 px it still reads well and is usually under 1 MB.
// Anything else (PDF, GIF, a small picture, a picture the browser can't open) is sent as it is.
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size <= SMALL) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const type = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp';   // webp keeps see-through areas
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.82));
    if (!blob || blob.type !== type || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + (type === 'image/jpeg' ? '.jpg' : '.webp'), { type });
  } catch { return file; }
}

// Called when a file is picked, so the work is done by the time the person presses Send; sending asks again and gets the same result.
export function prepare(file: File): Promise<File> {
  let p = cache.get(file);
  if (!p) { p = shrink(file); cache.set(file, p); }
  return p;
}

export type Progress = (sent: number) => void;   // 0 to 1

export function xhr(method: string, url: string, headers: Record<string, string>, body: XMLHttpRequestBodyInit, onProgress?: Progress): Promise<{ status: number; text: string }> {
  return new Promise((ok, fail) => {
    const x = new XMLHttpRequest(); x.open(method, url);
    Object.entries(headers).forEach(([k, v]) => x.setRequestHeader(k, v));
    if (onProgress) { x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); }; x.upload.onload = () => onProgress(1); }
    x.onload = () => ok({ status: x.status, text: x.responseText });
    x.onerror = () => fail(new Error('network'));
    x.send(body);
  });
}
