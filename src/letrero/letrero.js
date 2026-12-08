// Letrero de aeropuerto: cada casilla es una paleta partida que gira hasta su letra

import { ABECEDARIO, esLetra } from '../palabras/letras.js';

const COLUMNAS = 14;

const CASCADA = 40;

const GIROS_MIN = 4;

const GIROS_EXTRA = 4;

const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');

function esperar(ms) {
  return new Promise((listo) => setTimeout(listo, ms));
}

function pasoMs() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--paleta-paso')) || 70;
}

// Reparte las palabras en renglones sin partirlas
function renglones(mascara) {
  const palabras = [];
  let actual = [];

  mascara.forEach((caracter, indice) => {
    if (caracter === ' ') {
      palabras.push(actual);
      actual = [];
      return;
    }

    actual.push(indice);
  });

  palabras.push(actual);

  const lineas = [[]];

  for (const palabra of palabras) {
    const linea = lineas.at(-1);
    const largo = linea.length + (linea.length > 0 ? 1 : 0) + palabra.length;

    if (linea.length > 0 && largo > COLUMNAS) {
      lineas.push([...palabra]);
    } else {
      lineas[lineas.length - 1] = linea.length > 0 ? [...linea, null, ...palabra] : [...palabra];
    }
  }

  return lineas;
}

function mitad(clase) {
  return `<span class="${clase}"><span></span></span>`;
}

function celda(indice) {
  if (indice === null) {
    return '<span class="hueco"></span>';
  }

  return `
    <span class="paleta" data-indice="${indice}">
      ${mitad('mitad arriba')}
      ${mitad('mitad abajo')}
      ${mitad('hoja hoja-arriba')}
      ${mitad('hoja hoja-abajo')}
    </span>
  `;
}

function partes(paleta) {
  return [...paleta.querySelectorAll(':scope > span > span')];
}

function fijar(paleta, valor) {
  for (const parte of partes(paleta)) {
    parte.textContent = valor;
  }

  paleta.dataset.valor = valor;
  paleta.classList.toggle('oculta', valor === '');
}

// Un giro: la mitad de arriba cae con la letra vieja y la de abajo baja con la nueva
async function paso(paleta, anterior, siguiente, duracion) {
  const [arriba, abajo, hojaArriba, hojaAbajo] = partes(paleta);
  const [, , cajaArriba, cajaAbajo] = paleta.children;

  arriba.textContent = siguiente;
  abajo.textContent = anterior;
  hojaArriba.textContent = anterior;
  hojaAbajo.textContent = siguiente;

  const cae = cajaArriba.animate([{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(-90deg)' }], {
    duration: duracion / 2,
    easing: 'ease-in',
    fill: 'forwards',
  });

  const baja = cajaAbajo.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0deg)' }], {
    duration: duracion / 2,
    delay: duracion / 2,
    easing: 'ease-out',
    fill: 'forwards',
  });

  await baja.finished;

  abajo.textContent = siguiente;
  cae.cancel();
  baja.cancel();
}

async function girar(paleta, desde, destino, retraso, alGirar) {
  const turno = Symbol('giro');

  paleta.giro = turno;

  if (movimientoReducido.matches) {
    fijar(paleta, destino);
    return;
  }

  await esperar(retraso);

  const vueltas = GIROS_MIN + Math.floor(Math.random() * GIROS_EXTRA);
  const letras = Array.from({ length: vueltas }, () => ABECEDARIO[Math.floor(Math.random() * ABECEDARIO.length)]);
  const duracion = pasoMs();
  let anterior = desde;

  paleta.classList.remove('oculta');

  for (const siguiente of [...letras, destino]) {
    // Otro giro empezó sobre esta casilla
    if (paleta.giro !== turno) {
      return;
    }

    alGirar?.();

    try {
      await paso(paleta, anterior, siguiente, duracion);
    } catch {
      return;
    }

    anterior = siguiente;
  }

  fijar(paleta, destino);
}

export function montarLetrero(contenedor, mascara, { clave, alGirar } = {}) {
  if (!contenedor) {
    return;
  }

  if (contenedor.dataset.clave !== clave) {
    const lineas = renglones(mascara);
    const ancho = Math.max(...lineas.map((linea) => linea.length));

    contenedor.dataset.clave = clave;
    contenedor.style.setProperty('--columnas', String(Math.max(ancho, 6)));
    contenedor.style.setProperty('--renglones', String(lineas.length));
    contenedor.innerHTML = lineas.map((linea) => `<div class="renglon">${linea.map(celda).join('')}</div>`).join('');

    for (const paleta of contenedor.querySelectorAll('.paleta')) {
      const valor = mascara[paleta.dataset.indice] ?? '';

      fijar(paleta, valor);
      paleta.classList.toggle('signo', valor !== '' && !esLetra(valor));
    }

    contenedor.setAttribute('aria-label', mascara.map((caracter) => caracter ?? '_').join(''));
    return;
  }

  // Solo giran las casillas que cambian, en cascada de izquierda a derecha
  let orden = 0;

  for (const paleta of contenedor.querySelectorAll('.paleta')) {
    const valor = mascara[paleta.dataset.indice] ?? '';

    if (paleta.dataset.valor === valor) {
      continue;
    }

    const desde = paleta.dataset.valor;

    // Se marca antes de girar para que un repintado no lo repita
    paleta.dataset.valor = valor;
    girar(paleta, desde, valor, orden * CASCADA, alGirar);
    orden++;
  }

  contenedor.setAttribute('aria-label', mascara.map((caracter) => caracter ?? '_').join(''));
}
