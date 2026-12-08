// Panel del anfitrión: arma la sala, elige la frase y dirige las rondas

import { RONDAS, SEGUNDOS, MIN_JUGADORES, MAX_JUGADORES, buscarJugador } from '../partida/partida.js';
import { CATEGORIAS, TODAS } from '../palabras/banco.js';
import { MAX_FRASE, MAX_PISTA } from '../palabras/letras.js';
import { esc, logo, icono, barraTiempo, region, esqueleto, pintar } from '../comun/html.js';
import {
  listaJugadores,
  listaRanking,
  letrasUsadas,
  frasePlana,
  chipJugador,
  textoUltimo,
  textoResultado,
  textoErrores,
  textoRonda,
  mascaraFinal,
} from '../comun/piezas.js';
import { munieco } from '../munieco/munieco.js';

function grupo(nombre, accion, opciones, actual) {
  const botones = opciones
    .map(([valor, texto]) => `<button class="opcion" data-accion="${accion}" data-valor="${valor}" aria-pressed="${actual === valor}">${texto}</button>`)
    .join('');

  return `
    <div class="ajuste">
      <p class="etiqueta">${nombre}</p>
      <div class="grupo" role="group" aria-label="${nombre}">${botones}</div>
    </div>
  `;
}

function ajustes(estado) {
  const rondas = estado.fase === 'lobby' ? grupo('Rondas', 'rondas', RONDAS.map((n) => [n, n]), estado.rondas) : '';
  const tiempos = SEGUNDOS.map((s) => [s, s === 0 ? 'Sin límite' : `${s} s`]);
  const categorias = [[TODAS, 'Todas'], ...CATEGORIAS.map((categoria) => [categoria.id, categoria.corto])];

  return `
    ${rondas}
    ${grupo('Tiempo por turno', 'segundos', tiempos, estado.segundos)}
    ${grupo('Categoría', 'categoria', categorias, estado.categoria)}
  `;
}

// El campo va en el esqueleto para no perder lo escrito al repintar
function campoFrase() {
  return `
    <div class="ajuste">
      <label for="frase-propia">Frase propia (opcional)</label>
      <input id="frase-propia" maxlength="${MAX_FRASE}" autocomplete="off" placeholder="Si la dejas vacía sale una del banco" />
    </div>
    <div class="ajuste">
      <label for="pista-propia">Pista (opcional)</label>
      <input id="pista-propia" maxlength="${MAX_PISTA}" autocomplete="off" placeholder="Se muestra en el proyector" />
    </div>
  `;
}

function barra(estado) {
  const sonido = estado.sonido ? 'Silenciar proyector' : 'Activar sonido del proyector';
  const ronda = estado.ronda > 0 ? `<span>${textoRonda(estado)}</span>` : '';

  return `
    <header class="barra">
      ${logo()}
      <p class="clave-mini barra-datos"><span>Sala <strong>${esc(estado.codigo)}</strong></span>${ronda}</p>
      <div class="mandos">
        <button class="fantasma" data-accion="abrirProyector">${icono('proyector')}Proyector</button>
        <button class="fantasma" data-accion="sonido" aria-pressed="${estado.sonido}" aria-label="${sonido}">${icono(estado.sonido ? 'sonido' : 'mudo')}</button>
        <button class="fantasma" data-accion="salir">${icono('salir')}Salir</button>
      </div>
    </header>
  `;
}

function lobby(raiz, ctx) {
  const { estado } = ctx;
  const conectados = estado.jugadores.filter((jugador) => jugador.conectado).length;
  const faltan = MIN_JUGADORES - conectados;

  esqueleto(raiz, 'monitor-lobby', `
    <main class="monitor lobby">
      <div data-region="barra"></div>
      <section class="lobby-sala">
        <h1 class="titulo">Ahorcado</h1>
        <p class="cuerpo">Escanea el código o entra con la clave de sala.</p>
        <div class="lobby-codigo">
          <div class="qr" data-region="qr"></div>
          <p class="clave" data-region="clave"></p>
        </div>
      </section>
      <section class="lobby-panel">
        <h2 class="subtitulo" data-region="titulo-jugadores"></h2>
        <div data-region="jugadores"></div>
        <div class="ajustes" data-region="ajustes"></div>
        ${campoFrase()}
        <div class="acciones" data-region="iniciar"></div>
      </section>
    </main>
  `);

  const texto = faltan > 0 ? `Faltan ${faltan} jugador${faltan === 1 ? '' : 'es'}` : 'Iniciar partida';

  pintar(region(raiz, 'barra'), barra(estado));
  pintar(region(raiz, 'qr'), ctx.qr);
  pintar(region(raiz, 'clave'), `<span>${esc(estado.codigo)}</span><small>${esc(ctx.urlUnirse)}</small>`);
  pintar(region(raiz, 'titulo-jugadores'), `Jugadores (${estado.jugadores.length}/${MAX_JUGADORES})`);
  pintar(region(raiz, 'jugadores'), listaJugadores(estado));
  pintar(region(raiz, 'ajustes'), ajustes(estado));
  pintar(region(raiz, 'iniciar'), `<button class="primario grande" data-accion="iniciar" ${faltan > 0 ? 'disabled' : ''}>${texto}</button>`);
}

