# JAB COMPANYS — demo estática (GitHub Pages)

Versión 100 % estática de la página JAB COMPANYS para publicar en GitHub Pages.

- `index.html` — la página (raíz del repo).
- `js/app.js` — igual que la original salvo que el catálogo y el tipo de cambio se leen
  de `js/data.js` (datos incrustados) con respaldo en `catalog.json` / `fx.json`.
- `templates/` — las 271 plantillas de los 16 sectores (públicas en esta demo; en la
  versión con gateway de la original son privadas).
- `tools/make_static.py` (en la carpeta padre) — inyecta el puente de scroll en las
  plantillas y reescribe `http://` → `https://`.
- `framesJAB/` — frames del fondo animado.

## Publicar

1. Sube esta carpeta a la raíz de la rama `main` (repo público; GitHub Pages gratis no
   funciona en repos privados).
2. Settings → Pages → *Deploy from a branch* → `main` / `(root)` → Save.
3. URL: `https://<usuario>.github.io/<repo>/`

`.nojekyll` ya está incluido para que GitHub no procese las plantillas con Jekyll.

## Límites

Sitio ≈ 750 MB (límite 1 GB) · archivo mayor ≈ 2 MB · tráfico blando 100 GB/mes.
El repo debe ser **público**: quien entre puede descargar las plantillas.
