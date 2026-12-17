/* StopBurger — datos, carrito y render. Sin dependencias.
   Productos, fotos, ventas y usuarios viven en el servidor (backend/, API en /api).
   En el navegador solo queda la orden en curso (borrador), para no perderla al recargar. */
(() => {
  'use strict';

  const BORRADOR = 'stopburger_borrador_v1';
  const CANAL = 'stopburger_cambios';

  const CATEGORIAS = [
    { id: 'todo', nombre: 'Todo' },
    { id: 'combos', nombre: 'Combos' },
    { id: 'hamburguesas', nombre: 'Hamburguesas' },
    { id: 'acompanamientos', nombre: 'Acompañamientos' },
    { id: 'bebidas', nombre: 'Bebidas' },
    { id: 'postres', nombre: 'Postres' }
  ];

  /* Catálogo cargado del servidor: menú de fábrica (16 productos) + los creados
     por el administrador (propio: true), agrupados por categoría. */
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

  /* ---------- almacenamiento local (solo la orden en curso) ---------- */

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

  /* ---------- servidor ---------- */

  let SESION = null;
  const esAdmin = () => !!SESION && SESION.rol === 'admin';

  function irAlLogin() {
    const actual = location.pathname.split('/').pop() + location.search;
    const volver = actual && !/^login\.html/.test(actual) ? '?volver=' + encodeURIComponent(actual) : '';
    location.replace('login.html' + volver);
  }

  /* fetch a /api con la cookie de sesión. Devuelve el JSON o lanza un Error con
     el mensaje del servidor (error.estado = código HTTP). */
  async function api(ruta, { metodo = 'GET', json, cuerpo, tipo, sinRedirigir = false } = {}) {
    const init = { method: metodo, headers: { Accept: 'application/json' }, credentials: 'same-origin' };
    if (json !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(json);
    } else if (cuerpo !== undefined) {
      init.headers['Content-Type'] = tipo || 'application/octet-stream';
      init.body = cuerpo;
    }
    let res;
    try {
      res = await fetch('api/' + ruta, init);
    } catch (e) {
      throw new Error('Sin conexión con el servidor. Revisa la red e intenta de nuevo.');
    }
    if (res.status === 401 && !sinRedirigir) {
      irAlLogin();
      const error = new Error('Tu sesión terminó. Vuelve a ingresar.');
      error.estado = 401;
      throw error;
    }
    if (res.status === 204) return null;
    const datos = await res.json().catch(() => null);
    if (!res.ok) {
      const error = new Error((datos && datos.error) || 'El servidor respondió con un error (' + res.status + ').');
      error.estado = res.status;
      throw error;
    }
    return datos;
  }

  /* Aviso fijo arriba de la página cuando falla la carga (sin servidor, sin red). */
  function avisoGlobal(mensaje) {
    let caja = document.getElementById('aviso-global');
    if (!caja) {
      caja = document.createElement('div');
      caja.id = 'aviso-global';
      caja.className = 'aviso-global no-print';
      caja.setAttribute('role', 'alert');
      document.body.appendChild(caja);
    }
    caja.innerHTML = `<span>${esc(mensaje)}</span><button type="button" class="btn btn-linea">Reintentar</button>`;
    caja.querySelector('button').addEventListener('click', () => location.reload());
  }

  async function cargarSesion() {
    const r = await api('auth/sesion');
    SESION = r.usuario;
    document.body.dataset.rol = SESION.rol;
    const caja = document.querySelector('[data-sesion]');
    if (!caja) return;
    caja.querySelector('[data-sesion-nombre]').textContent = SESION.nombre;
    caja.querySelector('[data-salir]').setAttribute('aria-label', 'Cerrar la sesión de ' + SESION.nombre);
    caja.hidden = false;
    caja.querySelector('[data-salir]').addEventListener('click', async () => {
      try { await api('auth/salir', { metodo: 'POST', json: {}, sinRedirigir: true }); } catch (e) { /* sale igual */ }
      escribir(BORRADOR, []);
      location.replace('login.html');
    });
  }

  /* ---------- catálogo ---------- */

  const NOMBRE_MAX = 40;
  const DESC_MAX = 60;
  const PRECIO_MAX = 9999;
  const CATS_PRODUCTO = CATEGORIAS.filter((c) => c.id !== 'todo');
  const normalizar = (t) => String(t || '').trim().replace(/\s+/g, ' ');

  /* Rearma PRODUCTOS y POR_ID con lo que tiene el servidor, agrupado por categoría. */
  async function cargarCatalogo() {
    const lista = await api('productos');
    PRODUCTOS.length = 0;
    CATS_PRODUCTO.forEach((c) => PRODUCTOS.push(...lista.filter((p) => p.cat === c.id)));
    POR_ID.clear();
    PRODUCTOS.forEach((p) => POR_ID.set(p.id, p));
  }

  /* Validación inmediata en el formulario; el servidor vuelve a validar al guardar. */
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

  async function crearProducto(datos) {
    const nuevo = await api('productos', { metodo: 'POST', json: validarProducto(datos) });
    await cargarCatalogo();
    avisarCambio();
    return POR_ID.get(nuevo.id) || nuevo;
  }

  async function editarProducto(id, datos) {
    const actual = POR_ID.get(id);
    if (!actual || !actual.propio) throw new Error('Solo se pueden editar los productos creados aquí.');
    await api('productos/' + encodeURIComponent(id), { metodo: 'PUT', json: validarProducto(datos, id) });
    await cargarCatalogo();
    avisarCambio();
    return POR_ID.get(id);
  }

  async function eliminarProducto(id) {
    const actual = POR_ID.get(id);
    if (!actual || !actual.propio) return;
    await api('productos/' + encodeURIComponent(id), { metodo: 'DELETE' });
    await cargarCatalogo();
    avisarCambio();
  }

  /* Otras pestañas de este navegador se enteran al instante; otros equipos,
     al volver a la pestaña (como mucho cada 30 s) o al recargar. */
  let canalCambios = null;
  function canal() {
    if (!canalCambios && 'BroadcastChannel' in window) canalCambios = new BroadcastChannel(CANAL);
    return canalCambios;
  }

  function avisarCambio() {
    const c = canal();
    if (c) c.postMessage('catalogo');
  }

  function escucharCambios(alCambiar) {
    const recargar = () => cargarCatalogo().then(alCambiar).catch(() => { /* se reintenta luego */ });
    const c = canal();
    if (c) c.onmessage = recargar;
    let ultima = Date.now();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden || Date.now() - ultima < 30000) return;
      ultima = Date.now();
      recargar();
    });
  }

  /* ---------- imágenes de productos ----------
     Cada producto trae una ilustración en assets/img/productos/<id>.svg.
     Las fotos que sube el administrador se recortan en cuadrado y se comprimen
     en el navegador, y se guardan en el servidor. */

  const IMG_BASE = 'assets/img/productos/';
  const IMG_LADO = 480;
  const IMG_MAX_BYTES = 15 * 1024 * 1024;

  /* Los productos creados usan una ilustración genérica de su categoría. */
  const imagenPorDefecto = (id) => {
    const p = POR_ID.get(id);
    return IMG_BASE + (p && p.propio ? 'nuevo-' + p.cat : id) + '.svg';
  };
  const imagenDe = (id) => {
    const p = POR_ID.get(id);
    return (p && p.imagen) || imagenPorDefecto(id);
  };
  const tieneImagenPropia = (id) => {
    const p = POR_ID.get(id);
    return !!(p && p.imagen);
  };

  async function guardarImagen(id, blob) {
    const p = await api('productos/' + encodeURIComponent(id) + '/imagen', {
      metodo: 'PUT', cuerpo: blob, tipo: blob.type || 'image/webp'
    });
    const actual = POR_ID.get(id);
    if (actual) actual.imagen = p.imagen;
    avisarCambio();
  }

  async function borrarImagen(id) {
    await api('productos/' + encodeURIComponent(id) + '/imagen', { metodo: 'DELETE' });
    const actual = POR_ID.get(id);
    if (actual) actual.imagen = null;
    avisarCambio();
  }

  async function borrarTodasLasImagenes() {
    await api('imagenes', { metodo: 'DELETE' });
    PRODUCTOS.forEach((p) => { p.imagen = null; });
    avisarCambio();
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

  function inicioHoy() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function inicioVentana7() {
    const d = inicioHoy();
    d.setDate(d.getDate() - 6);
    return d;
  }

  const enVentana7 = (valor) => new Date(valor) >= inicioVentana7();

  /* ---------- ventas ---------- */

  /* Ventas desde una fecha (o todas), más recientes primero. */
  function pedirVentas(desde) {
    return api('ventas' + (desde ? '?desde=' + encodeURIComponent(desde.toISOString()) : ''));
  }

  /* "Reiniciar datos demo": solo el administrador; borra las ventas y carga las de ejemplo. */
  function iniciarReinicio() {
    const reiniciar = document.getElementById('reiniciar');
    if (!reiniciar) return;
    if (!esAdmin()) { reiniciar.hidden = true; return; }
    reiniciar.addEventListener('click', async () => {
      if (reiniciar.dataset.armado !== '1') {
        reiniciar.dataset.armado = '1';
        reiniciar.textContent = '¿Reiniciar datos demo? Borra todas las ventas';
        return;
      }
      reiniciar.disabled = true;
      reiniciar.textContent = 'Reiniciando…';
      try {
        await api('demo/reiniciar', { metodo: 'POST', json: {} });
        escribir(BORRADOR, []);
        location.reload();
      } catch (e) {
        reiniciar.disabled = false;
        reiniciar.dataset.armado = '0';
        reiniciar.textContent = 'Reiniciar datos demo';
        avisoGlobal(e.message);
      }
    });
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
    /* Mientras se registra la venta no se puede cobrar otra vez. La clave evita
       duplicarla si se reintenta tras un corte de red; cambia si cambia la orden. */
    let enviando = false;
    let claveVenta = null;
    const nuevaClave = () => (window.crypto && crypto.randomUUID
      ? crypto.randomUUID()
      : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));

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
      claveVenta = null;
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
      btn.innerHTML = enviando ? 'REGISTRANDO…' : 'COBRAR <span class="importe">' + bs(total) + '</span>';
      btn.disabled = enviando || carrito.length === 0 || (metodo === 'efectivo' && n < total);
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

    async function confirmarVenta() {
      if (enviando) return;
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
      /* El servidor pone los precios, calcula total y cambio y asigna el folio. */
      if (!claveVenta) claveVenta = nuevaClave();
      enviando = true;
      aviso = '';
      renderPago();
      let venta;
      try {
        venta = await api('ventas', {
          metodo: 'POST',
          json: {
            tipo,
            mesa: tipo === 'mesa' ? mesa : null,
            direccion: tipo === 'domicilio' ? direccion.trim() : '',
            items: carrito.map((l) => ({ id: l.id, qty: l.qty })),
            total,
            pago: metodo,
            recibido: metodo === 'efectivo' ? n : total,
            clave: claveVenta
          }
        });
      } catch (e) {
        enviando = false;
        if (e.estado === 401) return;
        /* 409: cambió un precio o se borró un producto. Se recarga el menú y el
           cajero ve el total nuevo antes de volver a cobrar. */
        if (e.estado === 409) {
          try { await cargarCatalogo(); } catch (e2) { /* queda el aviso */ }
          carrito = carrito.filter((l) => POR_ID.has(l.id));
          renderProductos();
          renderCarrito();
        }
        aviso = e.message;
        renderPago();
        return;
      }
      claveVenta = null;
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
    renderProductos();
    /* Si se crea, edita o elimina un producto (o cambia una foto), el menú y la orden se actualizan. */
    escucharCambios(() => {
      if (enviando) return;
      carrito = carrito.filter((l) => POR_ID.has(l.id));
      renderProductos();
      renderCarrito();
      if (cobrando) renderPago();
    });
    /* Folio que tendrá el próximo ticket (con varias cajas puede adelantarse otra). */
    api('ventas/siguiente-folio').then((r) => {
      const folioEl = $('#folio-nuevo');
      if (folioEl) folioEl.textContent = '#' + r.folio;
      const folioPago = $('#pago-folio');
      if (folioPago) folioPago.textContent = '#' + r.folio;
    }).catch(() => { /* queda "#—" */ });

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

  async function iniciarTicket() {
    const cont = document.getElementById('recibo');
    const folio = Number(new URLSearchParams(location.search).get('folio'));
    let venta = null;
    try {
      venta = await api(Number.isInteger(folio) && folio > 0 ? 'ventas/' + folio : 'ventas/ultima');
    } catch (e) {
      if (e.estado === 401) return;
      if (e.estado !== 404) { avisoGlobal(e.message); return; }
    }
    if (!venta) {
      const buscado = Number.isInteger(folio) && folio > 0;
      cont.innerHTML = `
        <div class="vacio-pagina">
          <svg class="vacio-marca" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 8h28v46l-4.7-3-4.6 3-4.7-3-4.7 3-4.6-3L18 54V8Z"/>
            <path d="M25 20h14M25 27h14M25 34h9"/>
          </svg>
          <h2>${buscado ? 'No existe el ticket #' + folio : 'Todavía no hay tickets'}</h2>
          <p>${buscado ? 'Revisa el número en la lista de ventas.' : 'Cuando cobres una orden, el ticket aparece aquí listo para imprimir.'}</p>
          <a class="btn" href="${buscado ? 'ventas.html' : 'index.html'}">${buscado ? 'Ver ventas' : 'Ir a vender'}</a>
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
    let filtro = 'hoy';
    let ventas = [];
    let pedido = 0;
    const tbody = document.getElementById('filas');
    const botones = document.querySelectorAll('[data-filtro]');

    /* Pide al servidor solo el rango del filtro; si se cambia de filtro a mitad
       de camino, gana el último pedido. */
    async function cargar() {
      const numero = ++pedido;
      botones.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro)));
      document.getElementById('tabla').setAttribute('aria-busy', 'true');
      try {
        const lista = await pedirVentas(filtro === 'hoy' ? inicioHoy() : filtro === '7d' ? inicioVentana7() : null);
        if (numero !== pedido) return;
        ventas = lista;
        pintar();
      } catch (e) {
        if (numero === pedido && e.estado !== 401) avisoGlobal(e.message);
      } finally {
        if (numero === pedido) document.getElementById('tabla').removeAttribute('aria-busy');
      }
    }

    function pintar() {
      const lista = filtrar(ventas, filtro).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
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
      b.addEventListener('click', () => { filtro = b.dataset.filtro; cargar(); });
    });
    cargar();
    iniciarReinicio();
  }

  /* ---------- reportes ---------- */

  async function iniciarReportes() {
    let ventas;
    try {
      ventas = await pedirVentas(inicioVentana7());
    } catch (e) {
      if (e.estado !== 401) avisoGlobal(e.message);
      return;
    }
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

    iniciarReinicio();
  }

  /* ---------- productos: catálogo e imágenes ---------- */

  function iniciarProductos() {
    const cont = document.getElementById('fichas');
    const contFiltros = document.getElementById('filtro-cat');
    const contadorEl = document.getElementById('contador-fotos');
    const quitarTodas = document.getElementById('quitar-todas');
    const avisos = new Map();
    const admin = esAdmin();
    let categoria = 'todo';

    /* El cajero ve el menú, pero solo el administrador lo cambia. */
    if (!admin) {
      document.getElementById('nuevo-producto').hidden = true;
      const sub = document.querySelector('.cabecera .subtitulo');
      if (sub) sub.textContent = 'El menú que ve la caja. Solo el administrador puede crear productos, editarlos o cambiar sus fotos.';
    }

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
              <span class="producto-cat">${CAT_NOMBRE.get(p.cat)}${p.propio ? ' · <b class="ficha-creado" title="Creado por el administrador">Propio</b>' : ''}</span>
              ${p.propio && admin ? `<button class="btn-texto btn-editar" type="button" data-editar="${p.id}" aria-label="Editar ${esc(p.nombre)}">Editar</button>` : ''}
            </div>
            <h2 class="ficha-nombre">${esc(p.nombre)}</h2>
            <p class="ficha-meta"><span class="mono">${bs(p.precio)}</span>${p.desc ? ' · ' + esc(p.desc) : ''}</p>
          </div>
          ${admin ? `<div class="ficha-acciones">
            <label class="btn btn-linea btn-subir">
              <input class="solo-lectores" type="file" accept="image/*" data-subir="${p.id}" aria-label="${propia ? 'Cambiar' : 'Subir'} la imagen de ${esc(p.nombre)}">
              <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
              ${propia ? 'Cambiar' : 'Subir imagen'}
            </label>
            ${propia ? `<button class="btn-texto" type="button" data-quitar="${p.id}">Quitar foto</button>` : ''}
          </div>` : ''}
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
      quitarTodas.hidden = !admin || propias === 0;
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
        avisar(id, 'error', e && e.message ? e.message : 'No se pudo quitar la foto.');
      }
      pintar();
    });

    /* Arrastrar y soltar una imagen sobre la foto de un producto. */
    cont.addEventListener('dragover', (ev) => {
      const zona = ev.target.closest('[data-soltar]');
      if (!admin || !zona || !ev.dataTransfer || ![...ev.dataTransfer.types].includes('Files')) return;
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
      if (!admin || !zona) return;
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
        avisoGlobal(e.message);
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
        const p = editando ? await editarProducto(editando, datos) : await crearProducto(datos);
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
      eliminarBtn.disabled = true;
      try {
        /* El servidor borra también su foto. */
        await eliminarProducto(p.id);
      } catch (e) {
        mostrarError(e && e.message ? e.message : 'No se pudo eliminar el producto.');
        return;
      } finally {
        eliminarBtn.disabled = false;
      }
      dialogo.close();
      pintar();
      contadorEl.textContent = '“' + p.nombre + '” se eliminó. Las ventas anteriores lo conservan. ' + contadorEl.textContent;
      document.getElementById('nuevo-producto').focus();
    });

    pintarFiltros();
    pintar();
    escucharCambios(() => {
      if (editando && !POR_ID.has(editando) && dialogo.open) dialogo.close();
      pintar();
    });
  }

  /* ---------- ingreso ---------- */

  /* Solo se vuelve a páginas propias del sistema (evita redirecciones a otros sitios). */
  function destinoTrasIngreso() {
    const volver = new URLSearchParams(location.search).get('volver') || '';
    return /^(index|ventas|reportes|productos|ticket)\.html(\?folio=\d{1,10})?$/.test(volver) ? volver : 'index.html';
  }

  function iniciarLogin() {
    const form = document.getElementById('form-login');
    const error = document.getElementById('login-error');
    const boton = document.getElementById('login-entrar');

    /* Si ya hay sesión abierta, entra directo. */
    api('auth/sesion', { sinRedirigir: true })
      .then(() => location.replace(destinoTrasIngreso()))
      .catch(() => { /* hay que ingresar */ });

    form.addEventListener('input', () => { error.hidden = true; });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const usuario = form.elements.usuario.value.trim();
      const clave = form.elements.clave.value;
      if (!usuario || !clave) {
        error.textContent = 'Ingresa tu usuario y contraseña.';
        error.hidden = false;
        (usuario ? form.elements.clave : form.elements.usuario).focus();
        return;
      }
      boton.disabled = true;
      boton.textContent = 'Ingresando…';
      try {
        await api('auth/ingresar', { metodo: 'POST', json: { usuario, clave }, sinRedirigir: true });
        location.replace(destinoTrasIngreso());
      } catch (e) {
        error.textContent = e.message;
        error.hidden = false;
        form.elements.clave.value = '';
        form.elements.clave.focus();
        boton.disabled = false;
        boton.textContent = 'Ingresar';
      }
    });
    form.elements.usuario.focus();
  }

  /* ---------- arranque ---------- */

  document.addEventListener('DOMContentLoaded', async () => {
    const pagina = document.body.dataset.page;
    if (pagina === 'login') { iniciarLogin(); return; }
    iniciarReloj();
    try {
      await cargarSesion();
      if (pagina === 'pos' || pagina === 'productos') await cargarCatalogo();
    } catch (e) {
      if (e.estado !== 401) avisoGlobal('No se pudo cargar el sistema: ' + e.message);
      return;
    }
    if (pagina === 'pos') iniciarPOS();
    else if (pagina === 'ticket') iniciarTicket();
    else if (pagina === 'ventas') iniciarVentas();
    else if (pagina === 'reportes') iniciarReportes();
    else if (pagina === 'productos') iniciarProductos();
  });
})();
