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
    fontSize: "40px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "27px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.07em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.09em"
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
    padding: "0 20px"
  button-signal:
    backgroundColor: "{colors.signal-red}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    height: "64px"
    padding: "0 20px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "48px"
    padding: "0 20px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    height: "40px"
    padding: "0 14px"
  chip-active:
    backgroundColor: "{colors.ink}"
    textColor: "#FFFFFF"
    rounded: "{rounded.xs}"
  product-tile:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "13px"
  ticket-rail:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    width: "412px"
  receipt:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.ink}"
    width: "340px"
    padding: "24px 22px 26px"
---

# Design System: StopBurger POS

## Overview

**Creative North Star: "La tira sellada"**

El ticket no es el comprobante que aparece al final: es la superficie donde la orden se escribe, se cobra y se imprime. La pantalla se comporta como un mostrador de imprenta pequeño: papel bond, tinta negra, rojo de señal y un sello azul que certifica. La tira de la derecha es el eje; el menú existe para llenarla.

La densidad es la de una herramienta, no la de un catálogo: 16 productos visibles a la vez, un total a 46 px, un botón de cobro de 64 px. La tipografía condensada habla como la señalización del local; las cifras usan mono tabular porque deben sumar sin ambigüedad. Los estados se distinguen por tinta y posición, no por adornos.

Se rechazan explícitamente el dashboard genérico de tarjetas iguales, el menú con fotografías de producto, el vidrio esmerilado, los degradados y cualquier ornamento que cueste un toque en hora punta.

**Key Characteristics:**
- Papel bond cálido como único fondo; paneles casi blancos como papel suelto.
- Rojo de señal para cobrar; azul de sello para seleccionar y certificar.
- Barlow Condensed auto-hospedada para señalización; mono tabular para dinero y folios.
- Tira de ticket fija en escritorio y hoja inferior en tablet/móvil.
- Líneas punteadas de desgarre, bordes de 1 px y radios de 2–3 px.
- Un solo momento coreografiado: el sello COBRADO al confirmar la venta.

## Colors

Cuatro tintas sobre papel: papel bond, tinta, rojo de señal y azul de sello; verde y ámbar aparecen solo como datos.

