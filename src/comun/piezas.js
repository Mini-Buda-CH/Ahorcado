// Piezas que comparten monitor, proyector y jugador

import { buscarJugador, ranking, MAX_ERRORES } from '../partida/partida.js';
import { ABECEDARIO, esLetra, normalizar } from '../palabras/letras.js';
import { esc, colorJugador } from './html.js';

export function nombre(estado, id) {
  return buscarJugador(estado, id)?.nombre ?? 'Alguien';
}

export function chipJugador(jugador) {
  return `<span class="chip" ${colorJugador(jugador?.color)}><span class="ficha-color"></span>${esc(jugador?.nombre)}</span>`;
}

export function listaJugadores(estado) {
  if (estado.jugadores.length === 0) {
    return '<p class="tenue">Esperando jugadores.</p>';
  }

  const filas = estado.jugadores.map((jugador) => {
    const clase = jugador.conectado ? '' : 'desconectado';

    return `<li class="${clase}" ${colorJugador(jugador.color)}><span class="ficha-color"></span><span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span></li>`;
  });

  return `<ul class="jugadores">${filas.join('')}</ul>`;
}

export function listaRanking(estado, limite = Infinity) {
  const filas = ranking(estado).slice(0, limite).map((jugador, i) => {
    const clases = [jugador.id === estado.turno ? 'en-turno' : '', jugador.conectado ? '' : 'desconectado'].join(' ');

    return `
      <li class="${clases}" ${colorJugador(jugador.color)}>
        <span class="lugar">${i + 1}</span>
        <span class="ficha-color"></span>
        <span class="nombre" title="${esc(jugador.nombre)}">${esc(jugador.nombre)}</span>
        <span class="puntos">${jugador.puntos}</span>
      </li>
    `;
  });

  return `<ol class="ranking">${filas.join('')}</ol>`;
}

// Letras reveladas: con ellas se sabe qué letras usadas fueron aciertos
function aciertos(estado) {
  return new Set(estado.mascara.filter((caracter) => caracter && esLetra(caracter)).map(normalizar));
}

export function letrasUsadas(estado) {
  const buenas = aciertos(estado);

  const letras = ABECEDARIO.map((letra) => {
    const usada = estado.usadas.includes(letra);
    const clase = usada ? (buenas.has(letra) ? 'acierto' : 'fallo') : '';
    const etiqueta = usada ? (buenas.has(letra) ? `${letra}, acierto` : `${letra}, fallo`) : letra;

    return `<li class="${clase}" aria-label="${etiqueta}">${letra}</li>`;
  });

  return `<ul class="usadas">${letras.join('')}</ul>`;
}

export function claseTecla(estado, letra) {
  if (!estado.usadas.includes(letra)) {
    return '';
  }

  return aciertos(estado).has(letra) ? 'acierto' : 'fallo';
}

// Letrero sencillo sin giro, para celular y monitor
export function frasePlana(mascara) {
  const grupos = [];
  let actual = [];

  for (const caracter of mascara) {
    if (caracter === ' ') {
      grupos.push(actual);
      actual = [];
      continue;
    }

    actual.push(caracter);
  }

  grupos.push(actual);

  const casilla = (caracter) => `<span class="${caracter ? '' : 'oculta'}">${esc(caracter ?? '')}</span>`;

  const texto = grupos
    .map((grupo) => `<span class="palabra-plana">${grupo.map(casilla).join('')}</span>`)
    .join('');

  return `<div class="frase-plana" aria-label="${esc(mascara.map((caracter) => caracter ?? '_').join(''))}">${texto}</div>`;
}

export function textoUltimo(estado) {
  const ultimo = estado.ultimo;

  if (!ultimo) {
    return '';
  }

  const quien = nombre(estado, ultimo.id);

  if (ultimo.tipo === 'letra' && ultimo.acierto) {
    return `${quien} acertó la ${ultimo.letra}: +${ultimo.puntos}`;
  }

  if (ultimo.tipo === 'letra') {
    return `${quien} falló con la ${ultimo.letra}`;
  }

  if (ultimo.tipo === 'resolver' && !ultimo.acierto) {
    return `${quien} intentó resolver y falló`;
  }

  if (ultimo.tipo === 'tiempo') {
    return `A ${quien} se le acabó el tiempo`;
  }

  return '';
}

export function textoResultado(estado) {
  const resultado = estado.resultado;

  if (!resultado) {
    return '';
  }

  if (resultado.tipo === 'ahorcado') {
    return 'Se completó el muñeco. Nadie gana la ronda';
  }

  const extra = estado.ultimo?.tipo === 'resolver' ? ` y ganó ${estado.ultimo.puntos} puntos` : '';

  return `${nombre(estado, resultado.por)} resolvió la frase${extra}`;
}

export function textoErrores(estado) {
  return `${estado.errores} de ${MAX_ERRORES} errores`;
}

export function textoRonda(estado) {
  return `Ronda ${estado.ronda} de ${estado.rondas}`;
}

// La frase completa al cerrar la ronda
export function mascaraFinal(estado) {
  return estado.resultado ? [...estado.resultado.frase] : estado.mascara;
}
