/* Postgres refuses to compare a number with "abc". An address like that simply has nothing behind it. */
module.exports = (req, res, next, id) => (/^\d{1,9}$/.test(id) ? next() : res.status(404).json({ error: 'Not found' }));
