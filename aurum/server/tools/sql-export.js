/* Reads the rows out of a phpMyAdmin or MySQL Workbench export. Only the data is used: the tables themselves come from
   database/schema.sql, because Postgres cannot run the MySQL way of writing them. */
const ESCAPES = { n: '\n', r: '\r', t: '\t', b: '\b', 0: '\0', Z: '\x1a' };

function readExport(sql) {
  let i = 0;
  const tables = {}; // name -> [{ column: value }]
  // Workbench leaves the column names out of its INSERT lines, so they are read from the tables it writes above them.
  const layout = {};
  for (const [, table, body] of sql.matchAll(/^CREATE TABLE (?:IF NOT EXISTS )?`([^`]+)` \(\r?\n([\s\S]*?)^\)/gm)) {
    layout[table] = [...body.matchAll(/^\s*`([^`]+)`/gm)].map(m => m[1]);
  }

  const fail = what => { throw new Error(`The export could not be read near line ${sql.slice(0, i).split('\n').length}: ${what}`); };
  const skip = () => {
    for (;;) {
      while (/\s/.test(sql[i] || '')) i++;
      if (sql[i] === '#' || /^--(\s|$)/.test(sql.substr(i, 3))) { const e = sql.indexOf('\n', i); i = e < 0 ? sql.length : e + 1; }
      else if (sql.startsWith('/*', i)) { const e = sql.indexOf('*/', i); i = e < 0 ? sql.length : e + 2; }
      else return;
    }
  };
  const quoted = q => { // sql[i] is the opening quote
    let out = '', from = ++i;
    for (;;) {
      const c = sql[i];
      if (c === undefined) fail('a quote never closes. The file may be cut short, so export it again.');
      if (c === '\\' && q !== '`') { out += sql.slice(from, i) + (ESCAPES[sql[i + 1]] ?? sql[i + 1]); from = i += 2; }
      else if (c === q && sql[i + 1] === q) { out += sql.slice(from, i + 1); from = i += 2; }
      else if (c === q) { out += sql.slice(from, i++); return out; }
      else i++;
    }
  };
  const word = () => { const m = /[\w$.+-]+/y; m.lastIndex = i; const w = m.exec(sql)?.[0]; if (w) i += w.length; return w; };
  const name = () => { skip(); return sql[i] === '`' ? quoted('`') : word(); };
  const take = c => { skip(); if (sql[i] !== c) return false; i++; return true; };
  const value = () => {
    skip();
    if (sql[i] === "'" || sql[i] === '"') return quoted(sql[i]);
    const w = word();
    if (/^_(binary|utf8mb[34]|utf8|latin1)$/i.test(w)) return value();
    if (w === undefined) fail('a value is missing.');
    if (/^null$/i.test(w)) return null;
    if (/^0x[0-9a-f]*$/i.test(w)) return Buffer.from(w.slice(2), 'hex').toString('utf8');
    if (/^[+-]?[\d.]+(e[+-]?\d+)?$/i.test(w)) return w;
    return fail(`"${w}" is not a plain value.`);
  };

  while (skip(), i < sql.length) {
    if (/^(insert|replace)\s/i.test(sql.substr(i, 8))) {
      let w;
      do w = word()?.toLowerCase(), skip(); while (w && w !== 'into');
      if (!w) fail('an INSERT line is not in the expected form.');
      let table = name();
      if (take('.')) table = name();
      let columns = [];
      if (take('(')) {
        do columns.push(name()); while (take(','));
        if (!take(')')) fail('the column names are not in the expected form.');
      } else columns = layout[table] || fail(`the column names of ${table} are missing. Export the structure together with the data.`);
      skip();
      if (word()?.toLowerCase() !== 'values') fail('VALUES was expected.');
      const rows = (tables[table] ??= []);
      do {
        if (!take('(')) fail('a row was expected.');
        const row = {};
        columns.forEach((c, n) => { if (n && !take(',')) fail('a row has too few values.'); row[c] = value(); });
        if (!take(')')) fail('a row has too many values.');
        rows.push(row);
      } while (take(','));
      if (!take(';')) fail('the end of an INSERT was expected.');
    } else { // any other statement: go past it
      while (i < sql.length && sql[i] !== ';') {
        if (sql[i] === "'" || sql[i] === '"' || sql[i] === '`') quoted(sql[i]);
        else { const at = i; skip(); if (i === at) i++; }
      }
      i++;
    }
  }
  return tables;
}

module.exports = { readExport };
