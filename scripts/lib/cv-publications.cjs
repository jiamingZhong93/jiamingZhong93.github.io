'use strict';

// A dependency-free reader for Google Scholar's BibTeX export. The source file
// stays untouched: formatting, grouping and contribution annotations live here.
const fs = require('node:fs');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const GROUPS = [
  ['journal', 'Journal Articles'], ['conference', 'Conference Papers'],
  ['preprint', 'Preprints'], ['patent', 'Patents'],
  ['thesis', 'Theses'], ['other', 'Other Publications']
];

function parseBibTeX(source) {
  source = source.replace(/^\uFEFF/, '');
  let pos = 0;
  const entries = [], definitions = new Map(MONTHS.map(month => [month.slice(0, 3).toLowerCase(), [{ text: month }]]));
  const fail = message => { throw new Error(`BibTeX: ${message} near character ${pos}.`); };
  function skip() {
    while (pos < source.length) {
      if (/\s/.test(source[pos])) pos++;
      else if (source[pos] === '%') { while (pos < source.length && source[pos] !== '\n') pos++; }
      else break;
    }
  }
  function name() {
    skip();
    const start = pos;
    while (pos < source.length && /[\w:./+\-]/.test(source[pos])) pos++;
    if (pos === start) fail('expected identifier');
    return source.slice(start, pos);
  }
  function enclosed(open, close) {
    if (source[pos++] !== open) fail(`expected ${open}`);
    const start = pos;
    let depth = 0;
    while (pos < source.length) {
      const char = source[pos];
      if (char === '\\') { pos += 2; continue; }
      if (open === '{') {
        if (char === '{') depth++;
        if (char === '}') { if (depth === 0) return source.slice(start, pos++); depth--; }
      } else {
        if (char === '{') depth++;
        if (char === '}') depth--;
        if (char === close && depth === 0) return source.slice(start, pos++);
      }
      pos++;
    }
    fail(`unterminated ${open}`);
  }
  function value(close) {
    const parts = [];
    do {
      skip();
      if (source[pos] === '{') parts.push({ text: enclosed('{', '}') });
      else if (source[pos] === '"') parts.push({ text: enclosed('"', '"') });
      else {
        const start = pos;
        while (pos < source.length && !/[\s,#]/.test(source[pos]) && source[pos] !== close) pos++;
        const token = source.slice(start, pos);
        if (!token) fail('empty field value');
        parts.push(/^\d+$/.test(token) ? { text: token } : { macro: token.toLowerCase() });
      }
      skip();
      if (source[pos] !== '#') break;
      pos++;
    } while (pos < source.length);
    return parts;
  }
  while (pos < source.length) {
    skip();
    if (pos >= source.length) break;
    if (source[pos] !== '@') { pos++; continue; }
    pos++;
    const entryType = name().toLowerCase();
    skip();
    const open = source[pos++], close = open === '{' ? '}' : ')';
    if (open !== '{' && open !== '(') fail('expected entry opening brace');
    if (entryType === 'comment') {
      let depth = 1;
      while (pos < source.length && depth) {
        if (source[pos] === '\\') { pos += 2; continue; }
        if (source[pos] === open) depth++;
        if (source[pos] === close) depth--;
        pos++;
      }
      if (depth) fail('unterminated comment');
      continue;
    }
    if (entryType === 'preamble') {
      value(close); skip(); if (source[pos] === ',') { pos++; skip(); }
      if (source[pos++] !== close) fail('unterminated preamble');
      continue;
    }
    const entry = { entryType, key: '', fields: {} };
    if (entryType !== 'string') {
      entry.key = name(); skip();
      if (source[pos] === close) { pos++; entries.push(entry); continue; }
      if (source[pos++] !== ',') fail('expected comma after citation key');
    }
    while (pos < source.length) {
      skip();
      if (source[pos] === close) { pos++; break; }
      const field = name().toLowerCase(); skip();
      if (source[pos++] !== '=') fail(`expected = after ${field}`);
      const parts = value(close);
      if (entryType === 'string') definitions.set(field, parts);
      else entry.fields[field] = parts;
      skip();
      if (source[pos] === ',') pos++;
      else if (source[pos] !== close) fail('expected comma or entry closing brace');
    }
    if (source[pos - 1] !== close) fail('unterminated entry');
    if (entryType !== 'string') entries.push(entry);
  }
  function resolve(parts, seen = new Set()) {
    return parts.map(part => {
      if ('text' in part) return part.text;
      if (!definitions.has(part.macro)) throw new Error(`BibTeX: undefined string macro ${part.macro}.`);
      if (seen.has(part.macro)) throw new Error(`BibTeX: circular string macro ${part.macro}.`);
      return resolve(definitions.get(part.macro), new Set([...seen, part.macro]));
    }).join('');
  }
  return entries.map(entry => ({ ...entry, fields: Object.fromEntries(Object.entries(entry.fields).map(([key, parts]) => [key, resolve(parts)])) }));
}

function decodeLatex(value = '') {
  const accents = { "'": '\u0301', '`': '\u0300', '"': '\u0308', '^': '\u0302', '~': '\u0303', '=': '\u0304', '.': '\u0307', u: '\u0306', v: '\u030c', H: '\u030b', c: '\u0327', k: '\u0328', r: '\u030a', b: '\u0331', d: '\u0323' };
  const letters = { ae: 'æ', AE: 'Æ', oe: 'œ', OE: 'Œ', aa: 'å', AA: 'Å', o: 'ø', O: 'Ø', l: 'ł', L: 'Ł', ss: 'ß', i: 'ı', j: 'ȷ', LaTeX: 'LaTeX', TeX: 'TeX', textendash: '–', textemdash: '—' };
  return String(value)
    .replace(/\\(["'`^~=.uvHckrbd])\s*(?:\{\s*(\\[ij]|[A-Za-z])\s*\}|(\\[ij]|[A-Za-z]))/g, (_, accent, braced, plain) => {
      const letter = (braced || plain).replace(/^\\/, '').replace('ı', 'i').replace('ȷ', 'j');
      return (letter + accents[accent]).normalize('NFC');
    })
    .replace(/\\([A-Za-z]+)\b\s*/g, (all, command) => letters[command] ?? (['textit', 'textbf', 'emph', 'mathrm', 'textrm'].includes(command) ? '' : all))
    .replace(/\\([&%_$#{}])/g, (_, char) => ({ '{': '\uE000', '}': '\uE001' }[char] || char))
    .replace(/[{}]/g, '').replace(/\uE000/g, '{').replace(/\uE001/g, '}')
    .replace(/~/g, ' ').replace(/\s+/g, ' ').trim();
}

function splitProtected(value, separator) {
  const result = [];
  let depth = 0, start = 0;
  for (let index = 0; index < value.length; index++) {
    if (value[index] === '\\') { index++; continue; }
    if (value[index] === '{') depth++;
    else if (value[index] === '}') depth--;
    if (depth === 0) {
      const match = value.slice(index).match(separator);
      if (match) { result.push(value.slice(start, index).trim()); index += match[0].length - 1; start = index + 1; }
    }
  }
  result.push(value.slice(start).trim());
  return result.filter(Boolean);
}
function parseAuthors(raw = '') {
  return splitProtected(raw, /^\s+and\s+/i).map(author => {
    if (author.toLowerCase() === 'others') return { sourceName: author, family: '', given: '', fullName: 'et al.', displayName: 'et al.', truncated: true };
    if (/^\{[\s\S]*\}$/.test(author)) {
      const fullName = decodeLatex(author);
      return { sourceName: author, family: fullName, given: '', fullName, displayName: fullName, corporate: true };
    }
    const parts = splitProtected(author, /^,/);
    let family, given, suffix = '';
    if (parts.length > 1) { family = parts[0]; given = parts[parts.length - 1]; if (parts.length > 2) suffix = parts[1]; }
    else {
      const words = author.split(/\s+/); family = words.pop();
      while (words.length > 1 && /^[a-z]/.test(words[words.length - 1])) family = words.pop() + ' ' + family;
      given = words.join(' ');
    }
    family = decodeLatex(family); given = decodeLatex(given); suffix = decodeLatex(suffix);
    const initials = given.split(/\s+/).filter(Boolean).map(word => word.split('-').map(part => part ? [...part][0] + '.' : '').join('-')).join(' ');
    return { sourceName: author, family, given, suffix, fullName: [given, family, suffix].filter(Boolean).join(' '), displayName: [initials, family + (suffix ? ', ' + suffix : '')].filter(Boolean).join(' ') };
  });
}

function classify(entry, annotation = {}) {
  if (annotation.type) {
    if (!GROUPS.some(([type]) => type === annotation.type)) throw new Error(`Invalid publication type for ${entry.key}: ${annotation.type}`);
    return annotation.type;
  }
  const fields = entry.fields, text = [fields.journal, fields.note, fields.howpublished, fields.type].filter(Boolean).join(' ');
  if (/patent/i.test(entry.entryType + ' ' + text)) return 'patent';
  if (/^(phdthesis|mastersthesis|thesis)$/.test(entry.entryType)) return 'thesis';
  if (/arxiv|biorxiv|medrxiv|preprint/i.test(text) || /arxiv/i.test(fields.archiveprefix || '') || /(?:arxiv|biorxiv|medrxiv)\.org/i.test(fields.url || '')) return 'preprint';
  if (/^(inproceedings|conference|proceedings)$/.test(entry.entryType) || fields.booktitle) return 'conference';
  if (fields.journal) return 'journal';
  return 'other';
}
function parseDate(fields) {
  const source = decodeLatex(fields.date || ''), year = Number(fields.year || source.slice(0, 4));
  if (!Number.isInteger(year) || year < 1000 || year > 9999) throw new Error('Missing or invalid publication year');
  const monthSource = decodeLatex(fields.month || ''), numericDate = source.match(/^\d{4}-(\d{2})(?:-(\d{2}))?/);
  let month = numericDate ? Number(numericDate[1]) : /^\d{1,2}$/.test(monthSource) ? Number(monthSource) : MONTHS.findIndex(name => monthSource.toLowerCase().startsWith(name.slice(0, 3).toLowerCase())) + 1;
  const dayMatch = monthSource.match(/\b(\d{1,2})\b/);
  const day = numericDate?.[2] ? Number(numericDate[2]) : dayMatch && !/^\d+$/.test(monthSource) ? Number(dayMatch[1]) : 0;
  if (month > 12 || month < 0 || day > 31 || day < 0) throw new Error('Invalid publication month/day');
  return { year, month, day, date: [year, month ? String(month).padStart(2, '0') : null, day ? String(day).padStart(2, '0') : null].filter(Boolean).join('-'), datePrecision: day ? 'day' : month ? 'month' : 'year' };
}
const normalize = value => decodeLatex(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
function annotateAuthors(authors, annotation) {
  const matches = (list, author) => (list || []).some(name => [author.sourceName, author.fullName, author.displayName].some(form => normalize(form) === normalize(name)));
  return authors.map(author => ({ ...author, coFirst: matches(annotation.coFirstAuthors, author), corresponding: matches(annotation.correspondingAuthors, author) }));
}
function loadPublications(filename, { annotations = {} } = {}) {
  const entries = parseBibTeX(fs.readFileSync(filename, 'utf8')), warnings = [], duplicates = [];
  if (!entries.length) throw new Error('No publication records found in the BibTeX export; the stored bibliography was not replaced.');
  const usedKeys = new Set(), seen = new Map(), records = [];
  for (const entry of entries) {
    if (usedKeys.has(entry.key)) throw new Error(`Duplicate BibTeX citation key: ${entry.key}`);
    usedKeys.add(entry.key);
    const fields = entry.fields, annotation = annotations[entry.key] || {};
    if (!fields.title?.trim()) throw new Error(`Missing publication title: ${entry.key}`);
    if (!fields.author?.trim()) throw new Error(`Missing publication author list: ${entry.key}`);
    let dates;
    try { dates = parseDate(fields); } catch (error) { throw new Error(`${entry.key}: ${error.message}`); }
    const type = classify(entry, annotation), authors = annotateAuthors(parseAuthors(fields.author), annotation);
    const doi = decodeLatex(fields.doi || '').replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '');
    const arxivMatch = [fields.eprint, fields.journal, fields.url, fields.note].filter(Boolean).join(' ').match(/(?:arxiv(?:\.org)?[:/\s]*(?:abs\/|pdf\/)?|^)(\d{4}\.\d{4,5}(?:v\d+)?|[a-z-]+\/\d{7}(?:v\d+)?)/i);
    const arxiv = arxivMatch ? arxivMatch[1] : '';
    const url = decodeLatex(fields.url || '') || (doi ? 'https://doi.org/' + doi : arxiv ? 'https://arxiv.org/abs/' + arxiv : '');
    const record = { key: entry.key, entryType: entry.entryType, type, ...dates, title: decodeLatex(fields.title), authors,
      venue: decodeLatex(type === 'conference' ? fields.booktitle : fields.journal || ''), volume: decodeLatex(fields.volume), number: decodeLatex(fields.number),
      pages: decodeLatex(fields.pages).replace(/--+/g, '–'), publisher: decodeLatex(fields.publisher), note: decodeLatex(fields.note),
      doi, arxiv, url, rawFields: fields };
    if (type === 'other') warnings.push(`${entry.key}: no journal, conference, preprint or patent evidence; classified as Other Publications. Set a verified type annotation when needed.`);
    if (authors.some(author => author.truncated)) warnings.push(`${entry.key}: Scholar exported "and others"; the CV retains "et al." because the remaining authors are absent from the source.`);
    if (type === 'preprint' && !arxiv && /arxiv/i.test(record.venue)) warnings.push(`${entry.key}: no complete arXiv identifier or URL in the export; no arXiv link was invented.`);
    const identity = doi ? 'doi:' + doi.toLowerCase() : [type, normalize(record.title), dates.year, normalize(authors[0].fullName)].join('|');
    if (seen.has(identity)) { duplicates.push({ retained: seen.get(identity).key, ignored: entry.key }); continue; }
    seen.set(identity, record); records.push(record);
  }
  // Precision is explicit. Same-year records without a month are not assigned a
  // guessed date; ties use title/key for stable output across repeated exports.
  records.sort((a, b) => b.year - a.year || b.month - a.month || b.day - a.day || a.title.localeCompare(b.title, 'en') || a.key.localeCompare(b.key, 'en'));
  const groups = GROUPS.map(([type, title]) => ({ type, title, items: records.filter(record => record.type === type) })).filter(group => group.items.length);
  return { records, groups, warnings, duplicates };
}

module.exports = { parseBibTeX, decodeLatex, parseAuthors, classify, parseDate, loadPublications };
