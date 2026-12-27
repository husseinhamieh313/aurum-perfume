/* Reads a chosen photo for the shop. Phone photos are several megabytes; 1600 px on the long side is as large
   as any page shows them, so larger ones are redrawn before they are saved. */
const LONGEST = 1600;

const asIs = file => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result); r.onerror = rej;
  r.readAsDataURL(file);
});

export async function readPhoto(file) {
  try {
    const photo = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST / Math.max(photo.width, photo.height));
    if (scale === 1 && file.size < 400_000) return asIs(file);
    const c = document.createElement('canvas');
    c.width = Math.round(photo.width * scale); c.height = Math.round(photo.height * scale);
    c.getContext('2d').drawImage(photo, 0, 0, c.width, c.height);
    // WebP keeps transparency; browsers that cannot write it hand back a PNG, and then the smaller file wins.
    const small = c.toDataURL('image/webp', 0.86), whole = await asIs(file);
    return small.length < whole.length ? small : whole;
  } catch { return asIs(file); }
}
