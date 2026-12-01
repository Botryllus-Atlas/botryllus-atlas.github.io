# Botryllus Atlas

A browser-based research library for published *Botryllus schlosseri* proteomics, study-matched amino-acid sequences, peptide evidence, domains, and cross-species sequence searches.

**Website:** Published through GitHub Pages. The active address appears in this repository’s **Settings → Pages** and latest **github-pages** deployment.

English, Chinese, and Hebrew are available. The published website is publicly accessible. This is a personal research tool, not an official laboratory website.

## Run locally

The app is static and requires no build step or API keys. From the repository root:

```bash
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Serve over HTTP rather than opening `index.html` as a local file: data loading and the BLAST worker need a web origin.

## What is included

- Search across 46,519 study reference proteins, with 6,612 identified proteins and 3,426 quantified proteins.
- A compact study-design schematic explains the UCSB laboratory cohort and the Santa Barbara / Des Moines field cohorts directly below protein search.
- Sample-level abundance from 44 biological samples, study contrasts, and editable publication SVG exports.
- Matched peptides, sequence coverage, exact and I/L-equivalent reference matches, and HNE evidence.
- Browser-local BLASTP 2.14 against the included reference database, with alignment and candidate comparisons.
- Archived ANISEED InterPro annotations, distinguished from current InterPro entry descriptions.
- Favorites and workspace export/import. Browser storage is local to the device; saved workspaces allow transfer between devices.

The repository includes the data required by the deployed interface. It does not contain all original mass-spectrometer raw files or proprietary analysis projects; their public archive links are retained in the data sources.

## Scientific evidence

Start with [DATA_CONTRACT.md](DATA_CONTRACT.md), [the data README](dist/data/README.md), and [the data manifest](dist/data/manifest.json).

- Kültz et al. (2024), *Deep quantitative proteomics of North American Pacific coast star tunicate*: https://doi.org/10.1002/pmic.202300628
- *Proteome-Wide 4-Hydroxy-2-Nonenal Signature of Oxidative Stress in Botryllus schlosseri* (2025): https://doi.org/10.1002/pmic.70032
- Reference amino-acid sequences: ANISEED Botznik2013, preserving the identifiers used by the study. Newer RefSeq records are presented separately with verified exact-sequence matches where available.

The habitat contrasts are not before/after fusion experiments. Homology, annotation, detection, quantification, and demonstrated function are distinct kinds of evidence. Missing data are not zero abundance.

## Authentic colony photograph

The homepage photograph is **Figure 4c from Baruch Rinkevich (2025)**, *From seabed to sickbed: lessons gained from allorecognition in marine invertebrates*, DOI https://doi.org/10.3389/fimmu.2025.1563685.

The caption describes two compatible young colonies two weeks after chimera formation. The photograph contains no dashed inset boxes or pointer lines. The original full figure is reproduced under **CC BY 4.0**, © 2025 Rinkevich. The homepage displays panel c through responsive CSS cropping and a dark readability overlay; the source page shows a viewport of the full panel and the complete original figure. No generative processing, recoloring, anatomical retouching, or mirroring is applied to the image.

See [the image source page](dist/specimen.html) and [machine-readable provenance](dist/assets/image-provenance.json) for the original publisher file, viewport coordinates, SHA-256 checksum, and source caption. This is an illustration from a separate allorecognition paper, not a sample photograph from the proteomics dataset. The study-design schematic sits directly below the protein-search hero.

## Checks

```bash
node scripts/test_help.cjs
node scripts/test_publication_plot.cjs
node scripts/test_workspace.cjs
node scripts/test_blast_sessions.cjs
node scripts/test_candidate_compare.cjs
node scripts/test_peptide_sharing.cjs
python3 scripts/test_peptide_sharing.py
```

These test scripts use the supplied data and browser-independent harnesses. Visual checks also cover desktop, mobile, and Hebrew right-to-left layouts.

## Attribution and reuse

Publications, figures, datasets, database annotations, and vendored software retain their original licenses and notices; this repository does not replace them with one blanket license. See the source manifests, original publications, and `dist/vendor/` notices before redistributing individual components. The Site's access configuration and GitHub repository visibility are separate settings.
