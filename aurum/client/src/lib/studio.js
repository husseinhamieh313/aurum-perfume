/* The studio set: perfumes with a cutout in public/bottles, all under the same light, upright, on one floor.
   Each has the colour of its own glass for the wall behind it. A perfume that is not listed shows its photograph. */
const SET = {
  althair: [52, 0.095, 0.121], 'armani-code': [258, 0.028, 0.045], coro: [17, 0.095, 0.141], delina: [18, 0.064, 0.082],
  'dior-homme-intense': [66, 0.075, 0.1], sauvage: [245, 0.069, 0.079], 'sauvage-elixir': [255, 0.076, 0.088], 'erba-pura': [195, 0.05, 0.075],
  fahrenheit: [39, 0.095, 0.142], 'hypnotic-poison': [24, 0.095, 0.15], jadore: [62, 0.079, 0.1], layton: [268, 0.055, 0.08],
  'miss-dior': [5, 0.05, 0.07], naxos: [72, 0.08, 0.125], valaya: [110, 0.018, 0.028],
};
/* Other ways a perfume's name may be written, in lower case without accents or punctuation. */
const ALSO = { 'homme intense': 'dior-homme-intense', 'poison girl': 'hypnotic-poison' };
const plain = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/* { src, deep, glow } or null. */
export function studioOf(product) {
  const name = plain(product?.name);
  const file = ALSO[name] || name.replace(/ /g, '-');
  if (!Object.hasOwn(SET, file)) return null;
  const [hue, low, high] = SET[file];
  return { src: `${import.meta.env.BASE_URL}bottles/${file}.webp`, deep: `oklch(27% ${low} ${hue})`, glow: `oklch(66% ${high} ${hue})` };
}
