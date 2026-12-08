# Auditoría de diseño

Revisión de las tres pantallas contra `docs/DESIGN.md` con las skills ui-ux-pro-max, Hallmark (con su linter `sloplint`), impeccable y taste-skill. Capturas a 1920×1080 para monitor y proyector, y a 390 px para el jugador y el proyector en pantalla chica.

## Corregido

| Hallazgo | Regla | Cambio |
|----------|-------|--------|
| Colores literales en el tablero y en las paletas | Hallmark 48, impeccable: tokens | Tokens `--degradado-tablero`, `--paleta-arriba` y `--paleta-abajo` |
| Separaciones de 3 y 5 px | Hallmark 24b: escala de 4 px | `--espacio-1` |
| "Ronda 1 de 5 · 1 de 6 errores" unido con punto medio | Hallmark 10 | Dos textos separados por espacio de diseño |
| Márgenes y alineación con izquierda y derecha | impeccable: propiedades lógicas | `margin-inline-start` y `text-align: end` |
| Botones de opción sin respuesta al pasar el puntero | taste-skill: todo botón responde | Borde blanco al pasar |
| Letras falladas rojas invisibles sobre la tarjeta roja de "ahorcado" | Contraste | Casilla oscura tachada en rojo |
| Encabezado del proyector desbordado a 390 px | ui-ux-pro-max: sin scroll horizontal | El encabezado se acomoda en dos líneas |
| Muñeco enorme en pantalla chica | Jerarquía | Alto máximo de 240 px |
| El cambio de turno no se anunciaba en el celular | impeccable: ARIA | `role="status"` en el aviso de turno |
| Teclas sin decir si fueron acierto o fallo | impeccable: ARIA | Etiqueta "Z, fallo" o "E, acierto" |
| Paletas chicas con frases cortas | Lectura a distancia | Tope de la paleta de 120 a 160 px |
| La franja de la pista cortaba las letras usadas del proyector | ui-ux-pro-max: nada recortado | La fila de abajo toma su alto y el muñeco se limita a 30 % del alto |

## Se mantiene a propósito

| Aviso | Motivo |
|-------|--------|
| Hallmark 2a: degradado morado a rosa | Es el degradado de tarjeta que define DESIGN.md |
| Hallmark 7b: blanco puro | DESIGN.md usa Snow `#FFFFFF` para titulares, texto principal y botón secundario |
| Hallmark 20: sello en comentario | La regla del proyecto pide solo los comentarios necesarios |
| taste-skill: sin violeta | Blurple `#5865F2` es el color de marca de DESIGN.md |
| Teclas del celular de 32 px de ancho | Son 10 por fila como el teclado del teléfono; miden 52 px de alto y pasan el mínimo de 24 px de WCAG 2.5.8 |
| Puntos de color junto a cada nombre | No son decoración: identifican al jugador en turno y en los puntos |

## Revisado sin cambios

- Titulares en mayúsculas, peso 900 y tracking `-0.01em`; cuerpo Inter 16 px con interlineado 1.5.
- Radios: botones 12 px, tarjetas 16 px, paneles 24 px, pastillas 104 px.
- Sin sombras en paneles.
- Blurple solo en el botón principal.
- Foco visible en todos los controles.
- Movimiento reducido: las paletas aparecen sin giro, el muñeco sin trazo y la barra de tiempo quieta.
- El letrero solo anima `transform`.
- Iconos en SVG, sin emojis.

## Letrero de aeropuerto

Cada casilla tiene dos mitades fijas y dos hojas. Al cambiar, la hoja de arriba cae con la letra vieja y la de abajo baja con la nueva, con la bisagra marcada al centro. Antes de caer en la correcta pasa por 4 a 8 letras al azar, y las casillas arrancan en cascada con 40 ms de diferencia. Cada giro suena con un clac sintetizado en el proyector.
