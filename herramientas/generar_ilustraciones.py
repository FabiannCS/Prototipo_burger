"""Genera las ilustraciones SVG de los 16 productos de StopBurger.

Estilo: plano, contorno de tinta (#17181A), colores de comida cálidos y el rojo STOP
del sistema. Lienzo 160x160 con fondo de papel teñido por categoría.
Uso (desde la raíz del repo): python herramientas/generar_ilustraciones.py assets/img/productos
"""
import math
import pathlib
import sys

TINTA = "#17181A"
SW = 3  # grosor de contorno

PAN = "#E6A04A"
PAN_CLARO = "#F6CF8E"
PAN_BASE = "#D98E3A"
SESAMO = "#FFF4DA"
CARNE = "#6B3A1E"
CARNE_CLARA = "#8A4E2A"
QUESO = "#F6C21C"
LECHUGA = "#5FA33A"
TOMATE = "#D94B2B"
TOCINO = "#B5452F"
TOCINO_GRASA = "#F0B49E"
CEBOLLA = "#9B5A8C"
POLLO = "#D9963A"
POLLO_OSCURO = "#B8742A"
VEGGIE = "#B98F45"
ROJO = "#D92B1F"
ROJO_HONDO = "#A81E15"
PAPA = "#F4C64E"
PAPA_OSCURA = "#E0A834"
BLANCO = "#FFFDF8"
SOMBRA = "rgba(23,24,26,.10)"

FONDOS = {
    "combos": "#F4E3C8",
    "hamburguesas": "#F2E6D2",
    "acompanamientos": "#F5EBCB",
    "bebidas": "#E2ECEE",
    "postres": "#F2E2DF",
}


def contorno(fill, extra=""):
    return f'fill="{fill}" stroke="{TINTA}" stroke-width="{SW}" stroke-linejoin="round" stroke-linecap="round" {extra}'


# ---------------------------------------------------------------- hamburguesa

def capa_pan_base(y):
    """Pan de abajo, ocupa y..y+16."""
    return (f'<path d="M30 {y} H130 V{y+6} a10 10 0 0 1 -10 10 H40 a10 10 0 0 1 -10 -10 Z" {contorno(PAN_BASE)}/>'), 16


def capa_carne(y, color=CARNE, claro=CARNE_CLARA):
    s = f'<rect x="26" y="{y}" width="108" height="15" rx="7.5" {contorno(color)}/>'
    s += f'<path d="M40 {y+5} H64 M76 {y+5} H92 M104 {y+5} H118" stroke="{claro}" stroke-width="2.5" stroke-linecap="round" fill="none"/>'
    return s, 13


def capa_queso(y):
    d = (f"M27 {y} H133 L129 {y+6} L121 {y+15} L114 {y+6} L96 {y+6} L88 {y+13} "
         f"L81 {y+6} L60 {y+6} L52 {y+16} L45 {y+6} L31 {y+6} Z")
    return f'<path d="{d}" {contorno(QUESO)}/>', 5


def capa_tomate(y):
    return f'<rect x="33" y="{y}" width="94" height="8" rx="4" {contorno(TOMATE)}/>', 6


def capa_lechuga(y):
    pts = []
    x = 24
    d = f"M{x} {y+7}"
    sube = True
    while x < 136:
        nx = x + 8
        cy = y - 1 if sube else y + 9
        d += f" Q{x+4} {cy} {nx} {y+5}"
        sube = not sube
        x = nx
    d += f" L134 {y+10} H26 Z"
    return f'<path d="{d}" {contorno(LECHUGA)}/>', 7


def capa_tocino(y):
    s = ""
    for i, x0 in enumerate((26, 70)):
        d = f"M{x0} {y+6} Q{x0+10} {y-3} {x0+20} {y+5} T{x0+40} {y+5} T{x0+64} {y+4} L{x0+64} {y+11} Q{x0+52} {y+4} {x0+42} {y+12} T{x0+20} {y+12} T{x0} {y+13} Z"
        s += f'<path d="{d}" {contorno(TOCINO)}/>'
        s += f'<path d="M{x0+6} {y+8} Q{x0+20} {y+3} {x0+34} {y+8}" stroke="{TOCINO_GRASA}" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    return s, 9


