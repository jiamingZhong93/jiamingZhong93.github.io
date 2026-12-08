# Website CV

Compile `main.tex` with **pdfLaTeX**. This folder is a complete Overleaf project;
the exported `generated/` files are included, so Overleaf needs no Node.js setup.

The design uses a blue name, narrow section labels, serif text and right-aligned
dates, following the visual style of the supplied Yash Vardhan Pant CV.

From the homepage repository:

On Windows, `build-cv.cmd "path\to\citations.txt"` imports a new Scholar export
and builds the PDF; `build-cv.cmd` rebuilds the saved content. It also supports
the Node.js runtime bundled with Codex. With Node.js/npm installed:

```sh
npm run cv:build -- "path/to/citations.txt" # Import Scholar export and build PDF
npm run cv:build                          # Rebuild using the saved bibliography
npm run cv:export                         # Generate LaTeX without compiling
npm run cv:test                           # Check the BibTeX importer
```

Maintain all non-publication content manually in `_data/cv.yml`. Publication
facts come only from `cv/publications.bib`, a full Google Scholar BibTeX export.
Contribution markers and type corrections live in `cv/publication-annotations.yml`.
The build never rewrites manual CV content or the website's publication list.
Edit `main.tex` for typography. The next export replaces `generated/*.tex`;
copy factual edits made in Overleaf back to the corresponding source file.

See [the CV workflow guide](../docs/cv-workflow.md) for Overleaf, GitHub backup
and publication updates. The public PDF has a stable path; the source folder is
excluded from the website build and remains available in the Git repository.
