'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const { parseBibTeX, decodeLatex, parseAuthors, classify, parseDate, loadPublications } = require('./lib/cv-publications.cjs');
const root = path.resolve(__dirname, '..');

test('BibTeX parsing preserves nested fields and resolves quoted concatenated string macros', () => {
  const source = String.raw`% export header
    @string{venue = "IEEE " # transactions}
    @string{transactions = {Transactions on {AI}}}
    @comment{ignored {nested} block}
    @preamble{"ignored"}
    @article{alpha, title={A {nested, protected} title with \{braces\}},
      journal=venue, author="Zhong, Jiaming and M{\"u}ller, Anna", year=2025,
      month=sep # "~12"}
    @misc(beta, title="A {quoted \"o} title", author={Doe, Jane}, year={2024})`;
  const entries = parseBibTeX(source);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].fields.journal, 'IEEE Transactions on {AI}');
  assert.equal(entries[0].fields.month, 'September~12');
  assert.equal(decodeLatex(entries[0].fields.title), 'A nested, protected title with {braces}');
  assert.equal(decodeLatex(entries[1].fields.title), 'A quoted ö title');
  assert.throws(() => parseBibTeX('@article{x,title=unknown,year=2025}'), /undefined string macro/);
  assert.throws(() => parseBibTeX('@article{x,title={unfinished}'), /closing brace|unterminated entry/);
});

test('LaTeX accents and individual/corporate/suffix authors survive import', () => {
  assert.equal(decodeLatex(String.raw`{Fran\c{c}ois} M{\"u}ller, Garc{\'i}a, Dvo\v{r}{\'a}k, \O stergaard, \&`), 'François Müller, García, Dvořák, Østergaard, &');
  const authors = parseAuthors(String.raw`Zhong, Jiaming and M{\"u}ller, Anna-Maria and von Neumann, John and Doe, Jr., Jane and {Research and Development Team} and others`);
  assert.equal(authors.length, 6);
  assert.equal(authors[0].displayName, 'J. Zhong');
  assert.equal(authors[1].displayName, 'A.-M. Müller');
  assert.equal(authors[2].displayName, 'J. von Neumann');
  assert.equal(authors[3].displayName, 'J. Doe, Jr.');
  assert.equal(authors[4].displayName, 'Research and Development Team');
  assert.equal(authors[5].truncated, true);
});

test('Scholar entry-type quirks do not turn arXiv articles or patent applications into journals', () => {
  const entry = fields => ({ key: 'x', entryType: 'article', fields });
  assert.equal(classify(entry({ journal: 'IEEE Transactions on Intelligent Vehicles' })), 'journal');
  assert.equal(classify(entry({ booktitle: 'IEEE Conference' })), 'conference');
  assert.equal(classify(entry({ journal: 'arXiv e-prints' })), 'preprint');
  assert.equal(classify(entry({ url: 'https://arxiv.org/abs/2507.02245' })), 'preprint');
  assert.equal(classify(entry({ note: 'US Patent App. 18/600,238' })), 'patent');
  assert.equal(classify(entry({ publisher: 'University of Waterloo' })), 'other');
  assert.equal(classify(entry({ publisher: 'University of Waterloo' }), { type: 'thesis' }), 'thesis');
  assert.deepEqual(parseDate({ year: '2024', month: 'September~12' }), { year: 2024, month: 9, day: 12, date: '2024-09-12', datePrecision: 'day' });
  assert.equal(parseDate({ year: '2025' }).month, 0);
  assert.throws(() => parseDate({ year: '2025', month: '14' }), /Invalid/);
});

test('Actual Scholar export keeps all 17 records, dates, categories and annotation markers', () => {
  const annotations = YAML.parse(fs.readFileSync(path.join(root, 'cv/publication-annotations.yml'), 'utf8'));
  const result = loadPublications(path.join(root, 'cv/publications.bib'), { annotations });
  assert.equal(result.records.length, 17);
  assert.deepEqual(Object.fromEntries(result.groups.map(group => [group.type, group.items.length])), { journal: 10, conference: 3, preprint: 2, patent: 1, thesis: 1 });
  assert.equal(result.records.find(record => record.key === 'cui2023drivellm').year, 2023);
  assert.equal(result.records.find(record => record.key === 'cui2023drivellm').authors.filter(author => author.coFirst).length, 3);
  assert.equal(result.records.find(record => record.key === 'lu2025review').authors.find(author => author.family === 'Zhong').corresponding, true);
  assert.equal(result.records.find(record => record.key === 'yu2024systems').date, '2024-09-12');
  assert.equal(result.records.find(record => record.key === 'tang2023augmented').arxiv, '2312.00262');
  assert.equal(result.records.find(record => record.key === 'ning2025coinfra').arxiv, '');
  assert.equal(result.records.find(record => record.key === 'ning2025coinfra').authors.at(-1).displayName, 'et al.');
  assert.equal(result.warnings.length, 2);
  for (const group of result.groups) for (let index = 1; index < group.items.length; index++) assert.ok(group.items[index - 1].year >= group.items[index].year);
});

test('Duplicate handling is conservative; malformed records fail before CV generation', () => {
  const dir = path.join(root, '_site', 'cv-import-tests');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'fixture.bib');
  const record = (key, title, year, extra = '') => `@article{${key},title={${title}},author={Doe, Jane},journal={Journal},year={${year}}${extra}}`;
  fs.writeFileSync(file, record('one', 'A study', 2025) + record('duplicate', 'A {study}', 2025) + record('differentyear', 'A study', 2024) + record('latest', 'New work', 2026, ',month=mar'));
  let result = loadPublications(file);
  assert.equal(result.records.length, 3);
  assert.deepEqual(result.duplicates, [{ retained: 'one', ignored: 'duplicate' }]);
  assert.equal(result.records[0].key, 'latest');
  fs.writeFileSync(file, record('one', 'A study', 2025) + record('one', 'Another study', 2025));
  assert.throws(() => loadPublications(file), /Duplicate BibTeX citation key/);
  fs.writeFileSync(file, '@article{bad,title={Title},author={Doe, Jane}}');
  assert.throws(() => loadPublications(file), /year/);
  fs.writeFileSync(file, '@article{bad,author={Doe, Jane},year={2025}}');
  assert.throws(() => loadPublications(file), /Missing publication title/);
  for (const invalid of ['', 'This is a plain text file, not a Scholar export.', '@comment{No publication records}']) {
    fs.writeFileSync(file, invalid);
    assert.throws(() => loadPublications(file), /No publication records/);
  }
});