def capa_cebolla(y):
    s = ""
    for cx in (46, 72, 98, 118):
        s += f'<ellipse cx="{cx}" cy="{y+3}" rx="13" ry="4" fill="none" stroke="{CEBOLLA}" stroke-width="3.5"/>'
    return s, 4


def capa_salsa_bbq(y):
    d = f"M34 {y} H126 L122 {y+5} Q118 {y+12} 114 {y+5} L84 {y+5} Q80 {y+14} 76 {y+5} L46 {y+5} Q42 {y+10} 38 {y+5} Z"
    return f'<path d="{d}" {contorno("#5A2414")}/>', 3


def capa_pollo(y):
    d = (f"M24 {y+9} Q22 {y+1} 32 {y} Q40 {y-3} 48 {y+1} Q58 {y-3} 68 {y} Q80 {y-3} 92 {y} "
         f"Q104 {y-3} 114 {y+1} Q126 {y-2} 134 {y+4} Q140 {y+11} 132 {y+16} Q120 {y+21} 104 {y+18} "
         f"Q90 {y+22} 76 {y+18} Q60 {y+22} 46 {y+18} Q30 {y+21} 24 {y+9} Z")
    s = f'<path d="{d}" {contorno(POLLO)}/>'
    for cx, cy in ((40, 7), (58, 11), (78, 6), (96, 12), (114, 7), (124, 12), (66, 14)):
        s += f'<circle cx="{cx}" cy="{y+cy}" r="1.8" fill="{POLLO_OSCURO}"/>'
    return s, 18


def capa_veggie(y):
    s = f'<rect x="28" y="{y}" width="104" height="16" rx="8" {contorno(VEGGIE)}/>'
    for cx, cy in ((42, 6), (56, 10), (70, 5), (86, 11), (100, 6), (116, 10)):
        s += f'<circle cx="{cx}" cy="{y+cy}" r="2.2" fill="{LECHUGA}"/>'
    return s, 14


def capa_pan_tapa(y_base, alto=44, sesamo=True):
    """Pan de arriba: su base queda en y_base, sube 'alto'."""
    top = y_base - alto
    d = (f"M28 {y_base} C28 {top+12} 50 {top} 80 {top} C110 {top} 132 {top+12} 132 {y_base} "
         f"Q132 {y_base+4} 127 {y_base+4} H33 Q28 {y_base+4} 28 {y_base} Z")
    s = f'<path d="{d}" {contorno(PAN)}/>'
    s += f'<path d="M44 {top+24} C48 {top+13} 58 {top+7} 70 {top+5}" stroke="{PAN_CLARO}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    if sesamo:
        for cx, cy, r in ((62, 14, -20), (80, 9, 0), (98, 14, 20), (72, 24, -10), (92, 25, 15), (54, 27, -30), (108, 27, 30), (82, 33, 5)):
            s += f'<ellipse cx="{cx}" cy="{top+cy}" rx="3.4" ry="1.9" fill="{SESAMO}" transform="rotate({r} {cx} {top+cy})"/>'
    return s


def hamburguesa(capas, base=126, tapa=44, sesamo=True):
    """capas: lista de funciones de abajo hacia arriba (sin panes)."""
    partes = []
    s, h = capa_pan_base(base - 16)
    partes.append(s)
    y = base - 16
    for capa in capas:
        alto_capa = capa(0)[1]
        y -= alto_capa
        s, _ = capa(y)
        partes.append(s)
    partes.append(capa_pan_tapa(y + 3, tapa, sesamo))
    sombra = f'<ellipse cx="80" cy="{base+2}" rx="56" ry="6" fill="{SOMBRA}"/>'
    return sombra + "".join(partes)


