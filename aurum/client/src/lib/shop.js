/* The shop's own details. The phone line stays hidden until there is a real number here, such as '+961 71 234 567'. */
export const PHONE = '';
export const EMAIL = 'hello@aurum.com';
export const phoneLink = `tel:${PHONE.replace(/[^+\d]/g, '')}`;
