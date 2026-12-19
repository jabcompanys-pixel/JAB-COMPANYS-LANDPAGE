/* ════════════════════════════════════════════════════════════════════════
   i18n ES / EN — cambio de idioma sin recargar + cover inicial de "desliza"
   · MAP: selector → HTML en inglés. El español se toma del HTML al cargar.
   · DICT: claves para textos dinámicos (catálogo, modal, pastillas, tipo de
     cambio) y para los 16 sectores del catálogo. app.js usa __t(clave).
   · Botones EN/ES del header; la preferencia se guarda en localStorage.
   · #swipeCover: gesto de deslizar arriba durante ~2.5 s y desaparece
     (o al primer scroll / toque / rueda).
   ════════════════════════════════════════════════════════════════════════ */
(function(){
const MAP = [
 [
  "title",
  "JAB COMPANYS — Personalizing your world"
 ],
 [
  "nav a[href=\"#story\"]",
  "HOME"
 ],
 [
  "nav a[href=\"#servicios\"]",
  "SERVICES"
 ],
 [
  "nav a[href=\"#paquetes\"]",
  "PACKAGES"
 ],
 [
  "nav a[href=\"#catalogo\"]",
  "CATALOG"
 ],
 [
  "nav a[href=\"#contacto\"]",
  "CONTACT"
 ],
 [
  "#story .step.homepage h1",
  "Does your website <span class=\"nw\">look like <span class=\"w-pink\">a&nbsp;template</span></span> copied <span class=\"w-purple\">from the internet?</span>"
 ],
 [
  "#story .step.homepage p.lead",
  "Personalizing your world!"
 ],
 [
  "#story .step.homepage .card > p:not(.lead)",
  "We create, edit and update websites so your business gets known to the world. Scroll and watch how your website comes to life."
 ],
 [
  "#story .step.homepage .hint > span",
  "SCROLL UP"
 ],
 [
  "#story .step:nth-child(2) .kicker",
  "01 · We receive your idea"
 ],
 [
  "#story .step:nth-child(2) h2",
  "From scratch or a redesign"
 ],
 [
  "#story .step:nth-child(2) p",
  "Do you have a new project and want a website that lives up to it? Let's build it together. Do you already have a site, but haven't touched it in years and it no longer represents you? We rebuild it completely so it can compete in the market again."
 ],
 [
  "#story .step:nth-child(2) .hint > span",
  "SCROLL UP"
 ],
 [
  "#story .step:nth-child(3) .kicker",
  "02 · Live code"
 ],
 [
  "#story .step:nth-child(3) h2",
  "Custom-coded for you"
 ],
 [
  "#story .step:nth-child(3) p",
  "Did you notice how this page moves? That's how we work: we write real, exclusive code for your brand, designed to win Google over and leave your visitors amazed. No generic copies — unless you ask for one."
 ],
 [
  "#story .step:nth-child(3) .hint > span",
  "SCROLL UP"
 ],
 [
  "#story .step:nth-child(4) .kicker",
  "03 · Atmosphere, 3D & motion"
 ],
 [
  "#story .step:nth-child(4) h2",
  "Design that comes alive"
 ],
 [
  "#story .step:nth-child(4) p",
  "Forget the same flat pages as always. We play with lights, depth, glass reflections and interactive elements that react to the cursor. Everything you see here is just a taste of what we can build for your brand. Can you imagine how your business would look like this?"
 ],
 [
  "#story .step:nth-child(4) .btn.neu",
  "See packages →"
 ],
 [
  "#servicios .sec-head .kicker",
  "What we do"
 ],
 [
  "#servicios .sec-head h2",
  "Web development services"
 ],
 [
  "#servicios .sec-head p",
  "For fashion, footwear, food, restaurants, sports, fitness, health, cosmetics, professional services and creative agencies."
 ],
 [
  "#servicios .srv:nth-child(1) h3",
  "Creation from scratch"
 ],
 [
  "#servicios .srv:nth-child(1) p",
  "Your own website with its own domain, 100% functional and online. Ideal to make yourself known on the web."
 ],
 [
  "#servicios .srv:nth-child(2) h3",
  "Editing & redesign"
 ],
 [
  "#servicios .srv:nth-child(2) p",
  "We transform your current website into a modern, interactive, customer-focused experience."
 ],
 [
  "#servicios .srv:nth-child(3) h3",
  "Outdated website upgrade"
 ],
 [
  "#servicios .srv:nth-child(3) p",
  "We rescue old pages and bring them up to 2026 standards: speed, security and design."
 ],
 [
  "#servicios .srv:nth-child(4) h3",
  "Domains & going live"
 ],
 [
  "#servicios .srv:nth-child(4) p",
  "Delivered with your domain configured and published, ready to share with the world."
 ],
 [
  "#servicios .srv:nth-child(5) h3",
  "Google Business + Local SEO"
 ],
 [
  "#servicios .srv:nth-child(5) p",
  "Show up in Google Search and Google Maps whenever your business needs it."
 ],
 [
  "#servicios .srv:nth-child(6) h3",
  "E-commerce & catalogs"
 ],
 [
  "#servicios .srv:nth-child(6) p",
  "Up to 500 products in your catalog, payment gateways and AI tools to sell more."
 ],
 [
  "#paquetes .sec-head .kicker",
  "2026 Pricing · COP"
 ],
 [
  "#paquetes .sec-head h2",
  "Service packages"
 ],
 [
  "#paquetes .sec-head p",
  "Choose the level of digital presence your brand needs (Ref: <span id=\"fxRef\" title=\"USD/COP\">~$4.100</span> COP/USD)."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) .tag",
  "-40% OFF"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) p",
  "For businesses looking for a quick presence online."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) .usd",
  "Was <span class=\"was\">$1.416.667</span> · ≈ <span class=\"usd-val\" data-cop=\"850000\">USD $207</span>"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) li:nth-child(1)",
  "Base design: You pick a template from our catalog for your sector (no customization)."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) li:nth-child(2)",
  "Structure: Home page + your own domain."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) li:nth-child(3)",
  "Ready to operate: Delivered 100% functional and active for 1 year."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) .row a:nth-child(1)",
  "See templates"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(1) .row a:nth-child(2)",
  "I want it"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) .tag",
  "-20% OFF · PORTFOLIO PARTNERSHIP"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) p",
  "All custom power, growing together."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) .usd",
  "Was <span class=\"was\">$1.875.000</span> · ≈ <span class=\"usd-val\" data-cop=\"1500000\">USD $366</span>"
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) li:nth-child(1)",
  "Everything in the Freelance plan (100% customizable and interactive)."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) li:nth-child(2)",
  "Mutual benefit: A special discount in exchange for showcasing your project as a success story in the JAB Companys catalog."
 ],
 [
  "#paquetes .pcol-r .pk:nth-child(2) .row .btn",
  "Partner with JAB"
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) .tag",
  "100% CUSTOMIZABLE"
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) p",
  "For freelancers who want to stand out and sell more."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) li:nth-child(1)",
  "Everything in the Basic plan, but with a 100% custom design."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) li:nth-child(2)",
  "Living experience: An interactive website with animations and a conversion focus."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) li:nth-child(3)",
  "Included bonus: Google Business Profile + Local SEO (search and Maps)."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(1) .row .btn",
  "I want it"
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) .tag",
  "BUSINESSES"
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) p",
  "For brands with a large catalog and full operation."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) li:nth-child(1)",
  "Complete store: Catalog of up to 500 products + payment gateway."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) li:nth-child(2)",
  "Maximum speed: 50 GB NVMe (loads in &lt; 1 s), unlimited SSL and daily backups."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) li:nth-child(3)",
  "Business suite: Corporate email + AI tools (website and logo generator)."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) li:nth-child(4)",
  "Full backing: Technical support included for 4 years."
 ],
 [
  "#paquetes .pcol-l .pk:nth-child(2) .row .btn",
  "Get a quote"
 ],
 [
  "#catalogo .sec-head .kicker",
  "Catalog & references"
 ],
 [
  "#catalogo .sec-head h2",
  "Templates to explore"
 ],
 [
  "#catalogo .sec-head p",
  "Real previews, not screenshots: pick a sector and open “See scrollable demo”. Inside you can slide the website with the wheel or by dragging the pointer, but not click or leave it. BASIC package clients choose their template here; FREELANCE clients have it customized to their measure."
 ],
 [
  "footer > div:first-child p",
  "\"Personalizing your world\" · jegroup.com/jabcompanys"
 ],
 [
  "footer small",
  "© 2026 JAB COMPANYS <span class=\"desk-only\">— Prices valid for 2026.</span>"
 ],
 [
  ".m-lock",
  "🔒 PREVIEW ONLY · NO CLICKS"
 ],
 [
  ".m-device button[data-view=\"desktop\"]",
  "🖥 Desktop"
 ],
 [
  ".m-device button[data-view=\"mobile\"]",
  "📱 Mobile"
 ],
 [
  "#mClose",
  "✕ CLOSE"
 ],
 [
  "#pvLoading",
  "<i></i>LOADING PREVIEW…"
 ],
 [
  "#swipeCover .swipe-txt",
  "SCROLL UP"
 ]
];
const DICT = {
 "es": {
  "stats.templates": "PLANTILLAS",
  "stats.sectors": "SECTORES",
  "stats.repos": "3 REPOS OPEN SOURCE",
  "stats.live": "PREVIEW EN VIVO",
  "cat.one": " plantilla",
  "cat.many": " plantillas",
  "cat.see": "Ver demo scrolleable",
  "cat.previewTitle": "Vista previa de ",
  "modal.source": "Fuente: ",
  "modal.unknownSrc": "repositorio open source",
  "modal.demoUrl": "demo estática · ",
  "hint.mobile": "☝ DESLIZA PARA EXPLORAR · ‹ › OTRAS PLANTILLAS",
  "hint.desktop": "🖱 RUEDA O ARRASTRA PARA DESLIZAR · ← → CAMBIAR PLANTILLA · ESC CERRAR",
  "err.title": "No se pudo cargar el catálogo",
  "err.body": "No se pudo cargar <code>catalog.json</code>. Sirve la web por HTTP (GitHub Pages o un servidor estático), no con <code>file://</code>.",
  "err.gateway": "El catálogo seguro requiere el servidor gateway (archivo <code>server/server.js</code>). Abre la web desde el servidor local, no con <code>file://</code> ni con el servidor estático antiguo.",
  "modal.secure": "vista segura · token temporal",
  "modal.noPreview": "preview no disponible",
  "cat.comida-rapida.name": "Comida Rápida & Hamburguesas",
  "cat.comida-rapida.desc": "Hamburgueserías, pizzerías, food trucks y domicilios.",
  "cat.bebidas.name": "Bebidas & Cafeterías",
  "cat.bebidas.desc": "Cafeterías, bares, lounges y tiendas de bebidas.",
  "cat.restaurantes.name": "Restaurantes & Comida",
  "cat.restaurantes.desc": "Restaurantes, panaderías, catering y recetas.",
  "cat.moda-calzado.name": "Moda, Calzado & Joyería",
  "cat.moda-calzado.desc": "Boutiques, calzado, bolsos, joyería y accesorios.",
  "cat.tiendas.name": "Tiendas & E-commerce",
  "cat.tiendas.desc": "Comercios electrónicos, catálogos y producto único.",
  "cat.deportes.name": "Deportes, Fitness & Bienestar",
  "cat.deportes.desc": "Gimnasios, entrenadores, yoga y nutrición.",
  "cat.salud-belleza.name": "Salud, Belleza & Spa",
  "cat.salud-belleza.desc": "Clínicas, odontología, spas, salones y cosmética.",
  "cat.negocios.name": "Negocios, Agencias & Corporate",
  "cat.negocios.desc": "Agencias, consultorías, empresas y servicios B2B.",
  "cat.servicios-locales.name": "Servicios Locales & Oficios",
  "cat.servicios-locales.desc": "Abogados, contadores, talleres, plomería y oficios.",
  "cat.portafolios.name": "Portafolios, Foto & CV",
  "cat.portafolios.desc": "Portafolios creativos, fotografía, currículos y blogs.",
  "cat.inmuebles.name": "Inmuebles, Interiorismo & Hogar",
  "cat.inmuebles.desc": "Inmobiliarias, arquitectura, interiorismo y decoración.",
  "cat.turismo.name": "Turismo, Hoteles & Viajes",
  "cat.turismo.desc": "Hoteles, agencias de viaje, alquileres y guías.",
  "cat.educacion.name": "Educación & Cursos",
  "cat.educacion.desc": "Colegios, universidades, academias y cursos online.",
  "cat.eventos.name": "Eventos, Bodas & Comunidad",
  "cat.eventos.desc": "Bodas, conferencias, música, fundaciones y comunidad.",
  "cat.tecnologia.name": "Tecnología, Apps & SaaS",
  "cat.tecnologia.desc": "Apps, SaaS, hosting, startups y paneles de administración.",
  "cat.multiproposito.name": "Multipropósito, Landing & Demos",
  "cat.multiproposito.desc": "Plantillas multipropósito, páginas «próximamente» y demos CSS."
 },
 "en": {
  "stats.templates": "TEMPLATES",
  "stats.sectors": "SECTORS",
  "stats.repos": "3 OPEN-SOURCE REPOS",
  "stats.live": "LIVE PREVIEW",
  "cat.one": " template",
  "cat.many": " templates",
  "cat.see": "See scrollable demo",
  "cat.previewTitle": "Preview of ",
  "modal.source": "Source: ",
  "modal.unknownSrc": "open-source repository",
  "modal.demoUrl": "static demo · ",
  "hint.mobile": "☝ SWIPE TO EXPLORE · ‹ › OTHER TEMPLATES",
  "hint.desktop": "🖱 SCROLL OR DRAG TO SLIDE · ← → CHANGE TEMPLATE · ESC TO CLOSE",
  "err.title": "Could not load the catalog",
  "err.body": "Could not load <code>catalog.json</code>. Serve the site over HTTP (GitHub Pages or a static server), not with <code>file://</code>.",
  "err.gateway": "The secure catalog requires the gateway server (<code>server/server.js</code>). Open the site from the local server, not with <code>file://</code> or the old static server.",
  "modal.secure": "secure view · temporary token",
  "modal.noPreview": "preview not available",
  "cat.comida-rapida.name": "Fast Food & Burgers",
  "cat.comida-rapida.desc": "Burger joints, pizzerias, food trucks and delivery.",
  "cat.bebidas.name": "Drinks & Coffee Shops",
  "cat.bebidas.desc": "Coffee shops, bars, lounges and drink stores.",
  "cat.restaurantes.name": "Restaurants & Food",
  "cat.restaurantes.desc": "Restaurants, bakeries, catering and recipes.",
  "cat.moda-calzado.name": "Fashion, Footwear & Jewelry",
  "cat.moda-calzado.desc": "Boutiques, footwear, bags, jewelry and accessories.",
  "cat.tiendas.name": "Stores & E-commerce",
  "cat.tiendas.desc": "Online shops, catalogs and single-product sites.",
  "cat.deportes.name": "Sports, Fitness & Wellness",
  "cat.deportes.desc": "Gyms, trainers, yoga and nutrition.",
  "cat.salud-belleza.name": "Health, Beauty & Spa",
  "cat.salud-belleza.desc": "Clinics, dentistry, spas, salons and cosmetics.",
  "cat.negocios.name": "Business, Agencies & Corporate",
  "cat.negocios.desc": "Agencies, consultancies, companies and B2B services.",
  "cat.servicios-locales.name": "Local Services & Trades",
  "cat.servicios-locales.desc": "Lawyers, accountants, workshops, plumbing and trades.",
  "cat.portafolios.name": "Portfolios, Photo & CV",
  "cat.portafolios.desc": "Creative portfolios, photography, résumés and blogs.",
  "cat.inmuebles.name": "Real Estate, Interior Design & Home",
  "cat.inmuebles.desc": "Real estate agencies, architecture, interior design and décor.",
  "cat.turismo.name": "Tourism, Hotels & Travel",
  "cat.turismo.desc": "Hotels, travel agencies, rentals and guides.",
  "cat.educacion.name": "Education & Courses",
  "cat.educacion.desc": "Schools, universities, academies and online courses.",
  "cat.eventos.name": "Events, Weddings & Community",
  "cat.eventos.desc": "Weddings, conferences, music, foundations and community.",
  "cat.tecnologia.name": "Technology, Apps & SaaS",
  "cat.tecnologia.desc": "Apps, SaaS, hosting, startups and admin dashboards.",
  "cat.multiproposito.name": "Multipurpose, Landing & Demos",
  "cat.multiproposito.desc": "Multipurpose templates, coming-soon pages and CSS demos."
 }
};