CLASICA = [capa_carne, capa_queso, capa_tomate, capa_lechuga]
DOBLE = [capa_carne, capa_queso, capa_carne, capa_queso]
BACON = [capa_carne, capa_salsa_bbq, capa_tocino, capa_cebolla]
POLLO_C = [capa_pollo, capa_lechuga]
VEGGIE_C = [capa_veggie, capa_tomate, capa_lechuga]


def ajustar_alto(capas, alto_max=92):
    total = 16 + sum(c(0)[1] for c in capas) + 44
    return total


# ---------------------------------------------------------------- papas

def papas(con_queso=False):
    s = f'<ellipse cx="80" cy="134" rx="40" ry="6" fill="{SOMBRA}"/>'
    # palitos detrás del cartón
    palitos = [(-30, -6, 54), (-20, -12, 62), (-10, -4, 58), (0, -14, 66), (10, -6, 60), (20, -10, 64), (30, -2, 52), (-24, 4, 48), (24, 6, 46), (4, 2, 50)]
    for dx, rot, alto in palitos:
        x = 80 + dx
        s += (f'<rect x="{x-5}" y="{74-alto+40}" width="10" height="{alto}" rx="2" {contorno(PAPA)} '
              f'transform="rotate({rot/2} {x} 100)"/>')
    # cartón
    s += f'<path d="M40 72 H120 L110 134 H50 Z" {contorno(ROJO)}/>'
    s += f'<path d="M40 72 Q60 84 80 72 Q100 84 120 72" {contorno(ROJO_HONDO)}/>'
    s += f'<path d="M50 104 H110" stroke="{BLANCO}" stroke-width="5" stroke-linecap="round"/>'
    s += octagono(80, 120, 7)
    if con_queso:
        d = ("M42 74 Q44 64 56 66 Q64 58 76 63 Q88 56 98 63 Q110 58 116 66 Q122 70 118 76 "
             "Q114 90 108 78 Q100 92 94 78 L74 78 Q68 94 62 78 Q52 86 46 78 Q40 78 42 74 Z")
        s += f'<path d="{d}" {contorno(QUESO)}/>'
    return s


def octagono(cx, cy, r):
    pts = []
    for i in range(8):
        a = math.radians(22.5 + 45 * i)
        pts.append(f"{cx + r*math.cos(a):.1f},{cy + r*math.sin(a):.1f}")
    return f'<polygon points="{" ".join(pts)}" fill="{BLANCO}"/>'


# ---------------------------------------------------------------- bebidas

def vaso_refresco(color=ROJO):
    s = f'<ellipse cx="80" cy="136" rx="34" ry="6" fill="{SOMBRA}"/>'
    # pajita
    s += f'<path d="M92 50 L104 14 L114 16" fill="none" stroke="{TINTA}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 50 L104 14 L114 16" fill="none" stroke="{BLANCO}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>'
    s += f'<path d="M92 50 L104 14 L114 16" fill="none" stroke="{color}" stroke-width="4" stroke-dasharray="4 5"/>'
    # cuerpo
    s += f'<path d="M50 48 H110 L102 134 H58 Z" {contorno(color)}/>'
    s += f'<path d="M53 82 H107 L104 104 H56 Z" {contorno(BLANCO)}/>'
    s += octagono(80, 93, 8).replace(BLANCO, color)
    # tapa
    s += f'<rect x="44" y="40" width="72" height="12" rx="5" {contorno("#E9E5DA")}/>'
    s += f'<path d="M58 40 Q80 26 102 40" {contorno("#E9E5DA")}/>'
    return s


def agua():
    s = f'<ellipse cx="80" cy="138" rx="26" ry="5" fill="{SOMBRA}"/>'
    d = ("M70 22 H90 V34 Q90 40 98 46 Q106 52 106 64 V128 Q106 136 98 136 H62 Q54 136 54 128 "
         "V64 Q54 52 62 46 Q70 40 70 34 Z")
    s += f'<path d="{d}" {contorno("#CFE8F3")}/>'
    s += f'<path d="M62 60 V124" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".8"/>'
    s += f'<rect x="54" y="80" width="52" height="28" {contorno(BLANCO)}/>'
    s += f'<path d="M58 98 Q66 90 74 98 T90 98 T104 96" fill="none" stroke="#1F3D8C" stroke-width="3" stroke-linecap="round"/>'
    s += f'<rect x="68" y="12" width="24" height="12" rx="3" {contorno("#1F3D8C")}/>'
    return s


