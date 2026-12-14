---
name: StopBurger POS
description: Punto de venta de mostrador donde el ticket es la interfaz.
colors:
  paper: "#F2F1EC"
  paper-deep: "#E8E5DC"
  panel: "#FFFDF8"
  ink: "#17181A"
  ink-soft: "#3C3D3F"
  ink-deep: "#000000"
  gray: "#5E5F60"
  rule: "#CFCBC0"
  rule-strong: "#A8A49A"
  signal-red: "#D92B1F"
  signal-red-deep: "#A81E15"
  stamp-blue: "#1F3D8C"
  confirm-green: "#1E7A46"
  caution-amber: "#8A5200"
  caution-border: "#E4C79A"
  caution-bg: "#FBF3E4"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 0.94
    letterSpacing: "0.015em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "0.015em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.1em"
  body:
    fontFamily: "system-ui, Segoe UI, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  data:
    fontFamily: "ui-monospace, Cascadia Mono, Consolas, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.02em"
rounded:
  hairline: "1px"
  xs: "2px"
  sm: "3px"
  stamp: "4px"
  lg: "12px"
spacing:
  xxs: "6px"
  xs: "10px"
  sm: "14px"
  md: "20px"
  lg: "28px"
  xl: "40px"
components:
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "#FFFFFF"
    rounded: "{rounded.xs}"
    height: "48px"
    padding: "0 22px"
  button-signal:
    backgroundColor: "{colors.signal-red}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    height: "64px"
    padding: "0 22px"
  button-disabled:
    backgroundColor: "{colors.paper-deep}"
    textColor: "{colors.gray}"
    rounded: "{rounded.sm}"
    height: "64px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "48px"
    padding: "0 22px"
  chip:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "48px"
    padding: "0 16px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "#FFFFFF"
    rounded: "{rounded.xs}"
  product-tile:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "13px"
    height: "150px"
  ticket-rail:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    width: "412px"
  receipt:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    width: "356px"
    padding: "26px 24px 22px"
---

# Design System: StopBurger POS

## Overview

**Creative North Star: "La tira sellada"**

El ticket no es el comprobante que aparece al final: es la superficie donde la orden se escribe, se cobra y se imprime. La pantalla se comporta como un mostrador de imprenta pequeño: papel bond, tinta negra, rojo de señal y un sello azul que certifica. La tira de la derecha es el eje; el menú existe para llenarla.

La densidad es la de una herramienta, no la de un catálogo: 16 productos visibles a la vez, un total a 48 px, un botón de cobro de 64 px. La tipografía condensada habla como la señalización del local; las cifras usan mono tabular porque deben sumar sin ambigüedad. Los estados se distinguen por tinta y posición, no por adornos.

Se rechazan explícitamente el dashboard genérico de tarjetas iguales, el menú con fotografías de producto, el vidrio esmerilado, los degradados y cualquier ornamento que cueste un toque en hora punta.

**Key Characteristics:**
- Papel bond cálido como único fondo; paneles casi blancos como papel suelto.
- Rojo de señal para cobrar; azul de sello para seleccionar y certificar.
- Barlow Condensed auto-hospedada para señalización; mono tabular para dinero y folios.
- Tira de ticket fija en escritorio y hoja inferior en tablet/móvil.
- Líneas punteadas de desgarre, bordes de 1 px y radios de 2–3 px.
- Cabeceras de página regladas, etiquetas de categoría en las fichas y códigos de barras dibujados como parte del recibo.
- Un solo momento coreografiado: el sello COBRADO al confirmar la venta.

## Colors

Cuatro tintas sobre papel: papel bond, tinta, rojo de señal y azul de sello; verde y ámbar aparecen solo como datos.

