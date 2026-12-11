# ARCH: Anatomical Regional Clustering via Hierarchical Patch Embeddings

Project page for **ARCH**, an annotation-free framework that parcellates whole-slide fetal and adult human brain histology into 15–20 anatomical regions (ICVGIP 2026).

**Live page:** https://supritimulay.github.io/arch-brain/

## What is here

- `index.html`, `assets/style.css`, `assets/app.js`, `assets/data.js`: the static project page (no build step).
- `assets/`: figures, the paper, supplementary material and poster PDFs, and `hierarchical_clustering.zip` (source code of the clustering pipeline).

## Method in brief

A frozen self-supervised encoder (QuiltNet) gives multi-scale tile embeddings. A hierarchical fusion MLP, trained with a triplet loss on spatial neighbours, makes them spatially aware. UMAP and HDBSCAN then discover regions; four HDBSCAN configurations are scored without ground truth and the best is kept, followed by noise filling and a majority filter.

## Run the page locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Code

The pipeline is in `assets/hierarchical_clustering.zip`; see the README inside for usage. It needs pre-computed tile embeddings and the `hbp_wsi_serving` package, which are not included.