function respuesta(ctx) {
  const visible = ctx.verRespuesta;

  return `
    <button class="secundario ver" data-ver aria-pressed="${visible}">${icono('ojo')}Mantén presionado para ver la respuesta</button>
    <p class="respuesta" ${visible ? '' : 'hidden'}>${esc(ctx.estado.frase)}</p>
  `;
}

function turno(estado, ctx) {
  const jugador = buscarJugador(estado, estado.turno);

  if (!jugador) {
    return '<p class="tenue">Nadie conectado para jugar. Esperando que vuelva alguien.</p>';
  }

  return `
    <p class="etiqueta">En turno</p>
    <p class="turno-nombre">${chipJugador(jugador)}</p>
    ${barraTiempo(estado, ctx.inicioTiempo)}
  `;
}

function ronda(raiz, ctx) {
  const { estado, publico } = ctx;
  const cerrada = estado.fase !== 'ronda';

  esqueleto(raiz, 'monitor-ronda', `
    <main class="monitor anfitrion">
      <div class="barra-completa" data-region="barra"></div>
      <section class="tarjeta anfitrion-frase">
        <p class="pastilla" data-region="tema"></p>
        <div data-region="frase"></div>
        <div class="respuesta-caja" data-region="respuesta"></div>
        <form class="pista-ronda" data-formulario="pista" data-region="pista-ronda">
          <label for="pista-ronda">Pista en el proyector</label>
          <div class="fila">
            <input id="pista-ronda" name="pista" maxlength="${MAX_PISTA}" autocomplete="off" placeholder="Escribe una pista y pulsa Mostrar" />
            <button class="fantasma" type="submit">Mostrar</button>
          </div>
        </form>
      </section>
      <section class="tarjeta anfitrion-turno" data-region="turno-tarjeta">
        <div data-region="turno"></div>
        <p class="ultimo" data-region="ultimo" aria-live="polite"></p>
        <div class="acciones" data-region="mandos"></div>
      </section>
      <section class="tarjeta anfitrion-munieco">
        <div data-region="munieco"></div>
        <p class="errores" data-region="errores"></p>
        <div data-region="usadas"></div>
      </section>
      <section class="tarjeta anfitrion-ranking">
        <h2 class="subtitulo">Puntos</h2>
        <div data-region="ranking"></div>
      </section>
      <section class="tarjeta anfitrion-siguiente" data-region="siguiente-tarjeta" hidden>
        <h2 class="subtitulo">Siguiente ronda</h2>
        <div class="ajustes" data-region="ajustes"></div>
        ${campoFrase()}
        <button class="primario grande" data-accion="iniciar">Siguiente ronda</button>
      </section>
    </main>
  `);

  region(raiz, 'siguiente-tarjeta').hidden = estado.fase !== 'entre';
  region(raiz, 'turno-tarjeta').classList.toggle('exito', estado.resultado?.tipo === 'resuelta');
  region(raiz, 'turno-tarjeta').classList.toggle('error', estado.resultado?.tipo === 'ahorcado');

  pintar(region(raiz, 'barra'), barra(estado));
  const formularioPista = region(raiz, 'pista-ronda');

  formularioPista.hidden = cerrada;

  // Cada ronda el campo arranca con la pista que se dio al iniciar
  if (formularioPista.dataset.ronda !== String(estado.ronda)) {
    formularioPista.dataset.ronda = String(estado.ronda);
    formularioPista.pista.value = estado.pista;
  }

  pintar(region(raiz, 'tema'), esc(estado.tema));
  pintar(region(raiz, 'frase'), frasePlana(mascaraFinal(publico)));
  pintar(region(raiz, 'respuesta'), cerrada ? '' : respuesta(ctx));
  pintar(region(raiz, 'turno'), cerrada ? `<h2 class="titulo-chico">${esc(textoResultado(publico))}</h2>` : turno(estado, ctx));
  pintar(region(raiz, 'ultimo'), cerrada ? '' : esc(textoUltimo(publico)));
  pintar(region(raiz, 'mandos'), cerrada ? '' : `<button class="fantasma" data-accion="saltar">${icono('saltar')}Saltar turno</button>`);
  pintar(region(raiz, 'munieco'), munieco(estado.errores));
  pintar(region(raiz, 'errores'), textoErrores(estado));
  pintar(region(raiz, 'usadas'), letrasUsadas(publico));
  pintar(region(raiz, 'ranking'), listaRanking(publico));
  pintar(region(raiz, 'ajustes'), ajustes(estado));
}

function fin(raiz, ctx) {
  const { estado, publico } = ctx;

  esqueleto(raiz, 'monitor-fin', `
    <main class="monitor fin">
      <div data-region="barra"></div>
      <section class="resultado">
        <h1 class="titulo">Fin de la partida</h1>
        <p class="cuerpo" data-region="resumen"></p>
        <div data-region="ranking"></div>
        <button class="primario grande" data-accion="nuevaPartida">Nueva partida</button>
      </section>
    </main>
  `);

  pintar(region(raiz, 'barra'), barra(estado));
  pintar(region(raiz, 'resumen'), `Última frase: ${esc(estado.resultado?.frase)}. ${esc(textoResultado(publico))}.`);
  pintar(region(raiz, 'ranking'), listaRanking(publico));
}

export function montarMonitor(raiz, ctx) {
  const fases = {
    lobby,
    ronda,
    entre: ronda,
    fin,
  };

  fases[ctx.estado.fase](raiz, ctx);
}
