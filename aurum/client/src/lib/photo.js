/* Reads a chosen photo for the shop. Phone photos are several megabytes; 1600 px on the long side is as large
   as any page shows them, so larger ones are redrawn before they are saved.
   Vercel refuses a request over 4.5 MB, and one save can carry five photos, so each must stay under LIMIT. */
const LONGEST = 1600;
const LIMIT = 800_000; // characters of the saved data URL

const asIs = file => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result); r.onerror = rej;
  r.readAsDataURL(file);
});

function draw(photo, longest) {
  const scale = Math.min(1, longest / Math.max(photo.width, photo.height));
  const c = document.createElement('canvas');
  c.width = Math.round(photo.width * scale); c.height = Math.round(photo.height * scale);
  const g = c.getContext('2d');
  g.drawImage(photo, 0, 0, c.width, c.height);
  return [c, g];
}

function isClear([c, g]) {
  const { data } = g.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

export async function readPhoto(file) {
  let photo;
  try { photo = await createImageBitmap(file); }
  catch { throw new Error(`"${file.name}" could not be read as a photo. Save it as JPG or PNG and try again.`); }

  if (Math.max(photo.width, photo.height) <= LONGEST) {
    const whole = await asIs(file);
    if (whole.length <= LIMIT) return whole;
  }
  let small;
  for (const longest of [LONGEST, 1200, 900, 600]) {
    const drawn = draw(photo, longest);
    small = drawn[0].toDataURL('image/webp', 0.86);
    // Safari cannot write WebP and hands back a PNG. JPEG is far smaller, but has no transparency.
    if (!small.startsWith('data:image/webp') && !isClear(drawn)) small = drawn[0].toDataURL('image/jpeg', 0.86);
    if (small.length <= LIMIT) return small;
  }
  throw new Error(`"${file.name}" is too large. Save a smaller copy and try again.`);
}
