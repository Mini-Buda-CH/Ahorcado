# Ahorcado

Ahorcado multijugador por salas. El proyector muestra la frase en un letrero de aeropuerto con paletas que giran, cada celular es un teclado y la laptop del anfitrión dirige la partida. Funciona entre navegadores con P2P (WebRTC por PeerJS), sin servidor propio.

## Cómo se juega

1. En la laptop: **Crear sala**. Aparece un QR y una clave de 5 letras. **Proyector** abre otra ventana para pasarla a la TV: muestra el QR, la clave y quién se une, y luego el letrero. Tócala una vez para pantalla completa y sonido.
2. Cada persona escanea el QR (o escribe la clave), pone su nombre y elige color.
3. El anfitrión elige rondas (3, 5 u 8), tiempo por turno y categoría. Puede escribir una frase propia (si la deja vacía sale una del banco) y una pista que aparece en el proyector. La pista también se puede cambiar durante la ronda.
4. Los turnos rotan. En tu turno eliges una letra o intentas **Resolver la frase**. Acertar suma puntos y sigues; fallar suma un error al muñeco y pasa el turno.
5. Con 6 errores nadie gana la ronda. Al final de las rondas, podio en el proyector.

Detalle completo en [docs/requerimientos.md](docs/requerimientos.md).

## Tecnologías

- HTML, CSS y JavaScript con módulos nativos. Sin compilación.
- [PeerJS](https://peerjs.com/) para la conexión P2P y [qrcode](https://www.npmjs.com/package/qrcode) para el QR, cargados desde jsDelivr con el import map de `index.html`.
- Web Animations API para el letrero y Web Audio para el clac de las paletas. Sin archivos de audio.
- Pruebas con el corredor nativo de Node (`node --test`).
- Estilo basado en [docs/DESIGN.md](docs/DESIGN.md).

## Estructura

```
index.html                 página única
manifest.webmanifest       instalación como app
sw.js                      caché sin conexión
assets/logo/               logos e íconos
src/
  main.js                  une red, reglas y vistas
  partida/partida.js       reglas de la partida (funciones puras)
  palabras/banco.js        frases por categoría
  palabras/letras.js       acentos, Ñ, máscara y comparación
  letrero/letrero.js       letrero de aeropuerto
  letrero/sonido.js        clac de las paletas
  munieco/munieco.js       horca y muñeco en SVG
  red/red.js               conexión P2P
  comun/                   ayudas de HTML y piezas compartidas
  inicio/ monitor/ proyector/ jugador/   una vista por carpeta
  estilos/                 tokens, base, componentes y letrero
tests/                     pruebas de reglas y letras
docs/                      requerimientos, guía de estilo y auditoría
release/Ahorcado.zip       todo listo para el repo público
```

Para agregar frases, edita `src/palabras/banco.js`.

## Desarrollo

Requiere Node 20 o más y Python 3.

```bash
npm install
```

```bash
npm run dev
```

Abre http://localhost:5173.

```bash
npm test
```

Para probar sin el servidor público de PeerJS, levanta uno local con `npm run peer` y en la consola del navegador escribe `localStorage.setItem('ahorcado.peer', '127.0.0.1:9000')`. Borra esa clave para volver al servidor público.

## Publicar en GitHub Pages

1. Genera el paquete con `npm run zip` (usa el último commit).
2. Crea el repo público `Ahorcado` y sube el contenido de la carpeta `Ahorcado/` del ZIP.
3. Sin Actions: **Settings, Pages, Build and deployment, Source: Deploy from a branch**, rama `main`, carpeta `/ (root)`. Cada push a `main` queda publicado en uno o dos minutos.

## Fases

| Fase | Estado | Dónde |
|------|--------|-------|
| Requerimientos | Hecho | `docs/requerimientos.md` |
| Diseño | Hecho | `docs/DESIGN.md`, `docs/auditoria-diseno.md`, `src/estilos/tokens.css` |
| Codificación | Hecho | `src/` |
| Prueba | Hecho | `tests/`, prueba de punta a punta con Playwright: monitor, proyector y 3 jugadores |
| Mantenimiento | En curso | Pendientes abajo |

## Pendientes

- [ ] Prueba de punta a punta automatizada dentro del repo.
- [ ] Mantener la pantalla encendida en el monitor y el proyector (Wake Lock).
- [ ] Probar el clac en el proyector real; el navegador de prueba no tiene salida de audio.
- [ ] El proyector lee la partida completa de `localStorage` del mismo navegador del anfitrión. No viaja por la red, pero quien use esa laptop podría verla.

## Licencia

MIT. Ver [LICENSE](LICENSE).