### Primary
- **Señal roja** (#D92B1F): barra superior, botón de cobro, barras de reportes y borde del ticket. Es la acción y la marca; nunca un fondo de página.
- **Señal hundida** (#A81E15): hover del botón de cobro.

### Secondary
- **Sello azul** (#1F3D8C): tipo de orden activo, método de pago activo, folios y enlaces de ticket. Certifica estado; no compite con el rojo.

### Tertiary
- **Verde confirmación** (#1E7A46): segmento QR en el mix de pagos.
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

**The Red Is a Verb Rule.** El rojo solo aparece donde hay que hacer algo (cobrar) o donde hay que leer una señal (barra superior, barras de reportes). Si un elemento rojo no pide acción ni informa, sobra.

## Typography

**Display / Body / Data Fonts:** Barlow Condensed auto-hospedada (400/700) para señalización; `system-ui` para cuerpo; `ui-monospace` para dinero, folios, horas y cantidades.

### Hierarchy
- **Display** (700, 40 px, línea 1, tracking .01em): títulos de página como VENTAS y REPORTES.
- **Headline** (700, 27 px, tracking .07em): wordmark; el folio del ticket sube a 36 px con la cifra en mono a 29 px.
- **Title** (700, 20 px, tracking .09em, mayúsculas): títulos de sección y de panel.
- **Body** (400, 15 px, línea 1.45, `system-ui`): descripciones, notas y texto de estado.
- **Data** (400, 12–46 px, cifras tabulares): precios, totales, folios, horas y cantidades. El total del ticket es el pico de la escala a 46 px.

Escala observada: 9, 9.5, 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 14.5, 15, 16, 17, 18, 19, 20, 21, 23, 24, 26, 27, 28, 29, 30, 36, 38, 40 y 46 px. Los pasos intermedios son densidad (tablas, metadatos y gráficos), no una jerarquía paralela; los roles de arriba son la jerarquía.

**The Counter Voice Rule.** Condensada en mayúsculas para lo que se lee a un brazo de distancia; mono tabular para lo que tiene que cuadrar. Nunca al revés.

## Layout

El POS ocupa el alto de la ventana bajo una barra de 64 px: `minmax(0, 1fr) 412px`. El menú es una grilla de 4 columnas por filas de 148 px con 10 px de separación; la tira de ticket no se desplaza con el menú. Las páginas de contenido se limitan a 1200 px con 28/24/56 px de padding; los KPI van en 4 columnas y los reportes en `1.35fr 1fr`.

Por debajo de 1024 px el POS pasa a una columna y la tira se convierte en hoja inferior: asoma 64 px con el asa, abre hasta 86dvh y conserva el total y el botón de cobro. En 1200 px el menú baja a 3 columnas y la tira a 380 px; en 639 px el menú queda en 2 columnas, los KPI en 1 y la tabla de ventas se apila en tarjetas.

El ritmo de espacio es 6 / 10 / 14 / 20 / 28 / 40 px. Los grupos internos usan 6–10 px; la separación entre secciones, 28–30 px.

**The Strip Never Leaves Rule.** El total y el botón COBRAR nunca quedan fuera de alcance: en escritorio viven en la tira fija; en móvil, el asa de la hoja anuncia artículos y total antes de abrirla.

## Elevation & Depth

El mostrador es plano. La profundidad pertenece al papel y a la hoja levantada, nunca a las tarjetas de contenido.

**Shadow Vocabulary**
- `0 2px 8px rgba(23, 24, 26, .12)`: recibo sobre la mesa y botones de acción.
- `0 -10px 30px rgba(23, 24, 26, .22)`: hoja inferior móvil.
- `0 3px 8px rgba(0, 0, 0, .18)`: botón de cobro.

**The Paper Lies Flat Rule.** Si una superficie no es papel ni se está levantando, no lleva sombra. Las tarjetas, paneles y KPI se separan con borde y tinta, no con elevación.

## Shapes

Radios de 1 px para barras de datos, 2 px para chips, campos y pestañas; 3 px para tarjetas de producto, botones, paneles y el recibo; 4 px para el sello COBRADO; 12 px solo para las esquinas superiores de la hoja móvil. Bordes de 1 px en todo control. Las líneas punteadas separan secciones del ticket (desgarre); las sólidas separan controles. El octágono de STOP se dibuja con `clip-path` y contiene las iniciales SB. No hay píldoras salvo los puntos de leyenda del mix de pagos.

## Components

### Buttons
Tres voces. **Tinta** (fondo #17181A, texto blanco, radio 2 px, 48 px): acción secundaria y navegación de formulario. **Señal** (fondo #D92B1F, texto blanco, radio 3 px, 64 px, 23 px de tipo): cobrar; hover #A81E15 y desplazamiento de 1 px al presionar. **Contorno** (fondo transparente, borde #A8A49A, texto tinta): volver y acciones de menor peso. Todos muestran foco visible azul de 2 px y deshabilitado al 38%.

### Chips
40 px de alto, borde #CFCBC0, radio 2 px, tipo condensado 15 px en mayúsculas. Activo: fondo tinta y texto blanco; hover: borde tinta. La fila de categorías del POS incluye "Todo" como filtro por defecto.

### Product Tiles
Superficie panel, borde #CFCBC0, radio 3 px, 13 px de padding, fila fija de 148 px. Nombre a 15 px/650, descripción a 11.5 px gris, precio en mono a 14.5 px y botón "+" de 34 px en tinta. Hover: borde tinta; activo: desplazamiento de 1 px.

### Ticket Rail
La pieza firma. 412 px de ancho, fondo panel, borde izquierdo de 1 px. Cabecera con folio a 36 px y sublínea mono; selector de tipo de tres botones con azul de sello activo; líneas con separadores punteados y steppers de 30 px; total a 46 px; CTA rojo a todo el ancho. En cobro, la cabecera se vuelve "Cobrar" + total y aparecen métodos, montos rápidos, teclado y cambio. Al confirmar, un sello COBRADO rojo de 5 px de borde cae sobre la pantalla.

### Receipt
Recibo de 340 px en pantalla (blanco puro, borde #CFCBC0, banda roja de 6 px arriba) y ancho completo a 80 mm en impresión. Cabecera centrada con octágono, wordmark, sucursal, folio y fecha; ubicación en banda papel; líneas con precios en mono; total a 28 px; pie "¡Gracias por tu visita!".

### KPI Cards
Cuatro por fila en contenido, una por fila en móvil. Etiqueta condensada de 11.5 px, cifra mono de 27 px y nota de 11.5 px gris. Sin acento de color: el número es el acento.

### Bottom Sheet
Solo bajo 1024 px. Asa de 64 px con línea de 42 × 4 px, resumen "N art. · Bs total" y enlace "Ver orden"; el cuerpo scrollea dentro de 86dvh. Al abrir, `translateY(0)`; al cerrar, deja el asa visible.

## Do's and Don'ts

### Do:
- **Do** mantener #F2F1EC como fondo y #FFFDF8 como panel; el papel es el mundo, no un tema claro.
- **Do** escribir todo monto en mono tabular con prefijo Bs y sin decimales.
- **Do** reservar 64 px de alto para el botón de cobro y 48 px mínimos para cualquier control.
- **Do** usar rojo para cobrar y para la barra superior; azul solo para selección y certificación.
- **Do** sellar una sola vez, al confirmar el pago, con la animación COBRADO.
- **Do** dejar que la tira de ticket mande en escritorio y que el asa móvil anuncie total y cantidad.

### Don't:
- **Don't** agregar fotografías, degradados, vidrio esmerilado ni íconos tipográficos.
- **Don't** usar el azul de sello como color de acción principal.
- **Don't** colocar un kicker o eyebrow encima de un título.
- **Don't** superar 3 px de radio en tarjetas, botones o campos; 12 px es solo para la hoja móvil.
- **Don't** introducir decimales, desglose de impuestos ni totales que no salgan de las ventas registradas.
