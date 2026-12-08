// Pantalla para el público: letrero de aeropuerto, muñeco, turno y puntos. Sin botones

import { MIN_JUGADORES, buscarJugador, ranking } from '../partida/partida.js';
import { esc, logo, colorJugador, barraTiempo, region, esqueleto, pintar } from '../comun/html.js';
import {
  listaJugadores,
  listaRanking,
  letrasUsadas,
  textoUltimo,
  textoResultado,
  textoErrores,
  textoRonda,
  mascaraFinal,
} from '../comun/piezas.js';
import { munieco } from '../munieco/munieco.js';
import { montarLetrero } from '../letrero/letrero.js';

function lobby(raiz, ctx) {
  const { estado } = ctx;
  const conectados = estado.jugadores.filter((jugador) => jugador.conectado).length;

  esqueleto(raiz, 'proyector-lobby', `
    <main class="proyectar">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Ahorcado</p>
      </header>
      <div class="qr" data-region="qr"></div>
      <section class="proyectar-texto">
        <h1 class="titulo">Salva al muñeco, letra por letra</h1>
        <p class="cuerpo" data-region="aviso"></p>
        <p class="proyectar-url">${esc(ctx.urlUnirse)}</p>
        <p class="proyectar-clave">${esc(estado.codigo)}</p>
        <div data-region="jugadores"></div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'qr'), ctx.qr);
  pintar(region(raiz, 'aviso'), conectados < MIN_JUGADORES ? 'Escanea el código o escribe la clave en tu celular.' : 'Todo listo. La partida empieza en un momento.');
  pintar(region(raiz, 'jugadores'), estado.jugadores.length > 0 ? listaJugadores(estado) : '');
}

function turno(estado, ctx) {
  if (estado.fase === 'entre') {
    return `
      <p class="etiqueta">Fin de la ronda</p>
      <h2 class="titulo-chico">${esc(textoResultado(estado))}</h2>
    `;
  }

  const jugador = buscarJugador(estado, estado.turno);

  if (!jugador) {
    return '<p class="cuerpo">Esperando jugadores.</p>';
  }

  return `
    <p class="etiqueta">Turno de</p>
    <h2 class="turno-grande" ${colorJugador(jugador.color)}><span class="ficha-color"></span>${esc(jugador.nombre)}</h2>
    ${barraTiempo(estado, ctx.inicioTiempo)}
    <p class="ultimo">${esc(textoUltimo(estado))}</p>
  `;
}

function ronda(raiz, ctx) {
  const { estado } = ctx;

  esqueleto(raiz, 'proyector-ronda', `
    <main class="pantalla">
      <header class="pantalla-barra">
        ${logo()}
        <p class="pantalla-ronda" data-region="ronda"></p>
        <p class="pastilla" data-region="tema"></p>
        <p class="clave-mini" data-region="clave"></p>
      </header>
      <p class="pantalla-pista" data-region="pista" aria-live="polite"></p>
      <section class="tablero">
        <div class="letrero" role="img" data-region="letrero"></div>
      </section>
      <section class="tarjeta pantalla-munieco">
        <div data-region="munieco"></div>
        <p class="errores" data-region="errores"></p>
      </section>
      <section class="tarjeta pantalla-turno" data-region="turno-tarjeta">
        <div data-region="turno" aria-live="polite"></div>
        <div data-region="usadas"></div>
      </section>
      <section class="tarjeta pantalla-ranking">
        <h2 class="subtitulo">Puntos</h2>
        <div data-region="ranking"></div>
      </section>
    </main>
  `);

  const tarjeta = region(raiz, 'turno-tarjeta');

  tarjeta.classList.toggle('exito', estado.resultado?.tipo === 'resuelta');
  tarjeta.classList.toggle('error', estado.resultado?.tipo === 'ahorcado');

  pintar(region(raiz, 'ronda'), textoRonda(estado));
  pintar(region(raiz, 'tema'), esc(estado.tema));
  pintar(region(raiz, 'pista'), estado.pista ? `<span>Pista</span>${esc(estado.pista)}` : '');
  pintar(region(raiz, 'clave'), `Sala ${esc(estado.codigo)}`);
  pintar(region(raiz, 'munieco'), munieco(estado.errores));
  pintar(region(raiz, 'errores'), textoErrores(estado));
  pintar(region(raiz, 'turno'), turno(estado, ctx));
  pintar(region(raiz, 'usadas'), letrasUsadas(estado));
  pintar(region(raiz, 'ranking'), listaRanking(estado, 6));

  montarLetrero(region(raiz, 'letrero'), mascaraFinal(estado), {
    clave: `${estado.ronda}-${estado.mascara.length}`,
    alGirar: ctx.alGirar,
  });
}

function podio(estado) {
  const primeros = ranking(estado).slice(0, 3);
  const orden = [1, 0, 2].filter((i) => primeros[i]);

  const columnas = orden.map((i) => {
    const jugador = primeros[i];

    return `
      <li class="escalon escalon-${i + 1}" ${colorJugador(jugador.color)}>
        <span class="ficha-color"></span>
        <span class="nombre">${esc(jugador.nombre)}</span>
        <span class="puntos">${jugador.puntos} pts</span>
        <span class="bloque">${i + 1}</span>
      </li>
    `;
  });

  return `<ol class="podio">${columnas.join('')}</ol>`;
}

function fin(raiz, ctx) {
  const { estado } = ctx;

  esqueleto(raiz, 'proyector-fin', `
    <main class="pantalla-fin">
      <header class="marca">
        ${logo()}
        <p class="marca-nombre">Ahorcado</p>
      </header>
      <h1 class="titulo">Fin de la partida</h1>
      <div data-region="podio"></div>
      <section class="tarjeta">
        <div data-region="ranking"></div>
      </section>
    </main>
  `);

  pintar(region(raiz, 'podio'), podio(estado));
  pintar(region(raiz, 'ranking'), listaRanking(estado));
}

export function montarProyector(raiz, ctx) {
  const fases = {
    lobby,
    ronda,
    entre: ronda,
    fin,
  };

  fases[ctx.estado.fase](raiz, ctx);
}
