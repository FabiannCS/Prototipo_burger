/* StopBurger — datos, carrito y render. Sin dependencias. */
(() => {
  'use strict';

  const CLAVE = 'stopburger_v1';
  const BORRADOR = 'stopburger_borrador_v1';
  const CATALOGO = 'stopburger_productos_v1';
  const MINUTO = 60000;

  const CATEGORIAS = [
    { id: 'todo', nombre: 'Todo' },
    { id: 'combos', nombre: 'Combos' },
    { id: 'hamburguesas', nombre: 'Hamburguesas' },
    { id: 'acompanamientos', nombre: 'Acompañamientos' },
    { id: 'bebidas', nombre: 'Bebidas' },
    { id: 'postres', nombre: 'Postres' }
  ];

  /* Menú de fábrica. Los productos que crea el usuario se guardan aparte
     (CATALOGO, en este navegador) y se suman a su categoría. */
  const PRODUCTOS_BASE = [
    { id: 'combo-stop', nombre: 'Combo Stop', cat: 'combos', precio: 45, desc: 'Clásica + papas + refresco' },
    { id: 'combo-doble', nombre: 'Combo Doble', cat: 'combos', precio: 55, desc: 'Doble carne + papas + refresco' },
    { id: 'combo-pollo', nombre: 'Combo Pollo', cat: 'combos', precio: 42, desc: 'Pollo crispy + papas + refresco' },
    { id: 'clasica', nombre: 'Clásica', cat: 'hamburguesas', precio: 25, desc: 'Carne, queso, lechuga, tomate' },
    { id: 'doble-queso', nombre: 'Doble Queso', cat: 'hamburguesas', precio: 32, desc: 'Dos carnes, doble cheddar' },
    { id: 'bacon-bbq', nombre: 'Bacon BBQ', cat: 'hamburguesas', precio: 35, desc: 'Bacon, salsa BBQ, cebolla' },
    { id: 'veggie', nombre: 'Veggie', cat: 'hamburguesas', precio: 28, desc: 'Medallón de garbanzo' },
    { id: 'papas-fritas', nombre: 'Papas Fritas', cat: 'acompanamientos', precio: 12, desc: 'Porción regular' },
    { id: 'papas-queso', nombre: 'Papas con Queso', cat: 'acompanamientos', precio: 18, desc: 'Cheddar fundido' },
    { id: 'aros-cebolla', nombre: 'Aros de Cebolla', cat: 'acompanamientos', precio: 15, desc: '8 unidades' },
    { id: 'nuggets', nombre: 'Nuggets x6', cat: 'acompanamientos', precio: 20, desc: 'Con salsa a elección' },
    { id: 'refresco', nombre: 'Refresco 500 ml', cat: 'bebidas', precio: 10, desc: 'Cola, naranja o lima' },
    { id: 'agua', nombre: 'Agua', cat: 'bebidas', precio: 6, desc: 'Botella 600 ml' },
    { id: 'limonada', nombre: 'Limonada', cat: 'bebidas', precio: 12, desc: 'Vaso 400 ml' },
    { id: 'sundae', nombre: 'Sundae', cat: 'postres', precio: 12, desc: 'Chocolate o fresa' },
    { id: 'brownie', nombre: 'Brownie', cat: 'postres', precio: 15, desc: 'Con nuez' }
  ];

  const PRODUCTOS = [];
  const POR_ID = new Map();
  const CAT_NOMBRE = new Map(CATEGORIAS.map((c) => [c.id, c.nombre]));
  const TIPO = { mesa: 'Mesa', llevar: 'Para llevar', domicilio: 'Domicilio' };
  const PAGO = { efectivo: 'Efectivo', tarjeta: 'Tarjeta', qr: 'QR' };

  const num = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 0 });
  const hora = new Intl.DateTimeFormat('es-BO', { hour: '2-digit', minute: '2-digit', hour12: false });
  const fechaCorta = new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: 'short' });
  const diaCorto = new Intl.DateTimeFormat('es-BO', { weekday: 'short' });

  const bs = (n) => 'Bs ' + num.format(Math.round(n || 0));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- almacenamiento ---------- */

  function leer(clave, alterno) {
    try {
      const crudo = localStorage.getItem(clave);
      return crudo ? JSON.parse(crudo) : alterno;
    } catch (e) {
      return alterno;
    }
  }

  function escribir(clave, valor) {
    try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* sin almacenamiento */ }
  }

  function cargarEstado() {
    const guardado = leer(CLAVE, null);
    if (!guardado || !Array.isArray(guardado.ventas)) {
      const inicial = sembrar();
      escribir(CLAVE, inicial);
      return inicial;
    }
    return guardado;
  }

  function guardarEstado(estado) {
    escribir(CLAVE, estado);
  }

  /* ---------- catálogo: productos creados por el usuario ---------- */

  const NOMBRE_MAX = 40;
  const DESC_MAX = 60;
  const PRECIO_MAX = 9999;
  const CATS_PRODUCTO = CATEGORIAS.filter((c) => c.id !== 'todo');
  const normalizar = (t) => String(t || '').trim().replace(/\s+/g, ' ');

  function leerPropios() {
    const lista = leer(CATALOGO, []);
    return (Array.isArray(lista) ? lista : []).filter((p) =>
      p && typeof p.id === 'string' && typeof p.nombre === 'string' &&
      CAT_NOMBRE.has(p.cat) && p.cat !== 'todo' && Number.isFinite(p.precio) && p.precio > 0);
  }

  /* Rearma PRODUCTOS y POR_ID: menú de fábrica + propios, agrupados por categoría. */
  function cargarCatalogo() {
    const propios = leerPropios().map((p) => ({ id: p.id, nombre: p.nombre, cat: p.cat, precio: p.precio, desc: p.desc || '', propio: true }));
    PRODUCTOS.length = 0;
    CATS_PRODUCTO.forEach((c) => {
      PRODUCTOS.push(...PRODUCTOS_BASE.filter((p) => p.cat === c.id), ...propios.filter((p) => p.cat === c.id));
    });
    POR_ID.clear();
    PRODUCTOS.forEach((p) => POR_ID.set(p.id, p));
  }

  function guardarPropios() {
    escribir(CATALOGO, PRODUCTOS.filter((p) => p.propio).map(({ id, nombre, cat, precio, desc }) => ({ id, nombre, cat, precio, desc })));
    cargarCatalogo();
  }

  /* Devuelve los datos limpios o lanza un Error con un mensaje para el usuario. */
  function validarProducto(datos, idActual) {
    const nombre = normalizar(datos.nombre);
    const desc = normalizar(datos.desc);
    const precioTexto = String(datos.precio == null ? '' : datos.precio).trim().replace(',', '.');
    const precio = Number(precioTexto);
    if (!nombre) throw new Error('Escribe el nombre del producto.');
    if (nombre.length > NOMBRE_MAX) throw new Error('El nombre admite hasta ' + NOMBRE_MAX + ' caracteres.');
    if (PRODUCTOS.some((p) => p.id !== idActual && p.nombre.toLowerCase() === nombre.toLowerCase())) {
      throw new Error('Ya existe un producto llamado “' + nombre + '”.');
    }
    if (!CATS_PRODUCTO.some((c) => c.id === datos.cat)) throw new Error('Elige una categoría.');
    if (!precioTexto || !Number.isInteger(precio) || precio < 1 || precio > PRECIO_MAX) {
      throw new Error('El precio va en bolivianos enteros, de 1 a ' + PRECIO_MAX + '.');
    }
    if (desc.length > DESC_MAX) throw new Error('La descripción admite hasta ' + DESC_MAX + ' caracteres.');
    return { nombre, cat: datos.cat, precio, desc };
  }

  function crearProducto(datos) {
    const limpio = validarProducto(datos);
    const id = 'p-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    PRODUCTOS.push({ id, ...limpio, propio: true });
    guardarPropios();
    return POR_ID.get(id);
  }

  function editarProducto(id, datos) {
    const actual = POR_ID.get(id);
    if (!actual || !actual.propio) throw new Error('Solo se pueden editar los productos creados aquí.');
    Object.assign(actual, validarProducto(datos, id));
    guardarPropios();
    return POR_ID.get(id);
  }

  function eliminarProducto(id) {
    const actual = POR_ID.get(id);
    if (!actual || !actual.propio) return;
    PRODUCTOS.splice(PRODUCTOS.indexOf(actual), 1);
    guardarPropios();
  }

  /* Otra pestaña cambió el catálogo (localStorage avisa solo a las demás pestañas). */
  function escucharCambioCatalogo(alCambiar) {
    window.addEventListener('storage', (ev) => {
      if (ev.key !== CATALOGO && ev.key !== null) return;
      cargarCatalogo();
      alCambiar();
    });
  }

  cargarCatalogo();

  /* ---------- imágenes de productos ----------
     Cada producto trae una ilustración en assets/img/productos/<id>.svg.
     Las fotos que sube el usuario se recortan en cuadrado, se comprimen y se
     guardan en IndexedDB (en este navegador, igual que las ventas). */

  const IMG_BASE = 'assets/img/productos/';
  const IMG_DB = 'stopburger_imagenes';
  const IMG_ALMACEN = 'imagenes';
  const IMG_LADO = 480;
  const IMG_MAX_BYTES = 15 * 1024 * 1024;
  const CANAL_IMAGENES = 'stopburger_imagenes';
  const urlsPropias = new Map();

  /* Los productos creados usan una ilustración genérica de su categoría. */
  const imagenPorDefecto = (id) => {
    const p = POR_ID.get(id);
    return IMG_BASE + (p && p.propio ? 'nuevo-' + p.cat : id) + '.svg';
  };
  const imagenDe = (id) => urlsPropias.get(id) || imagenPorDefecto(id);
  const tieneImagenPropia = (id) => urlsPropias.has(id);

  function abrirImagenes() {
    return new Promise((resolver, rechazar) => {
      if (!('indexedDB' in window)) { rechazar(new Error('Este navegador no guarda imágenes.')); return; }
      const pedido = indexedDB.open(IMG_DB, 1);
      pedido.onupgradeneeded = () => pedido.result.createObjectStore(IMG_ALMACEN, { keyPath: 'id' });
      pedido.onsuccess = () => resolver(pedido.result);
      pedido.onerror = () => rechazar(pedido.error);
      pedido.onblocked = () => rechazar(new Error('Cierra otras pestañas de StopBurger e intenta de nuevo.'));
    });
  }

  async function operarImagenes(modo, accion) {
    const db = await abrirImagenes();
    try {
      return await new Promise((resolver, rechazar) => {
        const tx = db.transaction(IMG_ALMACEN, modo);
        const pedido = accion(tx.objectStore(IMG_ALMACEN));
        tx.oncomplete = () => resolver(pedido ? pedido.result : undefined);
        tx.onerror = () => rechazar(tx.error);
        tx.onabort = () => rechazar(tx.error || new Error('No se pudo guardar la imagen.'));
      });
    } finally {
      db.close();
    }
  }

  function soltarUrl(id) {
    const previa = urlsPropias.get(id);
    if (previa) URL.revokeObjectURL(previa);
    urlsPropias.delete(id);
  }

  async function cargarImagenes() {
    [...urlsPropias.keys()].forEach(soltarUrl);
    try {
      const lectura = operarImagenes('readonly', (a) => a.getAll());
      const limite = new Promise((resolver) => window.setTimeout(() => resolver([]), 1500));
      const registros = await Promise.race([lectura, limite]);
      (registros || []).forEach((r) => {
        if (r && r.id && r.blob) urlsPropias.set(r.id, URL.createObjectURL(r.blob));
      });
    } catch (e) {
      /* sin IndexedDB: se muestran las ilustraciones */
    }
  }

  /* Un solo canal por página: así una pestaña no recibe su propio aviso,
     pero el POS abierto en otra pestaña se entera de las fotos nuevas. */
  let canalImagenes = null;
  function canal() {
    if (!canalImagenes && 'BroadcastChannel' in window) canalImagenes = new BroadcastChannel(CANAL_IMAGENES);
    return canalImagenes;
  }

  function avisarCambioImagenes() {
    const c = canal();
    if (c) c.postMessage('cambio');
  }

  function escucharCambioImagenes(alCambiar) {
    const c = canal();
    if (c) c.onmessage = () => cargarImagenes().then(alCambiar);
  }

  async function guardarImagen(id, blob) {
    await operarImagenes('readwrite', (a) => a.put({ id, blob, fecha: new Date().toISOString() }));
    soltarUrl(id);
    urlsPropias.set(id, URL.createObjectURL(blob));
    avisarCambioImagenes();
  }

  async function borrarImagen(id) {
    await operarImagenes('readwrite', (a) => a.delete(id));
    soltarUrl(id);
    avisarCambioImagenes();
  }

  async function borrarTodasLasImagenes() {
    await operarImagenes('readwrite', (a) => a.clear());
    [...urlsPropias.keys()].forEach(soltarUrl);
    avisarCambioImagenes();
  }

  function leerComoImagen(archivo) {
    return new Promise((resolver, rechazar) => {
      const url = URL.createObjectURL(archivo);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolver(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rechazar(new Error('No se pudo abrir esa imagen.')); };
      img.src = url;
    });
  }

  const lienzoABlob = (lienzo, tipo, calidad) =>
    new Promise((resolver) => lienzo.toBlob(resolver, tipo, calidad));

  /* Recorta al centro en cuadrado y reduce a IMG_LADO px como máximo (WebP, o JPEG si no hay WebP). */
  async function prepararImagen(archivo) {
    if (!archivo || !/^image\//.test(archivo.type)) throw new Error('Elige un archivo de imagen (JPG, PNG o WebP).');
    if (archivo.size > IMG_MAX_BYTES) throw new Error('La imagen pesa más de 15 MB.');
    const img = await leerComoImagen(archivo);
    const ancho = img.naturalWidth || IMG_LADO;
    const alto = img.naturalHeight || IMG_LADO;
    const lado = Math.min(ancho, alto);
    const destino = Math.min(IMG_LADO, lado);
    const lienzo = document.createElement('canvas');
    lienzo.width = destino;
    lienzo.height = destino;
    const ctx = lienzo.getContext('2d');
    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, destino, destino);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (ancho - lado) / 2, (alto - lado) / 2, lado, lado, 0, 0, destino, destino);
    let blob = await lienzoABlob(lienzo, 'image/webp', 0.85);
    if (!blob || blob.type !== 'image/webp') blob = await lienzoABlob(lienzo, 'image/jpeg', 0.85);
    if (!blob) throw new Error('No se pudo procesar la imagen.');
    return blob;
  }

  /* ---------- fechas ---------- */

  function claveDia(valor) {
    const d = new Date(valor);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function esHoy(valor) {
    return claveDia(valor) === claveDia(new Date());
  }

  function inicioVentana7() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - 6);
    return d;
  }

  const enVentana7 = (valor) => new Date(valor) >= inicioVentana7();

  /* ---------- siembra demo ---------- */

  function sembrar() {
    const plantillas = [
      { items: [['combo-stop', 1], ['refresco', 1]], tipo: 'llevar', pago: 'efectivo', recibido: 60 },
      { items: [['clasica', 2], ['papas-fritas', 1], ['limonada', 2]], tipo: 'mesa', mesa: 2, pago: 'efectivo', recibido: 100 },
      { items: [['combo-doble', 1], ['sundae', 1]], tipo: 'llevar', pago: 'tarjeta' },
      { items: [['bacon-bbq', 1], ['papas-queso', 1], ['agua', 1]], tipo: 'llevar', pago: 'qr' },
      { items: [['combo-pollo', 1], ['brownie', 1]], tipo: 'domicilio', pago: 'efectivo', recibido: 100 },
      { items: [['doble-queso', 2], ['aros-cebolla', 1], ['refresco', 2]], tipo: 'mesa', mesa: 5, pago: 'efectivo', recibido: 100 },
      { items: [['veggie', 1], ['papas-fritas', 1], ['limonada', 1]], tipo: 'llevar', pago: 'tarjeta' },
      { items: [['nuggets', 2], ['refresco', 2]], tipo: 'llevar', pago: 'efectivo', recibido: 100 },
      { items: [['combo-stop', 2]], tipo: 'mesa', mesa: 7, pago: 'efectivo', recibido: 100 },
      { items: [['clasica', 1], ['brownie', 1]], tipo: 'llevar', pago: 'qr' },
      { items: [['combo-doble', 1], ['papas-queso', 1], ['limonada', 1]], tipo: 'mesa', mesa: 3, pago: 'efectivo', recibido: 100 },
      { items: [['bacon-bbq', 1], ['aros-cebolla', 1], ['agua', 1]], tipo: 'llevar', pago: 'efectivo', recibido: 60 },
      { items: [['combo-pollo', 1], ['refresco', 1]], tipo: 'llevar', pago: 'tarjeta' },
      { items: [['doble-queso', 1], ['papas-fritas', 1], ['limonada', 1]], tipo: 'domicilio', pago: 'efectivo', recibido: 60 }
    ];
    const dias = [6, 6, 5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0, 0];
    const horas = [[12, 5], [18, 40], [13, 10], [19, 15], [12, 30], [20, 5], [13, 45], [18, 20], [14, 5], [19, 40], [12, 15], [20, 30], [13, 25], [18, 50]];
    const base = new Date();
    base.setHours(0, 0, 0, 0);

    const ventas = [];
    let folio = 1001;

    plantillas.forEach((p, i) => {
      const f = new Date(base);
      f.setDate(f.getDate() - dias[i]);
      if (dias[i] === 0) {
        f.setTime(Date.now() - (i === plantillas.length - 1 ? 25 : 90) * MINUTO);
      } else {
        f.setHours(horas[i][0], horas[i][1], 0, 0);
      }
      const items = p.items.map(([id, qty]) => {
        const prod = POR_ID.get(id);
        return { id, nombre: prod.nombre, precio: prod.precio, qty };
      });
      const total = items.reduce((s, l) => s + l.precio * l.qty, 0);
      const recibido = p.pago === 'efectivo' ? Math.max(p.recibido || total, total) : total;
      ventas.push({
        folio: folio++,
        fecha: f.toISOString(),
        tipo: p.tipo,
        mesa: p.mesa || null,
        direccion: p.tipo === 'domicilio' ? 'Av. Principal 123, Zona Central' : '',
        items,
        total,
        pago: p.pago,
        recibido,
        cambio: p.pago === 'efectivo' ? recibido - total : 0
      });
    });

    return { siguienteFolio: folio, ventas };
  }

  /* ---------- ventas ---------- */

  function registrarVenta(estado, datos) {
    const folio = estado.siguienteFolio++;
    const venta = {
      folio,
      fecha: new Date().toISOString(),
      tipo: datos.tipo,
      mesa: datos.tipo === 'mesa' ? datos.mesa : null,
      direccion: datos.tipo === 'domicilio' ? datos.direccion.trim() : '',
      items: datos.items.map((l) => {
        const p = POR_ID.get(l.id);
        return { id: l.id, nombre: p.nombre, precio: p.precio, qty: l.qty };
      }),
      total: datos.total,
      pago: datos.pago,
      recibido: datos.recibido,
      cambio: datos.cambio
    };
    estado.ventas.push(venta);
    guardarEstado(estado);
    return venta;
  }

  function filtrar(ventas, filtro) {
    if (filtro === 'hoy') return ventas.filter((v) => esHoy(v.fecha));
    if (filtro === '7d') return ventas.filter((v) => enVentana7(v.fecha));
    return ventas.slice();
  }

  function resumen(ventas) {
    const total = ventas.reduce((s, v) => s + v.total, 0);
    return {
      tickets: ventas.length,
      total,
      promedio: ventas.length ? total / ventas.length : 0,
      articulos: ventas.reduce((s, v) => s + v.items.reduce((a, l) => a + l.qty, 0), 0)
    };
  }

  /* ---------- recibo ---------- */

  const CODE39 = {
    '0': '000110100', '1': '100100001', '2': '001100001', '3': '101100000',
    '4': '000110001', '5': '100110000', '6': '001110000', '7': '000100101',
    '8': '100100100', '9': '001100100', 'A': '100001001', 'B': '001001001',
    'S': '001000110', '-': '010000101', '*': '010010100'
  };

  function codigoBarras(texto) {
    const cadena = '*' + texto.toUpperCase() + '*';
    let x = 0;
    const barras = [];
    [...cadena].forEach((ch, i) => {
      const patron = CODE39[ch] || CODE39['-'];
      for (let j = 0; j < 9; j++) {
        const ancho = patron[j] === '1' ? 3 : 1;
        if (j % 2 === 0) barras.push(`M${x} 0h${ancho}v30h-${ancho}z`);
        x += ancho;
      }
      if (i < cadena.length - 1) x += 1;
    });
    return `<svg viewBox="0 0 ${x} 30" preserveAspectRatio="none" aria-hidden="true"><path d="${barras.join('')}"/></svg>`;
  }

  function reciboHTML(v) {
    const lineas = v.items.map((l) =>
      `<li><span>${l.qty} × ${esc(l.nombre)}</span><span>${bs(l.precio * l.qty)}</span></li>`).join('');
    const ubicacion = v.tipo === 'mesa'
      ? 'Mesa ' + v.mesa
      : v.tipo === 'domicilio'
        ? 'Domicilio · ' + esc(v.direccion)
        : 'Para llevar';
    const d = new Date(v.fecha);
    const fecha = d.toLocaleDateString('es-BO', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `
      <article class="recibo" aria-label="Ticket ${v.folio}">
        <header class="recibo-cab">
          <div class="logo logo-mini" aria-hidden="true">SB</div>
          <h1>STOPBURGER</h1>
          <p class="recibo-sucursal">Sucursal Centro</p>
          <p class="recibo-folio">TICKET #${v.folio}</p>
          <p class="recibo-meta">${fecha} · ${hora.format(d)}</p>
        </header>
        <p class="recibo-ubicacion">${ubicacion}</p>
        <ul class="recibo-lineas">${lineas}</ul>
        <div class="recibo-total"><span>TOTAL</span><strong>${bs(v.total)}</strong></div>
        <div class="recibo-pago">
          <span>${PAGO[v.pago]}</span>
          ${v.pago === 'efectivo' ? `<span>Recibido ${bs(v.recibido)}</span>` : ''}
        </div>
        ${v.pago === 'efectivo' ? `<div class="recibo-cambio"><span>Cambio</span><span>${bs(v.cambio)}</span></div>` : ''}
        <footer class="recibo-pie">¡Gracias por tu visita!</footer>
        <div class="recibo-codigo" aria-hidden="true">
          <div class="recibo-barra">${codigoBarras('SB-' + v.folio)}</div>
          <span>SB-${v.folio} · CAJA 1</span>
        </div>
      </article>`;
  }

  /* ---------- POS ---------- */

  function iniciarPOS() {
    const estado = cargarEstado();
    const $ = (s) => document.querySelector(s);
    const contCategorias = $('#categorias');
    const contProductos = $('#productos');
    const contCarrito = $('#carrito');
    const contVacio = $('#carrito-vacio');
    const contTipoCampo = $('#tipo-campo');
    const vistaOrden = $('#vista-orden');
    const vistaPago = $('#vista-pago');
    const rail = $('#rail');

    let carrito = (leer(BORRADOR, []) || []).filter((l) => POR_ID.has(l.id) && l.qty > 0);
    let categoria = 'todo';
    let busqueda = '';
    let tipo = 'llevar';
    let mesa = 1;
    let direccion = '';
    let cobrando = false;
    let metodo = 'efectivo';
    let recibido = '';
    let aviso = '';
    let vaciarArmado = 0;

    function totalCarrito() {
      return carrito.reduce((s, l) => s + POR_ID.get(l.id).precio * l.qty, 0);
    }

    function cantidadCarrito() {
      return carrito.reduce((s, l) => s + l.qty, 0);
    }

    function guardarBorrador() {
      escribir(BORRADOR, carrito);
    }

    function renderCategorias() {
      if (!contCategorias) return;
      contCategorias.innerHTML = CATEGORIAS.map((c) =>
        `<button type="button" class="chip" data-cat="${c.id}" aria-pressed="${c.id === categoria}">${c.nombre}</button>`
      ).join('');
    }

    function renderProductos() {
      const texto = busqueda.trim().toLowerCase();
      const lista = texto
        ? PRODUCTOS.filter((p) => (p.nombre + ' ' + p.desc).toLowerCase().includes(texto))
        : categoria === 'todo'
          ? PRODUCTOS
          : PRODUCTOS.filter((p) => p.cat === categoria);
      if (!lista.length) {
        contProductos.innerHTML = `<p class="vacio-grid">No hay productos para “${esc(busqueda)}”.</p>`;
        return;
      }
      const enCarrito = new Map(carrito.map((l) => [l.id, l.qty]));
      const mostrarCategoria = !texto && categoria === 'todo';
      contProductos.innerHTML = lista.map((p) => `
        <button type="button" class="producto" data-add="${p.id}">
          ${enCarrito.get(p.id) ? `<span class="producto-qty" aria-hidden="true">×${enCarrito.get(p.id)}</span>` : ''}
          <span class="producto-cuerpo">
            <span class="producto-textos">
              ${mostrarCategoria ? `<span class="producto-cat">${CAT_NOMBRE.get(p.cat)}</span>` : ''}
              <span class="producto-nombre">${esc(p.nombre)}</span>
              ${p.desc ? `<span class="producto-desc">${esc(p.desc)}</span>` : ''}
            </span>
            <img class="producto-img" src="${imagenDe(p.id)}" alt="" width="56" height="56" decoding="async">
          </span>
          <span class="producto-pie">
            <span class="precio">${bs(p.precio)}</span>
            <span class="mas" aria-hidden="true">+</span>
          </span>
        </button>`).join('');
    }

    function actualizarCantidades() {
      if (!contProductos) return;
      const cantidades = new Map(carrito.map((l) => [l.id, l.qty]));
      contProductos.querySelectorAll('[data-add]').forEach((btn) => {
        const qty = cantidades.get(btn.dataset.add) || 0;
        let badge = btn.querySelector('.producto-qty');
        if (!qty) {
          if (badge) badge.remove();
          return;
        }
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'producto-qty';
          badge.setAttribute('aria-hidden', 'true');
          btn.appendChild(badge);
        }
        badge.textContent = '×' + qty;
      });
    }

    function renderCarrito() {
      const vacio = carrito.length === 0;
      contCarrito.hidden = vacio;
      contVacio.hidden = !vacio;
      contCarrito.innerHTML = carrito.map((l) => {
        const p = POR_ID.get(l.id);
        const nombre = esc(p.nombre);
        return `
          <div class="linea">
            <div class="linea-info">
              <strong>${nombre}</strong>
              <span>${bs(p.precio)} c/u</span>
            </div>
            <div class="paso" role="group" aria-label="Cantidad de ${nombre}">
              <button type="button" data-menos="${p.id}" aria-label="Quitar uno de ${nombre}">−</button>
              <span>${l.qty}</span>
              <button type="button" data-mas="${p.id}" aria-label="Agregar uno de ${nombre}">+</button>
            </div>
            <span class="linea-total">${bs(p.precio * l.qty)}</span>
          </div>`;
      }).join('');
      const total = totalCarrito();
      const cantidad = cantidadCarrito();
      $('#total').textContent = bs(total);
      $('#cantidad').textContent = cantidad;
      const cantidad2 = $('#cantidad-2');
      if (cantidad2) cantidad2.textContent = cantidad;
      const asa = $('#asa-resumen');
      if (asa) asa.textContent = vacio ? 'Orden vacía' : cantidad + ' art. · ' + bs(total);
      $('#cobrar').disabled = vacio;
      $('#cobrar').innerHTML = vacio ? 'COBRAR' : 'COBRAR <span class="importe">' + bs(total) + '</span>';
      $('#pago-total').textContent = bs(total);
      const pagoArticulos = $('#pago-articulos');
      if (pagoArticulos) pagoArticulos.textContent = cantidad;
      renderVaciado(vacio);
      actualizarCantidades();
      guardarBorrador();
    }

    function renderVaciado(vacio) {
      const btn = $('#vaciar');
      if (!btn) return;
      btn.hidden = vacio;
      if (Date.now() - vaciarArmado > 4000) {
        btn.textContent = 'Vaciar';
        btn.dataset.armado = '0';
      }
    }

    function actualizarResumenTipo() {
      const resumenTipo = document.querySelector('#tipo-resumen');
      if (resumenTipo) resumenTipo.textContent = tipo === 'mesa' ? 'Mesa ' + mesa : TIPO[tipo];
    }

    function renderTipo() {
      document.querySelectorAll('[data-tipo]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.tipo === tipo));
      });
      actualizarResumenTipo();
      if (tipo === 'mesa') {
        contTipoCampo.innerHTML = `
          <label class="mesa-campo" for="mesa">
            <span>Mesa</span>
            <input id="mesa" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="2" value="${mesa}" autocomplete="off" aria-label="Número de mesa, del 1 al 20">
            <span class="mesa-ayuda" aria-hidden="true">1–20</span>
          </label>`;
      } else if (tipo === 'domicilio') {
        contTipoCampo.innerHTML = `
          <label class="campo-dir">
            <span>Dirección de entrega</span>
            <input id="direccion" type="text" value="${esc(direccion)}" placeholder="Calle, número, zona" autocomplete="off">
          </label>`;
      } else {
        contTipoCampo.innerHTML = `<p class="nota-tipo">Se entrega en mostrador.</p>`;
      }
    }

    function renderPago() {
      vistaOrden.hidden = cobrando;
      vistaPago.hidden = !cobrando;
      rail.dataset.cobrando = String(cobrando);
      $('#vista-pago').querySelectorAll('[data-metodo]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.metodo === metodo));
      });
      $('#caja-efectivo').hidden = metodo !== 'efectivo';
      const n = Number(recibido || 0);
      $('#recibido-texto').textContent = bs(n);
      const total = totalCarrito();
      const cambio = n - total;
      const salida = $('#cambio');
      salida.classList.toggle('falta', metodo === 'efectivo' && (Boolean(aviso) || (n > 0 && cambio < 0)));
      salida.classList.toggle('ok', metodo === 'efectivo' && !aviso && n > 0 && cambio >= 0);
      salida.textContent = metodo !== 'efectivo'
        ? 'Cobro exacto, sin cambio.'
        : aviso || (n === 0
          ? 'Ingresa el efectivo recibido.'
          : cambio < 0
            ? 'Faltan ' + bs(-cambio)
            : 'Cambio ' + bs(cambio));
      const sugerencias = [...new Set([total, Math.ceil(total / 10) * 10, Math.ceil(total / 50) * 50, Math.ceil(total / 100) * 100])]
        .filter((x) => x >= total).slice(0, 4);
      const rapidos = $('#rapidos');
      rapidos.style.setProperty('--n', sugerencias.length);
      rapidos.innerHTML = sugerencias.map((x, i) =>
        `<button type="button" class="rapido" data-rapido="${x}" aria-label="${i === 0 ? 'Monto exacto' : 'Recibido'} ${bs(x)}">${i === 0 ? '<span class="rapido-etq">Exacto</span> ' : ''}<span class="rapido-monto">${bs(x)}</span></button>`
      ).join('');
      const btn = $('#confirmar');
      btn.innerHTML = 'COBRAR <span class="importe">' + bs(total) + '</span>';
      btn.disabled = carrito.length === 0 || (metodo === 'efectivo' && n < total);
      $('#aviso-pago').textContent = aviso;
      $('#aviso-pago').hidden = !aviso;
    }

    function renderTodo() {
      renderCarrito();
      renderTipo();
      if (cobrando) renderPago();
    }

    function abrirPago() {
      if (!carrito.length) return;
      cobrando = true;
      metodo = 'efectivo';
      recibido = '';
      aviso = '';
      renderPago();
    }

    function cerrarPago() {
      cobrando = false;
      aviso = '';
      renderPago();
    }

    function confirmarVenta() {
      const total = totalCarrito();
      const n = Number(recibido || 0);
      if (!carrito.length) return;
      if (metodo === 'efectivo' && n < total) {
        aviso = 'El efectivo recibido no alcanza el total.';
        renderPago();
        return;
      }
      if (tipo === 'domicilio' && !direccion.trim()) {
        cerrarPago();
        aviso = 'Agrega la dirección de entrega antes de cobrar.';
        document.querySelector('#direccion')?.focus();
        return;
      }
      const venta = registrarVenta(estado, {
        tipo,
        mesa,
        direccion,
        items: carrito,
        total,
        pago: metodo,
        recibido: metodo === 'efectivo' ? n : total,
        cambio: metodo === 'efectivo' ? n - total : 0
      });
      carrito = [];
      guardarBorrador();
      const sello = $('#sello');
      sello.hidden = false;
      requestAnimationFrame(() => sello.classList.add('activo'));
      window.setTimeout(() => {
        location.href = 'ticket.html?folio=' + venta.folio;
      }, 700);
    }

    function teclear(valor) {
      aviso = '';
      if (valor === 'C') { recibido = ''; renderPago(); return; }
      if (valor === '00') { recibido = recibido === '' ? '' : recibido + '00'; renderPago(); return; }
      if (valor === 'borrar') { recibido = recibido.slice(0, -1); renderPago(); return; }
      if (recibido.length >= 7) return;
      recibido = (recibido + valor).replace(/^0+(?=\d)/, '');
      renderPago();
    }

    /* eventos */

    renderCategorias();
    renderCarrito();
    renderTipo();
    /* Las fotos propias viven en IndexedDB: el menú se pinta cuando ya se leyeron. */
    cargarImagenes().then(renderProductos);
    escucharCambioImagenes(renderProductos);
    /* Si en otra pestaña se crea, edita o elimina un producto, el menú y la orden se actualizan. */
    escucharCambioCatalogo(() => {
      carrito = carrito.filter((l) => POR_ID.has(l.id));
      renderProductos();
      renderCarrito();
      if (cobrando) renderPago();
    });
    const folioEl = $('#folio-nuevo');
    if (folioEl) folioEl.textContent = '#' + estado.siguienteFolio;
    const folioPago = $('#pago-folio');
    if (folioPago) folioPago.textContent = '#' + estado.siguienteFolio;

    const buscar = $('#buscar');
    if (buscar) {
      buscar.addEventListener('input', () => {
        busqueda = buscar.value;
        renderProductos();
      });
    }

    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-cat],[data-add],[data-mas],[data-menos],[data-tipo],[data-metodo],[data-rapido],[data-tecla],[data-vaciar],[data-cancelar],[data-confirmar],[data-cerrar-pago]');
      if (!el) return;

      if (el.dataset.cat) {
        categoria = el.dataset.cat;
        busqueda = '';
        if (buscar) buscar.value = '';
        renderCategorias();
        renderProductos();
        return;
      }

      if (el.dataset.add) {
        const id = el.dataset.add;
        const linea = carrito.find((l) => l.id === id);
        if (linea) linea.qty = Math.min(linea.qty + 1, 30);
        else carrito.push({ id, qty: 1 });
        renderCarrito();
        return;
      }

      if (el.dataset.mas || el.dataset.menos) {
        const id = el.dataset.mas || el.dataset.menos;
        const i = carrito.findIndex((l) => l.id === id);
        if (i < 0) return;
        if (el.dataset.mas) carrito[i].qty = Math.min(carrito[i].qty + 1, 30);
        else carrito[i].qty -= 1;
        if (carrito[i].qty <= 0) carrito.splice(i, 1);
        renderCarrito();
        return;
      }

      if (el.dataset.tipo) {
        tipo = el.dataset.tipo;
        aviso = '';
        renderTipo();
        return;
      }

      if (el.dataset.metodo) {
        metodo = el.dataset.metodo;
        aviso = '';
        renderPago();
        return;
      }

      if (el.dataset.rapido) {
        recibido = String(el.dataset.rapido);
        aviso = '';
        renderPago();
        return;
      }

      if (el.dataset.tecla) {
        teclear(el.dataset.tecla);
        return;
      }

      if (el.dataset.vaciar !== undefined) {
        if (el.dataset.armado === '1' || Date.now() - vaciarArmado < 4000) {
          carrito = [];
          vaciarArmado = 0;
          renderCarrito();
        } else {
          vaciarArmado = Date.now();
          el.dataset.armado = '1';
          el.textContent = '¿Vaciar?';
          window.setTimeout(() => {
            if (Date.now() - vaciarArmado >= 4000) {
              el.dataset.armado = '0';
              el.textContent = 'Vaciar';
            }
          }, 4100);
        }
        return;
      }

      if (el.dataset.cancelar !== undefined) { cerrarPago(); return; }
      if (el.dataset.confirmar !== undefined) { confirmarVenta(); return; }
    });

    document.addEventListener('input', (ev) => {
      if (ev.target.id === 'direccion') {
        direccion = ev.target.value;
        return;
      }
      if (ev.target.id === 'mesa') {
        const input = ev.target;
        let valor = input.value.replace(/\D/g, '').slice(0, 2);
        if (valor !== '' && Number(valor) > 20) valor = '20';
        if (input.value !== valor) input.value = valor;
        if (valor !== '' && Number(valor) >= 1) mesa = Number(valor);
        actualizarResumenTipo();
      }
    });

    document.addEventListener('change', (ev) => {
      if (ev.target.id !== 'mesa') return;
      const n = Number(ev.target.value);
      mesa = Number.isFinite(n) && n > 0 ? Math.min(20, Math.max(1, n)) : Math.max(1, mesa);
      ev.target.value = String(mesa);
      actualizarResumenTipo();
    });

    $('#cobrar').addEventListener('click', abrirPago);

    const asa = document.querySelector('[data-abrir-orden]');
    if (asa) {
      asa.addEventListener('click', () => {
        const abierta = rail.classList.toggle('abierta');
        asa.setAttribute('aria-expanded', String(abierta));
        const ver = asa.querySelector('.asa-ver');
        if (ver) ver.textContent = abierta ? 'Cerrar' : 'Ver orden';
      });
    }

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (cobrando) cerrarPago();
        return;
      }
      if (ev.key === 'Enter' && ev.target.id === 'mesa') {
        ev.preventDefault();
        ev.target.blur();
        return;
      }
      if (ev.key === 'Enter' && !ev.target.closest('input')) {
        ev.preventDefault();
        if (cobrando) confirmarVenta();
        else abrirPago();
        return;
      }
      if (!cobrando || metodo !== 'efectivo') return;
      if (ev.target.closest('input')) return;
      if (/^[0-9]$/.test(ev.key)) { ev.preventDefault(); teclear(ev.key); }
      else if (ev.key === 'Backspace') { ev.preventDefault(); teclear('borrar'); }
    });

  }

  /* ---------- reloj ---------- */

  function iniciarReloj() {
    const relojes = document.querySelectorAll('[data-reloj]');
    if (!relojes.length) return;
    const pintar = () => {
      const t = hora.format(new Date());
      relojes.forEach((r) => { r.textContent = t; });
    };
    pintar();
    window.setInterval(pintar, 30000);
  }

  /* ---------- ticket ---------- */

  function iniciarTicket() {
    const estado = cargarEstado();
    const cont = document.getElementById('recibo');
    const folio = Number(new URLSearchParams(location.search).get('folio'));
    const venta = estado.ventas.find((v) => v.folio === folio) || estado.ventas[estado.ventas.length - 1];
    if (!venta) {
      cont.innerHTML = `
        <div class="vacio-pagina">
          <svg class="vacio-marca" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8h28v46l-4.7-3-4.6 3-4.7-3-4.7 3-4.6-3L18 54V8Z"/>
            <path d="M25 20h14M25 27h14M25 34h9"/>
          </svg>
          <h2>Todavía no hay tickets</h2>
          <p>Cuando cobres una orden, el ticket aparece aquí listo para imprimir.</p>
          <a class="btn" href="index.html">Ir a vender</a>
        </div>`;
      return;
    }
    cont.innerHTML = reciboHTML(venta);
    document.title = 'Ticket #' + venta.folio + ' · StopBurger';
    document.getElementById('imprimir').addEventListener('click', () => window.print());

    /* El recibo y las acciones deben caber juntos en la ventana sin scroll.
       Se mide el espacio real y solo se reduce la escala si hace falta. */
    const recibo = cont.querySelector('.recibo');
    const pagina = document.querySelector('.ticket-pagina');
    if (!recibo || !pagina) return;
    const acciones = pagina.querySelector('.acciones-ticket');
    let cuadro = 0;

    function ajustarRecibo() {
      recibo.style.zoom = '1';
      const estilo = getComputedStyle(pagina);
      const padX = parseFloat(estilo.paddingLeft) + parseFloat(estilo.paddingRight);
      const padY = parseFloat(estilo.paddingTop) + parseFloat(estilo.paddingBottom);
      const gap = parseFloat(estilo.rowGap) || 0;
      const enColumna = estilo.flexDirection === 'column';
      const cajaAcciones = acciones ? acciones.getBoundingClientRect() : { width: 0, height: 0 };
      const anchoDisponible = pagina.clientWidth - padX - (enColumna ? 0 : cajaAcciones.width + gap);
      const altoDisponible = pagina.clientHeight - padY - (enColumna ? cajaAcciones.height + gap : 0);
      const escala = Math.min(1, anchoDisponible / recibo.offsetWidth, altoDisponible / recibo.offsetHeight);
      if (Number.isFinite(escala) && escala > 0 && escala < 1) {
        recibo.style.zoom = String(Math.max(0.5, Math.floor(escala * 1000) / 1000));
      }
    }

    function programarAjuste() {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(ajustarRecibo);
    }

    window.addEventListener('resize', programarAjuste);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(programarAjuste);
    programarAjuste();
  }

  /* ---------- ventas ---------- */

  function iniciarVentas() {
    const estado = cargarEstado();
    let filtro = 'hoy';
    const tbody = document.getElementById('filas');
    const botones = document.querySelectorAll('[data-filtro]');

    function pintar() {
      const lista = filtrar(estado.ventas, filtro).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
      const r = resumen(lista);
      document.getElementById('kpi-tickets').textContent = r.tickets;
      document.getElementById('kpi-total').textContent = bs(r.total);
      document.getElementById('kpi-promedio').textContent = bs(r.promedio);
      document.getElementById('kpi-articulos').textContent = r.articulos;
      document.getElementById('tabla-total').textContent = bs(r.total);

      botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));

      if (!lista.length) {
        tbody.innerHTML = '';
        document.getElementById('tabla').hidden = true;
        document.getElementById('tabla-vacia').hidden = false;
        return;
      }
      document.getElementById('tabla').hidden = false;
      document.getElementById('tabla-vacia').hidden = true;
      tbody.innerHTML = lista.map((v) => {
        const d = new Date(v.fecha);
        const items = v.items.reduce((s, l) => s + l.qty, 0);
        const resumenItems = v.items.slice(0, 2).map((l) => l.nombre).join(', ') + (v.items.length > 2 ? ' +' + (v.items.length - 2) : '');
        const ubic = v.tipo === 'mesa' ? 'Mesa ' + v.mesa : TIPO[v.tipo];
        return `<tr>
          <td class="mono"><a class="folio" href="ticket.html?folio=${v.folio}">#${v.folio}</a></td>
          <td class="mono">${hora.format(d)}<span class="celda-fecha">${fechaCorta.format(d).replace('.', '')}</span></td>
          <td>${ubic}</td>
          <td class="celda-items"><span>${esc(resumenItems)}</span><em>${items} art.</em></td>
          <td><span class="pago-punto mix-${v.pago}"></span>${PAGO[v.pago]}</td>
          <td class="mono num">${bs(v.total)}</td>
          <td><a class="ver" href="ticket.html?folio=${v.folio}">Ver</a></td>
        </tr>`;
      }).join('');
    }

    document.querySelectorAll('[data-filtro]').forEach((b) => {
      b.addEventListener('click', () => { filtro = b.dataset.filtro; pintar(); });
    });
    pintar();

    const reiniciar = document.getElementById('reiniciar');
    if (reiniciar) {
      reiniciar.addEventListener('click', () => {
        if (reiniciar.dataset.armado === '1') {
          localStorage.removeItem(CLAVE);
          localStorage.removeItem(BORRADOR);
          location.reload();
        } else {
          reiniciar.dataset.armado = '1';
          reiniciar.textContent = '¿Reiniciar datos demo?';
        }
      });
    }
  }

  /* ---------- reportes ---------- */

  function iniciarReportes() {
    const estado = cargarEstado();
    const ventas = estado.ventas;
    const hoy = ventas.filter((v) => esHoy(v.fecha));
    const siete = ventas.filter((v) => enVentana7(v.fecha));
    const rh = resumen(hoy);
    const r7 = resumen(siete);

    document.getElementById('kpi-hoy').textContent = bs(rh.total);
    document.getElementById('kpi-hoy-sub').textContent = rh.tickets + (rh.tickets === 1 ? ' ticket' : ' tickets');
    document.getElementById('kpi-semana').textContent = bs(r7.total);
    document.getElementById('kpi-semana-sub').textContent = r7.tickets + ' tickets en 7 días';
    document.getElementById('kpi-promedio').textContent = bs(r7.promedio);
    document.getElementById('kpi-promedio-sub').textContent = 'por ticket';

    const conteo = new Map();
    siete.forEach((v) => v.items.forEach((l) => {
      conteo.set(l.nombre, (conteo.get(l.nombre) || 0) + l.qty);
    }));
    const ranking = [...conteo.entries()].sort((a, b) => b[1] - a[1]);
    const estrella = ranking[0];
    document.getElementById('kpi-estrella').textContent = estrella ? estrella[0] : '—';
    document.getElementById('kpi-estrella-sub').textContent = estrella ? estrella[1] + ' vendidos' : 'sin ventas';

    // serie de 7 días
    const dias = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      const clave = claveDia(d);
      const total = siete.filter((v) => claveDia(v.fecha) === clave).reduce((s, v) => s + v.total, 0);
      dias.push({ d, total });
    }
    const maxDia = Math.max(...dias.map((x) => x.total), 1);
    const grafico = document.getElementById('grafico-dias');
    grafico.innerHTML = dias.map((x, i) => {
      const alto = x.total ? Math.max(6, Math.round((x.total / maxDia) * 100)) : 0;
      const etiqueta = diaCorto.format(x.d).replace('.', '') + ' ' + x.d.getDate();
      return `<div class="barra-col" title="${etiqueta}: ${bs(x.total)}" data-hoy="${i === dias.length - 1 ? '1' : '0'}">
        <span class="barra-valor">${x.total ? x.total.toLocaleString('es-BO') : ''}</span>
        <span class="barra-pista"><span class="barra" style="--alto:${alto}%" data-vacio="${x.total ? '0' : '1'}"></span></span>
        <span class="barra-dia">${etiqueta}</span>
      </div>`;
    }).join('');

    // top productos
    const top = ranking.slice(0, 5);
    const maxQty = Math.max(...top.map((x) => x[1]), 1);
    document.getElementById('top-productos').innerHTML = top.length ? top.map(([nombre, qty], i) => `
      <li class="top-item">
        <span class="top-puesto">${i + 1}</span>
        <div class="top-info">
          <div class="top-nombre"><span>${esc(nombre)}</span><b>${qty} uds</b></div>
          <span class="top-pista"><span class="top-barra" style="--ancho:${Math.round((qty / maxQty) * 100)}%"></span></span>
        </div>
      </li>`).join('') : '<li class="vacio-lista">Sin ventas en los últimos 7 días.</li>';

    // métodos de pago
    const metodos = ['efectivo', 'tarjeta', 'qr'];
    const totalMetodos = siete.length || 1;
    const cuenta = metodos.map((m) => siete.filter((v) => v.pago === m).length);
    document.getElementById('mix-pagos').innerHTML = metodos.map((m, i) => `
      <span class="mix-seg mix-${m}" style="--ancho:${(cuenta[i] / totalMetodos) * 100}%"></span>`).join('');
    document.getElementById('leyenda-pagos').innerHTML = metodos.map((m, i) => `
      <li><span class="punto mix-${m}"></span>${PAGO[m]} <b>${cuenta[i]}</b> <em>${Math.round((cuenta[i] / totalMetodos) * 100)}%</em></li>`).join('');

    // tipos de orden
    const tipos = ['mesa', 'llevar', 'domicilio'];
    const totalTipos = siete.length || 1;
    const porTipo = tipos.map((t) => {
      const lista = siete.filter((v) => v.tipo === t);
      return { t, n: lista.length, total: lista.reduce((s, v) => s + v.total, 0) };
    });
    const maxTipo = Math.max(...porTipo.map((x) => x.total), 1);
    document.getElementById('tipos-orden').innerHTML = porTipo.map((x) => `
      <li class="tipo-item">
        <div class="tipo-fila"><span>${TIPO[x.t]}</span><b>${x.n}</b></div>
        <span class="tipo-pista"><span class="tipo-barra" style="--ancho:${Math.round((x.total / maxTipo) * 100)}%"></span></span>
        <em>${bs(x.total)}</em>
      </li>`).join('');

    const reiniciar = document.getElementById('reiniciar');
    if (reiniciar) {
      reiniciar.addEventListener('click', () => {
        if (reiniciar.dataset.armado === '1') {
          localStorage.removeItem(CLAVE);
          localStorage.removeItem(BORRADOR);
          location.reload();
        } else {
          reiniciar.dataset.armado = '1';
          reiniciar.textContent = '¿Reiniciar datos demo?';
        }
      });
    }
  }

  /* ---------- productos: catálogo e imágenes ---------- */

  function iniciarProductos() {
    const cont = document.getElementById('fichas');
    const contFiltros = document.getElementById('filtro-cat');
    const contadorEl = document.getElementById('contador-fotos');
    const quitarTodas = document.getElementById('quitar-todas');
    const avisos = new Map();
    let categoria = 'todo';

    function pintarFiltros() {
      contFiltros.innerHTML = CATEGORIAS.map((c) =>
        `<button type="button" class="chip" data-filtro-cat="${c.id}" aria-pressed="${c.id === categoria}">${c.nombre}</button>`
      ).join('');
    }

    function fichaHTML(p) {
      const propia = tieneImagenPropia(p.id);
      const aviso = avisos.get(p.id);
      return `
        <article class="ficha" data-ficha="${p.id}" data-propio="${p.propio ? '1' : '0'}" tabindex="-1">
          <div class="ficha-foto" data-soltar="${p.id}">
            <img src="${imagenDe(p.id)}" alt="${esc(p.nombre)}" width="240" height="240" decoding="async">
            <span class="ficha-origen" data-propia="${propia ? '1' : '0'}">${propia ? 'Foto propia' : 'Ilustración'}</span>
          </div>
          <div class="ficha-datos">
            <div class="ficha-cat-fila">
              <span class="producto-cat">${CAT_NOMBRE.get(p.cat)}${p.propio ? ' · <b class="ficha-creado" title="Creado en esta caja">Propio</b>' : ''}</span>
              ${p.propio ? `<button class="btn-texto btn-editar" type="button" data-editar="${p.id}" aria-label="Editar ${esc(p.nombre)}">Editar</button>` : ''}
            </div>
            <h2 class="ficha-nombre">${esc(p.nombre)}</h2>
            <p class="ficha-meta"><span class="mono">${bs(p.precio)}</span>${p.desc ? ' · ' + esc(p.desc) : ''}</p>
          </div>
          <div class="ficha-acciones">
            <label class="btn btn-linea btn-subir">
              <input class="solo-lectores" type="file" accept="image/*" data-subir="${p.id}" aria-label="${propia ? 'Cambiar' : 'Subir'} la imagen de ${esc(p.nombre)}">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
              ${propia ? 'Cambiar' : 'Subir imagen'}
            </label>
            ${propia ? `<button class="btn-texto" type="button" data-quitar="${p.id}">Quitar foto</button>` : ''}
          </div>
          <p class="ficha-aviso" role="status" data-tipo="${aviso ? aviso.tipo : ''}">${aviso ? esc(aviso.texto) : ''}</p>
        </article>`;
    }

    function pintar() {
      const lista = categoria === 'todo' ? PRODUCTOS : PRODUCTOS.filter((p) => p.cat === categoria);
      cont.innerHTML = lista.map(fichaHTML).join('');
      const propias = PRODUCTOS.filter((p) => tieneImagenPropia(p.id)).length;
      const creados = PRODUCTOS.filter((p) => p.propio).length;
      contadorEl.textContent = PRODUCTOS.length + ' productos'
        + (creados ? ' · ' + creados + (creados === 1 ? ' creado aquí' : ' creados aquí') : '')
        + ' · ' + (propias ? propias + ' con foto propia' : 'todos con ilustración');
      quitarTodas.hidden = propias === 0;
      quitarTodas.dataset.armado = '0';
      quitarTodas.textContent = 'Quitar todas las fotos';
    }

    function avisar(id, tipo, texto) {
      avisos.set(id, { tipo, texto });
      window.setTimeout(() => {
        if (avisos.get(id) && avisos.get(id).texto === texto) {
          avisos.delete(id);
          const el = cont.querySelector(`[data-ficha="${id}"] .ficha-aviso`);
          if (el) { el.textContent = ''; el.dataset.tipo = ''; }
        }
      }, 5000);
    }

    async function subir(id, archivo) {
      const ficha = cont.querySelector(`[data-ficha="${id}"]`);
      if (ficha) {
        ficha.setAttribute('aria-busy', 'true');
        const el = ficha.querySelector('.ficha-aviso');
        el.dataset.tipo = '';
        el.textContent = 'Procesando imagen…';
      }
      try {
        const blob = await prepararImagen(archivo);
        await guardarImagen(id, blob);
        avisar(id, 'ok', 'Foto guardada (' + Math.max(1, Math.round(blob.size / 1024)) + ' KB).');
      } catch (e) {
        avisar(id, 'error', e && e.message ? e.message : 'No se pudo guardar la imagen.');
      }
      pintar();
      const boton = cont.querySelector(`[data-subir="${id}"]`);
      if (boton) boton.focus();
    }

    cont.addEventListener('change', (ev) => {
      const input = ev.target.closest('[data-subir]');
      if (!input || !input.files || !input.files[0]) return;
      subir(input.dataset.subir, input.files[0]);
    });

    cont.addEventListener('click', async (ev) => {
      const editar = ev.target.closest('[data-editar]');
      if (editar) { abrirDialogo(editar.dataset.editar); return; }
      const quitar = ev.target.closest('[data-quitar]');
      if (!quitar) return;
      const id = quitar.dataset.quitar;
      try {
        await borrarImagen(id);
        avisar(id, 'ok', 'Vuelve a usar la ilustración.');
      } catch (e) {
        avisar(id, 'error', 'No se pudo quitar la foto.');
      }
      pintar();
    });

    /* Arrastrar y soltar una imagen sobre la foto de un producto. */
    cont.addEventListener('dragover', (ev) => {
      const zona = ev.target.closest('[data-soltar]');
      if (!zona || !ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return;
      ev.preventDefault();
      ev.dataTransfer.dropEffect = 'copy';
      zona.classList.add('soltando');
    });
    cont.addEventListener('dragleave', (ev) => {
      const zona = ev.target.closest('[data-soltar]');
      if (zona && !zona.contains(ev.relatedTarget)) zona.classList.remove('soltando');
    });
    cont.addEventListener('drop', (ev) => {
      const zona = ev.target.closest('[data-soltar]');
      if (!zona) return;
      ev.preventDefault();
      zona.classList.remove('soltando');
      const archivo = ev.dataTransfer && ev.dataTransfer.files[0];
      if (archivo) subir(zona.dataset.soltar, archivo);
    });
    /* Evita que soltar fuera de una ficha abra la imagen en la pestaña. */
    window.addEventListener('dragover', (ev) => ev.preventDefault());
    window.addEventListener('drop', (ev) => ev.preventDefault());

    contFiltros.addEventListener('click', (ev) => {
      const chip = ev.target.closest('[data-filtro-cat]');
      if (!chip) return;
      categoria = chip.dataset.filtroCat;
      pintarFiltros();
      pintar();
    });

    quitarTodas.addEventListener('click', async () => {
      if (quitarTodas.dataset.armado !== '1') {
        quitarTodas.dataset.armado = '1';
        quitarTodas.textContent = '¿Quitar todas las fotos?';
        return;
      }
      try {
        await borrarTodasLasImagenes();
      } catch (e) {
        /* se vuelve a pintar con lo que haya */
      }
      pintar();
    });

    /* --- crear / editar / eliminar productos --- */

    const dialogo = document.getElementById('dialogo-producto');
    const form = document.getElementById('form-producto');
    const campos = form.elements;
    const tituloDialogo = document.getElementById('dialogo-titulo');
    const errorEl = document.getElementById('form-error');
    const fotoNombre = document.getElementById('foto-nombre');
    const guardarBtn = document.getElementById('guardar-producto');
    const eliminarBtn = document.getElementById('eliminar-producto');
    let editando = null;

    campos.cat.innerHTML = CATS_PRODUCTO.map((c) => `<option value="${c.id}">${c.nombre}</option>`).join('');

    function mostrarError(texto) {
      errorEl.textContent = texto;
      errorEl.hidden = !texto;
    }

    function desarmarEliminar() {
      eliminarBtn.dataset.armado = '0';
      eliminarBtn.textContent = 'Eliminar producto';
    }

    function abrirDialogo(id) {
      const p = id ? POR_ID.get(id) : null;
      if (id && (!p || !p.propio)) return;
      editando = p ? p.id : null;
      form.reset();
      campos.nombre.value = p ? p.nombre : '';
      campos.cat.value = p ? p.cat : (categoria !== 'todo' ? categoria : 'hamburguesas');
      campos.precio.value = p ? String(p.precio) : '';
      campos.desc.value = p ? p.desc : '';
      fotoNombre.textContent = p && tieneImagenPropia(p.id) ? 'Cambiar foto' : 'Elegir foto';
      tituloDialogo.textContent = p ? 'Editar producto' : 'Nuevo producto';
      guardarBtn.textContent = p ? 'Guardar cambios' : 'Crear producto';
      eliminarBtn.hidden = !p;
      desarmarEliminar();
      mostrarError('');
      dialogo.showModal();
      campos.nombre.focus();
    }

    function mostrarFicha(p, tipo, texto) {
      avisar(p.id, tipo, texto);
      if (categoria !== 'todo' && categoria !== p.cat) {
        categoria = p.cat;
        pintarFiltros();
      }
      pintar();
      const ficha = cont.querySelector(`[data-ficha="${p.id}"]`);
      if (ficha) {
        ficha.scrollIntoView({ block: 'center', behavior: 'smooth' });
        ficha.focus({ preventScroll: true });
      }
    }

    document.getElementById('nuevo-producto').addEventListener('click', () => abrirDialogo(null));

    dialogo.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-cerrar-dialogo]')) dialogo.close();
    });

    /* Solo números enteros en el precio. */
    campos.precio.addEventListener('input', () => {
      const limpio = campos.precio.value.replace(/\D/g, '').slice(0, 4);
      if (campos.precio.value !== limpio) campos.precio.value = limpio;
    });

    campos.foto.addEventListener('change', () => {
      const archivo = campos.foto.files && campos.foto.files[0];
      fotoNombre.textContent = archivo ? archivo.name : 'Elegir foto';
    });

    form.addEventListener('input', () => { if (!errorEl.hidden) mostrarError(''); });

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const datos = { nombre: campos.nombre.value, cat: campos.cat.value, precio: campos.precio.value, desc: campos.desc.value };
      const archivo = campos.foto.files && campos.foto.files[0];
      guardarBtn.disabled = true;
      try {
        validarProducto(datos, editando || undefined);
        /* La foto se procesa antes de guardar: si no sirve, no se crea nada. */
        const blob = archivo ? await prepararImagen(archivo) : null;
        const p = editando ? editarProducto(editando, datos) : crearProducto(datos);
        let tipo = 'ok';
        let texto = editando ? 'Cambios guardados.' : 'Producto creado: ya aparece en Vender.';
        if (blob) {
          try {
            await guardarImagen(p.id, blob);
          } catch (e) {
            tipo = 'error';
            texto += ' La foto no se pudo guardar.';
          }
        }
        dialogo.close();
        mostrarFicha(p, tipo, texto);
      } catch (e) {
        mostrarError(e && e.message ? e.message : 'No se pudo guardar el producto.');
      } finally {
        guardarBtn.disabled = false;
      }
    });

    eliminarBtn.addEventListener('click', async () => {
      const p = POR_ID.get(editando);
      if (!p) { dialogo.close(); return; }
      if (eliminarBtn.dataset.armado !== '1') {
        eliminarBtn.dataset.armado = '1';
        eliminarBtn.textContent = '¿Seguro? Toca otra vez para eliminar';
        return;
      }
      eliminarProducto(p.id);
      try { await borrarImagen(p.id); } catch (e) { /* sin foto que borrar */ }
      dialogo.close();
      pintar();
      contadorEl.textContent = '“' + p.nombre + '” se eliminó. Las ventas anteriores lo conservan. ' + contadorEl.textContent;
      document.getElementById('nuevo-producto').focus();
    });

    pintarFiltros();
    cargarImagenes().then(pintar);
    escucharCambioImagenes(pintar);
    escucharCambioCatalogo(() => {
      if (editando && !POR_ID.has(editando) && dialogo.open) dialogo.close();
      pintar();
    });
  }

  /* ---------- arranque ---------- */

  document.addEventListener('DOMContentLoaded', () => {
    iniciarReloj();
    const pagina = document.body.dataset.page;
    if (pagina === 'pos') iniciarPOS();
    else if (pagina === 'ticket') iniciarTicket();
    else if (pagina === 'ventas') iniciarVentas();
    else if (pagina === 'reportes') iniciarReportes();
    else if (pagina === 'productos') iniciarProductos();
  });
})();
