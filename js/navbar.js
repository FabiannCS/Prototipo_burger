/* StopBurger — navbar compartido. Única fuente para todas las páginas. */
(() => {
  'use strict';

  const SECCIONES = [
    {
      href: 'index.html',
      label: 'Vender',
      icono: '<path d="M3 12V4h8l9 9-8 8-9-9Z"/><circle cx="7.5" cy="8.5" r="1.2"/>'
    },
    {
      href: 'ventas.html',
      label: 'Ventas',
      icono: '<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>'
    },
    {
      href: 'reportes.html',
      label: 'Reportes',
      icono: '<path d="M4 20h16M7 20v-6M12 20V6M17 20v-9"/>'
    },
    {
      href: 'productos.html',
      label: 'Productos',
      icono: '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'
    }
  ];

  const ACTIVO = {
    pos: 'index.html',
    ventas: 'ventas.html',
    reportes: 'reportes.html',
    productos: 'productos.html'
  }[document.body.dataset.page];

  const host = document.querySelector('[data-navbar]');
  if (!host) return;

  const enlaces = SECCIONES.map((s) => {
    const actual = s.href === ACTIVO ? ' aria-current="page"' : '';
    return `<a href="${s.href}"${actual}>
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${s.icono}</svg>
        <span>${s.label}</span>
      </a>`;
  }).join('');

  host.outerHTML = `<header class="top no-print">
    <a class="logo" href="index.html" aria-label="StopBurger, ir a vender">SB</a>
    <a class="marca" href="index.html">STOPBURGER</a>
    <nav class="navbar" aria-label="Secciones del sistema">
      ${enlaces}
    </nav>
    <div class="top-meta"><span>CAJA 1</span><span data-reloj>--:--</span></div>
    <div class="top-sesion" data-sesion hidden>
      <span class="top-usuario" data-sesion-nombre></span>
      <button type="button" class="top-salir" data-salir>
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/></svg>
        <span>Salir</span>
      </button>
    </div>
  </header>`;
})();