def limonada():
    s = f'<ellipse cx="80" cy="138" rx="34" ry="6" fill="{SOMBRA}"/>'
    s += f'<path d="M96 42 L110 10" fill="none" stroke="{TINTA}" stroke-width="9" stroke-linecap="round"/><path d="M96 42 L110 10" fill="none" stroke="{BLANCO}" stroke-width="4" stroke-linecap="round"/>'
    s += f'<path d="M96 42 L110 10" fill="none" stroke="{LECHUGA}" stroke-width="4" stroke-dasharray="4 5"/>'
    # vaso con líquido
    s += f'<path d="M48 40 H112 L104 136 H56 Z" fill="#FBF6E6" stroke="{TINTA}" stroke-width="{SW}" stroke-linejoin="round"/>'
    s += f'<path d="M51 62 H109 L104 133 H56 Z" fill="#F7E27A"/>'
    for x, y, r in ((62, 70, 8), (84, 76, -6), (70, 94, 4)):
        s += f'<rect x="{x}" y="{y}" width="16" height="16" rx="3" fill="#FFFFFF" fill-opacity=".75" stroke="#E6D37A" stroke-width="2" transform="rotate({r} {x+8} {y+8})"/>'
    s += f'<path d="M48 40 H112 L104 136 H56 Z" fill="none" stroke="{TINTA}" stroke-width="{SW}" stroke-linejoin="round"/>'
    # rodaja de limón en el borde
    s += f'<circle cx="52" cy="42" r="17" {contorno("#F3D23A")}/>'
    s += f'<circle cx="52" cy="42" r="11.5" fill="#FBEA8C"/>'
    for i in range(6):
        a = math.radians(i * 60)
        s += f'<path d="M52 42 L{52+11*math.cos(a):.1f} {42+11*math.sin(a):.1f}" stroke="#F3D23A" stroke-width="2"/>'
    return s


# ---------------------------------------------------------------- acompañamientos

def aros():
    s = f'<ellipse cx="80" cy="134" rx="50" ry="7" fill="{SOMBRA}"/>'
    aros_xy = [(56, 112, -8), (104, 112, 8), (80, 98, 0), (62, 74, -14), (100, 72, 12), (81, 50, 2)]
    for cx, cy, r in aros_xy:
        s += (f'<g transform="rotate({r} {cx} {cy})">'
              f'<ellipse cx="{cx}" cy="{cy}" rx="27" ry="19" {contorno("#E2A33E")}/>'
              f'<ellipse cx="{cx}" cy="{cy}" rx="13" ry="8" {contorno("#F2E6D2")}/>'
              f'<circle cx="{cx-16}" cy="{cy-6}" r="1.8" fill="#B8742A"/>'
              f'<circle cx="{cx+15}" cy="{cy+5}" r="1.8" fill="#B8742A"/>'
              f'<circle cx="{cx+4}" cy="{cy-13}" r="1.8" fill="#B8742A"/>'
              f'</g>')
    return s


