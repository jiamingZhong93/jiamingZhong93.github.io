'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
require('./export-cv.cjs');
const build = path.join(root, '_site', 'cv-build');
fs.mkdirSync(build, { recursive: true });
const compiler = process.env.PDFLATEX || 'pdflatex';
for (let pass = 0; pass < 2; pass++) {
  execFileSync(compiler, ['-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error',
    '-jobname=CV_JiamingZhong', '-output-directory=' + build, 'main.tex'], {
    cwd: path.join(root, 'cv'), stdio: 'inherit'
  });
}
const destination = path.join(root, 'files', 'CV_JiamingZhong.pdf');
fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.copyFileSync(path.join(build, 'CV_JiamingZhong.pdf'), destination);
console.log('Website CV: ' + destination);
