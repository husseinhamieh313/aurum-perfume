/* The shop's own details. The phone line stays hidden until there is a real number here, such as '+961 71 234 567'. */
export const PHONE = '';
export const EMAIL = 'husseinhamieh601@gmail.com';
export const GITHUB = 'https://github.com/husseinhamieh313';
/* From web3forms.com, which emails each contact message to the address the key was made for. It is meant to be public.
   While it is empty, messages only arrive in the admin's Messages page. */
export const MAIL_KEY = '';
export const phoneLink = `tel:${PHONE.replace(/[^+\d]/g, '')}`;
