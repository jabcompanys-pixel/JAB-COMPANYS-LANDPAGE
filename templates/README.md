# Plantillas JAB COMPANYS

Carpeta con **271 plantillas web reales** descargadas de tres repositorios
open source de GitHub, catalogadas por sector y listas para el visor
*«Ver demo scrolleable»* de la sección **Plantillas para explorar** de
`../index.html`.

## Repositorios de origen

| Repositorio | Licencia | Plantillas únicas aportadas |
|---|---|---|
| [dawidolko/Website-Templates](https://github.com/dawidolko/Website-Templates) | MIT | 170 |
| [learning-zone/website-templates](https://github.com/learning-zone/website-templates) | Plantillas libres (ver README del repo) | 171 (misma colección que el anterior + `super-simple-site`) |
| [mmrahmanbappi/100-free-html-templates](https://github.com/mmrahmanbappi/100-free-html-templates) | MIT | 100 |

`dawidolko/Website-Templates` y `learning-zone/website-templates` son la misma
colección (166 carpetas idénticas); para no duplicar cientos de MB se guardó
una sola copia de cada plantilla y `catalogo.json` indica el repositorio de
procedencia de cada una (`source`). `super-simple-site` solo existe en
learning-zone y se incluyó. Total: **271 plantillas únicas** (171 de la
colección clásica + 100 de mmrahman).

## Estructura

```
templates/
├─ comida-rapida/          3    ├─ inmuebles/            13
├─ bebidas/                3    ├─ turismo/               7
├─ restaurantes/           7    ├─ educacion/            13
├─ moda-calzado/           3    ├─ eventos/              11
├─ tiendas/                6    ├─ tecnologia/           39
├─ deportes/               7    ├─ multiproposito/       57
├─ salud-belleza/         11    ├─ negocios/             50
├─ servicios-locales/     11    ├─ portafolios/          30
├─ catalogo.json               (índice que consume index.html)
├─ LICENSE-dawidolko.txt
└─ LICENSE-mmrahman.txt
```

Cada plantilla vive en `templates/<categoria>/<slug>/` y conserva su
`index.html`, estilos, scripts e imágenes originales (copia íntegra de la
carpeta del repositorio).

## Cómo lo consume la web

- `index.html` lee `templates/catalogo.json`.
- Cada tarjeta glass del catálogo muestra un **iframe real** (escalado a
  1200 px, `pointer-events:none`) de la primera plantilla del sector.
- El botón **Ver demo scrolleable** abre un modal con la plantilla en tamaño
  real. La rueda del ratón, el arrastre o el teclado (↑ ↓, PageUp/PageDown,
  Inicio/Fin) hacen scroll dentro del iframe; los clics y enlaces están
  desactivados (`pointer-events:none` + `sandbox="allow-scripts
  allow-same-origin"`), así que el usuario puede explorar pero no entrar ni
  navegar. Se puede cambiar de plantilla con ‹ ›, el selector o ← →, y
  alternar vista Escritorio / Móvil.
- En tiempo de ejecución se inyecta CSS en cada preview para ocultar la barra
  promocional `#template-bar` que traen los 100 templates de mmrahman, las
  barras de scroll internas y las imágenes rotas de plantillas antiguas
  (archivos que ya faltaban en los repositorios originales).

## Esquema de `catalogo.json`

```json
{
  "generated": "2026-12-18T09:50:00",
  "total": 271,
  "sources": [ { "repo": "...", "url": "...", "license": "..." } ],
  "categories": [
    {
      "id": "comida-rapida",
      "name": "Comida Rápida & Hamburguesas",
      "icon": "🍔", "c1": "#ffb347", "c2": "#e63946",
      "desc": "Hamburgueserías, pizzerías, food trucks y domicilios.",
      "templates": [
        {
          "id": "food-truck",
          "name": "Food Truck · Cactus & Coal",
          "path": "comida-rapida/food-truck/index.html",
          "source": "mmrahman/100-free-html-templates",
          "folder": "food-truck"
        }
      ]
    }
  ]
}
```

## Notas de QA

- Las 271 plantillas se cargaron una a una en un iframe de 1280×800: todas
  renderizan contenido (`index.html` presente, texto visible y altura > 400 px).
- 26 plantillas antiguas tienen entre 1 y 6 imágenes rotas porque esos
  archivos no existían en el repositorio original; el visor las oculta.
- Catálogo verificado en escritorio (1440×900) y móvil (390×844): scroll por
  rueda, arrastre de ratón, arrastre táctil, cambio de plantilla y cierre con
  Esc; el scroll de la página de fondo queda bloqueado mientras el modal está
  abierto.
- Algunas plantillas de mmrahman incluyen un *age gate* (bar-lounge) o
  animaciones de scroll propias; se muestran tal cual, sin interacción.