### Primary
- **Señal roja** (#D92B1F): barra superior, botón de cobro, barras de reportes y borde del ticket. Es la acción y la marca; nunca un fondo de página.
- **Señal hundida** (#A81E15): hover del botón de cobro.

### Secondary
- **Sello azul** (#1F3D8C): tipo de orden activo, método de pago activo, folios y enlaces de ticket. Certifica estado; no compite con el rojo.

### Tertiary
- **Verde confirmación** (#1E7A46): segmento QR en el mix de pagos y cambio a favor.
- **Ámbar de falta** (#8A5200): efectivo insuficiente y avisos de cobro, sobre fondo #FBF3E4 con borde #E4C79A.

### Neutral
- **Papel bond** (#F2F1EC): fondo de la aplicación y de la mesa de trabajo.
- **Papel hundido** (#E8E5DC): cabeceras de tabla y superficies presionadas.
- **Panel** (#FFFDF8): tarjetas, tira de ticket, hojas y paneles.
- **Tinta** (#17181A): texto principal, botones base y barra de navegación activa.
- **Tinta profunda** (#000000): hover de los botones de tinta.
- **Tinta suave** (#3C3D3F): cabeceras de tabla y texto secundario fuerte.
- **Gris** (#5E5F60): metadatos, ayudas y etiquetas.
- **Línea** (#CFCBC0): bordes y separadores punteados.
- **Línea fuerte** (#A8A49A): bordes de controles y asas.

### Named Rules

**The Ink on Paper Rule.** El color es una marca, no un baño: rojo = acción, azul = estado, verde = QR, ámbar = falta. Todo lo demás es papel y tinta.

**The Red Is a Verb Rule.** El rojo solo aparece donde hay que hacer algo (cobrar) o donde hay que leer una señal (barra superior, barras de reportes, tick de KPI). Si un elemento rojo no pide acción ni informa, sobra.

## Typography

**Display / Body / Data Fonts:** Barlow Condensed auto-hospedada (400/700) para señalización; `system-ui` para cuerpo; `ui-monospace` para dinero, folios, horas y cantidades.

### Hierarchy
- **Display** (700, 44 px, línea .94, tracking .015em): títulos de página como VENTAS y REPORTES.
- **Headline** (700, 34 px, tracking .015em): folio del ticket; el wordmark usa 28 px con tracking .075em.
- **Title** (700, 21 px, tracking .1em, mayúsculas): títulos de sección y de panel.
- **Body** (400, 15 px, línea 1.45, `system-ui`): descripciones, notas y texto de estado.
- **Data** (400, 12–48 px, cifras tabulares): precios, totales, folios, horas y cantidades. El total de la tira es el pico de la escala a 48 px.
- **Micro** (700, 11 px, mayúsculas condensadas): etiquetas de categoría, ticks de KPI y metadatos de estado. Es el piso funcional de la interfaz.

Escala observada: 10, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 18, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 32, 34, 40, 42, 44 y 48 px. Los pasos intermedios son densidad (tablas, metadatos y gráficos), no una jerarquía paralela; los roles de arriba son la jerarquía. El único texto por debajo de 11 px es la leyenda de 10 px del código de barras del recibo, que pertenece a la microtipografía de impresión.

**The Counter Voice Rule.** Condensada en mayúsculas para lo que se lee a un brazo de distancia; mono tabular para lo que tiene que cuadrar. Nunca al revés.

## Layout

El POS ocupa el alto de la ventana bajo una barra de 68 px: `minmax(0, 1fr) 412px`. El menú es una grilla de 4 columnas por filas de 150 px con 10 px de separación; la tira de ticket no se desplaza con el menú. Las páginas de contenido se limitan a 1240 px con 34/28/64 px de padding; los KPI van en 4 columnas y los reportes en `1.4fr 1fr`.

Por debajo de 1024 px el POS pasa a una columna y la tira se convierte en hoja inferior: asoma 64 px con el asa, abre hasta 86dvh y conserva el total y el botón de cobro. En 1200 px el menú baja a 3 columnas y la tira a 380 px; en 720 px la tabla de ventas se apila en tarjetas y en 639 px el menú queda en 2 columnas y los KPI en 2.

El ritmo de espacio es 6 / 10 / 14 / 20 / 28 / 40 px. Los grupos internos usan 6–10 px; la separación entre secciones, 28–32 px.

**The Strip Never Leaves Rule.** El total y el botón COBRAR nunca quedan fuera de alcance: en escritorio viven en la tira fija; en móvil, el asa de la hoja anuncia artículos y total antes de abrirla.

## Elevation & Depth

El mostrador es plano. La profundidad pertenece al papel y a la hoja levantada, nunca a las tarjetas de contenido.

**Shadow Vocabulary**
- `0 1px 0 rgba(23, 24, 26, .04), 0 4px 14px rgba(23, 24, 26, .06)`: paneles, tablas y fichas en reposo.
- `0 12px 34px rgba(23, 24, 26, .12), 0 1px 0 rgba(23, 24, 26, .05)`: recibo sobre la mesa.
- `-10px 0 30px rgba(23, 24, 26, .05)`: borde elevado de la tira de ticket.
- `0 -12px 34px rgba(23, 24, 26, .22)`: hoja inferior móvil abierta.

**The Paper Lies Flat Rule.** Si una superficie no es papel ni se está levantando, no lleva sombra. Las tarjetas, paneles y KPI se separan con borde y tinta, no con elevación. Los botones usan un bisel interior de 2 px, nunca una sombra proyectada.

## Shapes

Radios de 1 px para barras de datos, 2 px para chips, campos, botones de contorno y pestañas; 3 px para tarjetas de producto, botones de señal, paneles y el recibo; 4 px para el sello COBRADO; 12 px solo para las esquinas superiores de la hoja móvil. Bordes de 1 px en todo control. Las líneas punteadas separan secciones del ticket (desgarre); las sólidas separan controles. El octágono de STOP se dibuja con `clip-path` y contiene las iniciales SB. No hay píldoras salvo los puntos de leyenda del mix de pagos.

## Components

### Buttons
Tres voces. **Tinta** (fondo #17181A, texto blanco, radio 2 px, 48 px, bisel interior): acción secundaria y navegación de formulario. **Señal** (fondo #D92B1F, texto blanco, radio 3 px, 64 px, 23 px de tipo): cobrar; hover #A81E15 y desplazamiento de 1 px al presionar. **Contorno** (fondo transparente, borde #A8A49A, texto tinta): volver y acciones de menor peso. El botón de señal deshabilitado no se desvanece: cambia a papel hundido con borde línea y texto gris, para que siga leyéndose como un control. El dinero dentro de un CTA se envuelve en `.importe` (mono al 80 %, sin mayúsculas) para que se lea `Bs 85`, nunca `BS 85`. Todos muestran foco visible azul de 2 px.

### Chips
48 px de alto, borde #CFCBC0, radio 2 px, tipo condensado 14.5 px en mayúsculas. Activo: fondo tinta y texto blanco; hover: borde tinta. La fila de categorías del POS incluye "Todo" como filtro por defecto y se desplaza horizontalmente en móvil.

### Product Tiles
Superficie panel, borde #CFCBC0, radio 3 px, 13 px de padding, fila fija de 150 px. Cuando el filtro "Todo" está activo, una etiqueta de categoría de 11 px abre la ficha; en un filtro concreto desaparece para no repetir el contexto. Nombre a 15.5 px/650, descripción a 12 px gris en dos líneas, pie con borde punteado, precio en mono a 14.5 px y botón "+" de 32 px en tinta que se vuelve rojo al hover. La cantidad en la orden se marca con una insignia `×N` de 11 px en la esquina superior derecha.

### Ticket Rail
La pieza firma. 412 px de ancho, fondo panel, borde izquierdo de 1 px y sombra lateral suave. Cabecera con folio a 34 px, sublínea mono de 12 px y sello "EN CURSO" de 11 px rotado −2°; selector de tipo de tres botones de 46 px con íconos y azul de sello activo; líneas con separadores punteados, precio unitario de 11 px y steppers de 44 px; total a 48 px; CTA rojo a todo el ancho con el monto en mono. El estado vacío dibuja una tira en blanco con una ilustración de recibo. En cobro, la cabecera pasa a "Cobrar" con folio, artículos y total; aparecen métodos de pago de 50 px, exacto a todo el ancho, montos rápidos de 48 px, teclado de 52 px y cambio verde. Al confirmar, un sello COBRADO rojo de 5 px de borde cae sobre la pantalla.

### Receipt
Recibo de 356 px en pantalla (blanco puro, borde #CFCBC0, banda roja de 7 px arriba) y ancho completo a 80 mm en impresión. Cabecera centrada con octágono, wordmark, sucursal, folio y fecha; ubicación en banda con reglas; líneas con precios en mono; total a 30 px entre doble regla; pie "¡Gracias por tu visita!". Cierra con un código de barras Code 39 dibujado en SVG (176 × 30 px) y la leyenda `SB-folio · CAJA 1` a 10 px, la única microtipografía por debajo del piso funcional porque pertenece a la impresión.

### KPI Cards
Cuatro por fila en escritorio, dos en móvil. Etiqueta condensada de 11 px con tick rojo de 5 px, cifra mono de 29 px, variante de texto a 22 px y nota de 12 px gris. El número es el acento; el tick solo señala que la cifra es una lectura del periodo.

### Tables
Cabecera de 11 px en papel hundido, celdas de 13.5 px, folio en mono azul de 12.5 px, método de pago con punto de 7 px y botón `VER` de 40 px con contorno. El pie `TOTAL DEL PERIODO` cierra la tabla como un libro de caja; en móvil la tabla se convierte en tarjetas con una regla antes del total.

### Bottom Sheet
Solo bajo 1024 px. Asa de 64 px con línea de 44 × 4 px, resumen "N art. · Bs total" y enlace "Ver orden"; el cuerpo scrollea dentro de 86dvh. Al abrir, `translateY(0)`; al cerrar, deja el asa visible. Los atajos de teclado se ocultan en esta vista porque no hay teclado físico.

## Do's and Don'ts

### Do:
- **Do** mantener #F2F1EC como fondo y #FFFDF8 como panel; el papel es el mundo, no un tema claro.
- **Do** escribir todo monto en mono tabular con prefijo `Bs` y sin decimales.
- **Do** reservar 64 px de alto para el botón de cobro y 48 px mínimos para cualquier control.
- **Do** usar rojo para cobrar y para la barra superior; azul solo para selección y certificación.
- **Do** sellar una sola vez, al confirmar el pago, con la animación COBRADO.
- **Do** dejar que la tira de ticket mande en escritorio y que el asa móvil anuncie total y cantidad.
- **Do** mostrar la etiqueta de categoría solo cuando el filtro "Todo" está activo.
- **Do** tratar el código de barras como dibujo del recibo, no como decoración de la interfaz.

### Don't:
- **Don't** agregar fotografías, degradados, vidrio esmerilado ni íconos tipográficos.
- **Don't** usar el azul de sello como color de acción principal.
- **Don't** colocar un kicker o eyebrow encima de un título.
- **Don't** superar 3 px de radio en tarjetas, botones o campos; 12 px es solo para la hoja móvil.
- **Don't** introducir decimales, desglose de impuestos ni totales que no salgan de las ventas registradas.
- **Don't** escribir `BS` en mayúsculas: el importe conserva su `Bs` aunque el botón esté en versalitas.
