// Vista del jugador en su celular: la frase, su turno y el teclado

import { buscarJugador, coloresOcupados, ranking, COLORES } from '../partida/partida.js';
import { MAX_FRASE } from '../palabras/letras.js';
import { esc, colorJugador, logo, icono, barraTiempo, region, pintar } from '../comun/html.js';
import {
  listaJugadores,
  listaRanking,
  frasePlana,
  claseTecla,
  nombre,
  textoUltimo,
  textoResultado,
  textoErrores,
  textoRonda,
  mascaraFinal,
} from '../comun/piezas.js';

// Mismo orden que el teclado del celular
const FILAS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM'];

// Los colores de otros jugadores aparecen bloqueados
function muestras(jugador, estado) {
  const ocupados = coloresOcupados(estado, jugador.id);

  const botones = COLORES.map((color) => {
    const activo = jugador.color === color;
    const ocupado = ocupados.includes(color);

    return `<button type="button" class="muestra" data-accion="color" data-valor="${color}" aria-pressed="${activo}" aria-label="Color ${color}${ocupado ? ', ocupado' : ''}" ${ocupado ? 'disabled' : ''} ${colorJugador(color)}></button>`;
  });

  return `<div class="muestras">${botones.join('')}</div>`;
}

function lugar(estado, jugador) {
  return ranking(estado).findIndex((otro) => otro.id === jugador.id) + 1;
}

function estadoTurno(estado, jugador, ctx) {
  if (estado.fase !== 'ronda') {
    return '';
  }

  if (!jugador.participa) {
    return '<p class="aviso">Entraste a media ronda. Juegas desde la siguiente.</p>';
  }

  const mio = estado.turno === jugador.id;
  const texto = mio ? 'Tu turno' : `Turno de ${esc(nombre(estado, estado.turno))}`;

  return `
    <div class="estado-turno ${mio ? 'mio' : ''}" role="status">
      <p class="titulo-chico">${texto}</p>
      ${barraTiempo(estado, ctx.inicioTiempo)}
      <p class="ultimo">${esc(textoUltimo(estado))}</p>
    </div>
  `;
}

function teclado(estado, jugador) {
  const mio = estado.fase === 'ronda' && estado.turno === jugador.id;

  const filas = FILAS.map((fila) => {
    const teclas = [...fila].map((letra) => {
      const clase = claseTecla(estado, letra);
      const bloqueada = !mio || clase !== '';

      const etiqueta = clase === 'acierto' ? `${letra}, acierto` : clase === 'fallo' ? `${letra}, fallo` : letra;

      return `<button class="tecla ${clase}" data-accion="letra" data-valor="${letra}" aria-label="${etiqueta}" ${bloqueada ? 'disabled' : ''}>${letra}</button>`;
    });

    return `<div class="fila-teclas">${teclas.join('')}</div>`;
  });

  return `<div class="teclado" role="group" aria-label="Teclado">${filas.join('')}</div>`;
}

function resolver(estado, jugador, ctx) {
  const mio = estado.fase === 'ronda' && estado.turno === jugador.id;

  if (!mio) {
    return '';
  }

  if (!ctx.resolviendo) {
    return '<button class="secundario grande" data-accion="abrirResolver">Resolver la frase</button>';
  }

  return `
    <form class="formulario" data-formulario="resolver">
      <label for="intento">Escribe la frase completa. Si fallas cuenta como error.</label>
      <input id="intento" name="intento" maxlength="${MAX_FRASE}" autocomplete="off" autocapitalize="characters" required />
      <div class="fila">
        <button class="fantasma" type="button" data-accion="cerrarResolver">Cancelar</button>
        <button class="primario" type="submit">Resolver</button>
      </div>
    </form>
  `;
}

function cuerpo(estado, jugador, ctx) {
  if (estado.fase === 'lobby') {
    return `
      <section class="tarjeta">
        <p class="titulo-chico">Ya estás dentro</p>
        <p class="tenue">El anfitrión iniciará la partida. Mientras, elige tu color.</p>
        ${muestras(jugador, estado)}
      </section>
      <section class="tarjeta">
        <h2 class="subtitulo">En la sala</h2>
        ${listaJugadores(estado)}
      </section>
    `;
  }

  if (estado.fase === 'fin') {
    const puesto = lugar(estado, jugador);

    return `
      <section class="tarjeta ${puesto === 1 ? 'exito' : ''}">
        <p class="titulo-chico">${puesto === 1 ? 'Ganaste la partida' : `Quedaste en el lugar ${puesto}`}</p>
        <p class="tenue">${jugador.puntos} puntos</p>
      </section>
      <section class="tarjeta">
        <h2 class="subtitulo">Resultado final</h2>
        ${listaRanking(estado)}
      </section>
    `;
  }

  const final = estado.fase === 'entre';
  const tono = estado.resultado?.tipo === 'resuelta' ? 'exito' : 'error';

  const resultado = !final ? '' : `
    <section class="tarjeta ${tono}">
      <p class="titulo-chico">${esc(textoResultado(estado))}</p>
      <p>Esperando la siguiente ronda.</p>
    </section>
  `;

  return `
    ${estadoTurno(estado, jugador, ctx)}
    ${resultado}
    <section class="frase-jugador">
      <p class="pastilla">${esc(estado.tema)}</p>
      ${frasePlana(mascaraFinal(estado))}
      <p class="tenue datos-ronda"><span>${textoRonda(estado)}</span><span>${textoErrores(estado)}</span></p>
    </section>
    ${final ? '' : teclado(estado, jugador)}
  `;
}

export function montarJugador(raiz, ctx) {
  const { estado, yo } = ctx;
  const jugador = buscarJugador(estado, yo.id);

  if (raiz.dataset.vista !== 'jugador') {
    raiz.dataset.vista = 'jugador';
    raiz.innerHTML = `
      <main class="jugador">
        <header class="barra">
          ${logo()}
          <p class="clave-mini" data-region="nombre"></p>
          <button class="fantasma" data-accion="salir" aria-label="Salir">${icono('salir')}</button>
        </header>
        <div class="jugador-cuerpo" data-region="cuerpo"></div>
        <div data-region="resolver-fijo"></div>
      </main>
    `;
  }

  if (!jugador) {
    pintar(region(raiz, 'cuerpo'), '<p class="tenue">Conectando con la sala.</p>');
    return;
  }

  pintar(region(raiz, 'nombre'), `<span ${colorJugador(jugador.color)} class="chip"><span class="ficha-color"></span>${esc(jugador.nombre)}</span> <strong class="mis-puntos">${jugador.puntos} pts</strong>`);
  pintar(region(raiz, 'cuerpo'), cuerpo(estado, jugador, ctx));

  // El formulario vive fuera del cuerpo para no perder lo escrito al repintar
  pintar(region(raiz, 'resolver-fijo'), resolver(estado, jugador, ctx));
}