def nuggets():
    s = f'<ellipse cx="80" cy="136" rx="56" ry="7" fill="{SOMBRA}"/>'
    # caja abierta
    s += f'<path d="M30 84 L40 132 H120 L130 84 Z" {contorno(ROJO)}/>'
    s += f'<path d="M30 84 L22 60 H138 L130 84" {contorno(ROJO_HONDO)}/>'
    formas = [
        (52, 72, "M-14 -2 Q-12 -12 0 -11 Q12 -12 14 -2 Q16 9 2 10 Q-13 12 -14 -2 Z"),
        (80, 66, "M-15 0 Q-14 -11 -1 -11 Q14 -12 15 1 Q14 11 0 11 Q-16 10 -15 0 Z"),
        (108, 72, "M-13 -3 Q-10 -12 2 -10 Q15 -9 14 2 Q12 11 -1 10 Q-15 9 -13 -3 Z"),
        (64, 92, "M-14 0 Q-13 -10 0 -10 Q13 -11 14 0 Q14 10 1 11 Q-14 11 -14 0 Z"),
        (94, 92, "M-15 -1 Q-12 -11 1 -10 Q14 -10 15 1 Q13 12 -1 10 Q-15 10 -15 -1 Z"),
    ]
    for cx, cy, d in formas:
        s += f'<path transform="translate({cx} {cy})" d="{d}" {contorno(POLLO)}/>'
        s += f'<circle cx="{cx-5}" cy="{cy-3}" r="1.6" fill="{POLLO_OSCURO}"/><circle cx="{cx+6}" cy="{cy+3}" r="1.6" fill="{POLLO_OSCURO}"/>'
    s += f'<path d="M50 108 H110" stroke="{BLANCO}" stroke-width="5" stroke-linecap="round"/>'
    s += octagono(80, 121, 7)
    # salsa
    s += f'<ellipse cx="132" cy="122" rx="16" ry="6" {contorno("#E9E5DA")}/>'
    s += f'<path d="M116 122 V132 Q132 140 148 132 V122" {contorno("#E9E5DA")}/>'
    s += f'<ellipse cx="132" cy="122" rx="12" ry="4" fill="{TOMATE}"/>'
    return s


# ---------------------------------------------------------------- postres

def sundae():
    s = f'<ellipse cx="80" cy="140" rx="30" ry="5" fill="{SOMBRA}"/>'
    # copa
    s += f'<path d="M66 138 H94 L88 130 H72 Z" {contorno("#E9E5DA")}/>'
    s += f'<rect x="76" y="110" width="8" height="22" {contorno("#E9E5DA")}/>'
    s += f'<path d="M40 78 H120 Q118 112 80 114 Q42 112 40 78 Z" {contorno("#F7F3EA")}/>'
    # helado en espiral
    s += f'<path d="M42 80 Q40 64 58 64 Q56 48 74 48 Q74 32 88 34 Q100 36 98 48 Q114 48 110 64 Q124 66 118 80 Z" {contorno("#FFF2DC")}/>'
    s += f'<path d="M58 64 Q80 72 102 64 M74 48 Q86 54 98 48" fill="none" stroke="{TINTA}" stroke-width="2.5" stroke-linecap="round"/>'
    # chocolate
    s += f'<path d="M64 46 Q80 38 102 48 Q104 58 98 56 Q96 66 92 58 Q86 64 82 56 Q74 64 72 54 Q64 58 64 46 Z" {contorno("#5A2E1A")}/>'
    # cereza
    s += f'<path d="M84 26 Q86 14 96 8" fill="none" stroke="{TINTA}" stroke-width="2.5" stroke-linecap="round"/>'
    s += f'<circle cx="82" cy="31" r="8" {contorno(ROJO)}/>'
    s += f'<circle cx="79" cy="28" r="2.2" fill="#FFFFFF" opacity=".8"/>'
    return s


def brownie():
    s = f'<ellipse cx="80" cy="122" rx="62" ry="16" {contorno(BLANCO)}/>'
    s += f'<ellipse cx="80" cy="120" rx="50" ry="11" fill="#EFEAE0"/>'
    # bloque en perspectiva
    s += f'<path d="M36 70 L84 58 L128 72 L80 86 Z" {contorno("#7A4527")}/>'
    s += f'<path d="M36 70 L80 86 V116 L36 100 Z" {contorno("#4E2812")}/>'
    s += f'<path d="M80 86 L128 72 V102 L80 116 Z" {contorno("#5E3118")}/>'
    # grietas y nueces
    s += f'<path d="M56 70 L66 74 L74 70 M92 68 L100 73" stroke="#4E2812" stroke-width="2" fill="none" stroke-linecap="round"/>'
    for cx, cy, r in ((60, 66, -15), (84, 74, 10), (100, 66, 25)):
        s += f'<ellipse cx="{cx}" cy="{cy}" rx="7" ry="4.5" transform="rotate({r} {cx} {cy})" {contorno("#D2A465")}/>'
        s += f'<path d="M{cx-4} {cy} H{cx+4}" stroke="#A8783C" stroke-width="1.6" transform="rotate({r} {cx} {cy})"/>'
    return s


