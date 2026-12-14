# Botryllid Atlas

An atlas covering both *Botryllus* and *Botrylloides*, connecting botryllid anatomy and its papers with published *Botryllus schlosseri* proteomics, study-matched amino-acid sequences, peptide evidence, domains, and cross-species sequence searches.

The website uses the broader name **Botryllid Atlas**. The existing `Botryllus-Atlas` GitHub organization and URL remain the publishing address. The proteomics dataset specifically concerns *Botryllus schlosseri*; anatomy findings remain labeled by species.

**Website:** https://botryllus-atlas.github.io/

**Anatomy guide:** https://botryllus-atlas.github.io/anatomy/ — 14 topics, 22 complete published figures, 35 focused views, and English/Chinese explanations. The guide includes 24 selected references and 16 supplied Buki paper PDFs. Each figure identifies its species and source; molecular or cell identities are not inferred solely from appearance.

**[Inside Botryllus](https://botryllus-atlas.github.io/inside/)** opens in a separate tab from the atlas. Follow a vessel to an ampulla, compare two generations of buds with a [published figure](https://botryllus-atlas.github.io/inside/#bud-or-ampulla), or explore the observations behind fusion and rejection. English and Chinese are available. The colony drawing is schematic. Original figure credits and licenses are under **Methods & sources**.

The **2025 candidates** link above the protein search opens the [339 candidate proteins](https://botryllus-atlas.github.io/inside/#proteins) in a new tab. **2013 vs 2025** opens the comparison directly. Both links are available on the main atlas and Version 1.0.

[Kültz et al. (2024)](https://doi.org/10.1002/pmic.202300628) generated the original mass spectrometry data for 44 colonies, publicly available under [PXD043046](https://proteomecentral.proteomexchange.org/cgi/GetDataset?ID=PXD043046). The atlas reanalysis produced the candidate list, recurrence estimates and working hypotheses.

The [reference comparison](https://botryllus-atlas.github.io/inside/#genomes) uses identical search settings for spectra from the same nine colonies against protein references based on [Voskoboynik et al. (2013)](https://doi.org/10.7554/eLife.00569) and [De Thier et al. (2025)](https://doi.org/10.1093/gigascience/giaf097). The updated reference yielded more distinct peptides in each comparison. Of 339 discovery candidates, 113 met the selected peptide-pair recurrence rule in the same study. These are exploratory results. There is no calibrated gene-level false discovery rate for this screen. Separate RNA studies by [Lebel et al. (2026)](https://doi.org/10.1038/s41467-026-76441-3) and [Ricci et al. (2022)](https://doi.org/10.3389/fcell.2022.843775) provide cell and injury context. Protein location and any role in fusion remain open questions.

**Version 1.0:** https://botryllus-atlas.github.io/v1/ retains the original data and search tools with two added navigation links. Its original source is preserved on the `release/v1.0` branch at commit `e8c92f0dbbbd2c760f60d235054dd300e2d8917a`.

The proteomics workspace supports English, Chinese, and Hebrew; the anatomy guide supports English and Chinese. The published website is publicly accessible. This is a personal research tool, not an official laboratory website.

## Version 2.0

The app adds research lists, reports and curated literature without changing the underlying proteomics data version. Notes and decisions stay in the current browser until explicitly exported; they are not uploaded to GitHub or the public download. Workspace files from version 1 still open and keep existing research lists.

## Run locally

The app is static and requires no build step or API keys. From the repository root:

```bash
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. Serve over HTTP rather than opening `index.html` as a local file: data loading and the BLAST worker need a web origin.

## Anatomy guide

The anatomy section opens with the whole colony and connects zooids, tunic, vessels, ampullae, blood cells, budding and fusion. Anatomy and proteomics link to each other through the navigation; each keeps its own scientific scope. This does not relocate or reidentify proteins from the proteomics dataset.

All 101 supplied papers were screened for useful anatomy figures. See [anatomy sources](docs/anatomy/README.md) for selection scope and provenance. Original figure labels and scale bars are retained; published photo overlays and schematics are identified explicitly.

## What is included

- Search across 46,519 study reference proteins, with 6,612 identified proteins and 3,426 quantified proteins.
- A compact study-design schematic explains the UCSB laboratory cohort and the Santa Barbara / Des Moines field cohorts directly below protein search.
- Sample-level abundance from 44 biological samples, study contrasts, and editable publication SVG exports.
- Matched peptides, sequence coverage, exact and I/L-equivalent reference matches, and HNE evidence.
- Browser-local BLASTP 2.14 against the included reference database, with alignment and candidate comparisons.
- Archived ANISEED InterPro annotations, distinguished from current InterPro entry descriptions.
- Named research lists with keep/reject/unresolved decisions, plain-text notes, and portable workspace export/import.
- One-file research reports with sample abundance plots, source references, and print-to-PDF support.
- Curated literature cards with species and evidence type; topic matches never establish protein identity or function.
- A public download of the complete searchable research archive, including SQLite, reference sequences and original supplements.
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
node scripts/test_research.cjs
node scripts/test_literature_ui.cjs
node scripts/test_blast_sessions.cjs
node scripts/test_candidate_compare.cjs
node scripts/test_peptide_sharing.cjs
python3 scripts/test_peptide_sharing.py
```

These test scripts use the supplied data and browser-independent harnesses. Visual checks also cover desktop, mobile, and Hebrew right-to-left layouts.

## Attribution and reuse

Publications, figures, datasets, database annotations, and vendored software retain their original licenses and notices; this repository does not replace them with one blanket license. See the source manifests, original publications, and `dist/vendor/` notices before redistributing individual components.