let lang = 'es';
try { if (localStorage.getItem('jab_lang') === 'en') lang = 'en'; } catch (e) {}

/* Captura del español original del DOM (una sola vez) */
const NODES = [];
MAP.forEach(pair => {
  const el = document.querySelector(pair[0]);
  if (!el) { console.warn('[i18n] selector no encontrado:', pair[0]); return; }
  NODES.push({ el: el, es: el.innerHTML, en: pair[1] });
});

function applyMap(){
  NODES.forEach(n => {
    const v = (lang === 'en') ? n.en : n.es;
    if (n.el.innerHTML !== v) n.el.innerHTML = v;
  });
  document.querySelectorAll('.lang-btn').forEach(b => {
    const on = (b.dataset.lang === lang);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  document.documentElement.lang = lang;
}

const listeners = [];
window.__i18n = {
  get lang(){ return lang; },
  t: function(key, dflt){
    const d = (lang === 'en') ? DICT.en : DICT.es;
    const v = (d[key] != null) ? d[key] : ((DICT.es[key] != null) ? DICT.es[key] : dflt);
    return (v != null) ? v : key;
  },
  setLang: function(l){
    l = (l === 'en') ? 'en' : 'es';
    if (l === lang) { applyMap(); return; }
    lang = l;
    try { localStorage.setItem('jab_lang', l); } catch (e) {}
    applyMap();
    listeners.forEach(f => { try { f(lang); } catch (e) { console.warn('[i18n] listener:', e); } });
    // Los spans .usd-val se recrean al cambiar idioma: re-aplicar la tasa USD/COP
    try { if (window.__fx && window.__fxApply) window.__fxApply(window.__fx); } catch (e) {}
  },
  onChange: function(fn){ listeners.push(fn); },
  apply: applyMap
};

function initCover(){
  const cover = document.getElementById('swipeCover');
  if (!cover) return;
  let done = false;
  const hide = () => {
    if (done) return;
    done = true;
    cover.classList.add('hide');
    setTimeout(() => { if (cover.parentNode) cover.parentNode.removeChild(cover); }, 900);
  };
  const start = () => setTimeout(hide, 2500);
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true });
  window.addEventListener('scroll', () => { if ((window.scrollY || 0) > 6) hide(); }, { passive: true });
  window.addEventListener('wheel', hide, { passive: true });
  window.addEventListener('touchstart', hide, { passive: true });
}

function init(){
  applyMap();
  document.querySelectorAll('.lang-btn').forEach(b => b.addEventListener('click', () => window.__i18n.setLang(b.dataset.lang)));
  initCover();
  if (lang === 'en') {
    setTimeout(() => {
      listeners.forEach(f => { try { f(lang); } catch (e) {} });
      try { if (window.__fx && window.__fxApply) window.__fxApply(window.__fx); } catch (e) {}
    }, 0);
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