# ---------------------------------------------------------------- combos

def combo(capas):
    s = ""
    # vaso detrás a la derecha
    s += f'<g transform="translate(54 -4) scale(.72)">{vaso_refresco()}</g>'
    # papas detrás a la izquierda
    s += f'<g transform="translate(-6 6) scale(.66)">{papas()}</g>'
    # hamburguesa al frente
    s += f'<g transform="translate(13 44) scale(.84)">{hamburguesa(capas)}</g>'
    return s


# ---------------------------------------------------------------- salida

PRODUCTOS = {
    "combo-stop": ("combos", lambda: combo(CLASICA)),
    "combo-doble": ("combos", lambda: combo(DOBLE)),
    "combo-pollo": ("combos", lambda: combo(POLLO_C)),
    "clasica": ("hamburguesas", lambda: hamburguesa(CLASICA, base=128)),
    "doble-queso": ("hamburguesas", lambda: hamburguesa(DOBLE, base=130)),
    "bacon-bbq": ("hamburguesas", lambda: hamburguesa(BACON, base=130)),
    "veggie": ("hamburguesas", lambda: hamburguesa(VEGGIE_C, base=128, sesamo=False)),
    "papas-fritas": ("acompanamientos", lambda: papas()),
    "papas-queso": ("acompanamientos", lambda: papas(con_queso=True)),
    "aros-cebolla": ("acompanamientos", aros),
    "nuggets": ("acompanamientos", nuggets),
    "refresco": ("bebidas", lambda: vaso_refresco()),
    "agua": ("bebidas", agua),
    "limonada": ("bebidas", limonada),
    "sundae": ("postres", sundae),
    "brownie": ("postres", brownie),
}


def campana():
    """Ilustración genérica para productos creados por el usuario: campana de servir sobre plato."""
    s = f'<ellipse cx="80" cy="132" rx="56" ry="6" fill="{SOMBRA}"/>'
    s += f'<ellipse cx="80" cy="120" rx="60" ry="11" {contorno(BLANCO)}/>'
    s += f'<path d="M30 116 Q30 58 80 58 Q130 58 130 116 Z" {contorno("#C9CED3")}/>'
    s += f'<path d="M48 104 Q48 74 72 68" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity=".8"/>'
    s += f'<path d="M26 116 H134" {contorno("none")}/>'
    s += f'<rect x="72" y="46" width="16" height="12" rx="4" {contorno(ROJO)}/>'
    s += f'<path d="M80 28 L83 35 L90 35 L84.5 39.5 L86.5 46 L80 42 L73.5 46 L75.5 39.5 L70 35 L77 35 Z" fill="{QUESO}" stroke="{TINTA}" stroke-width="2" stroke-linejoin="round"/>'
    return s


def svg(fondo, cuerpo, titulo):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="{titulo}">'
            f'<rect width="160" height="160" fill="{fondo}"/>{cuerpo}</svg>\n')


def main():
    salida = pathlib.Path(sys.argv[1])
    salida.mkdir(parents=True, exist_ok=True)
    for pid, (cat, fn) in PRODUCTOS.items():
        (salida / f"{pid}.svg").write_text(svg(FONDOS[cat], fn(), pid), encoding="utf-8")
    # Una genérica por categoría para los productos que crea el usuario.
    for cat, fondo in FONDOS.items():
        (salida / f"nuevo-{cat}.svg").write_text(svg(fondo, campana(), "producto nuevo"), encoding="utf-8")
    print(f"{len(PRODUCTOS)} ilustraciones + {len(FONDOS)} genéricas en {salida}")


if __name__ == "__main__":
    main()
