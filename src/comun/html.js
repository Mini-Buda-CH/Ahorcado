// Ayudas para armar HTML de las vistas

import { COLORES } from '../partida/partida.js';

export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function colorJugador(color) {
  const nombre = COLORES.includes(color) ? color : 'blanco';

  return `style="--color-ficha: var(--jugador-${nombre})"`;
}

export function logo(clase = '') {
  return `<img class="logo ${clase}" src="assets/logo/logo-blanco.png" alt="Mini Buda" />`;
}

// Iconos en trazo, sin emojis
const TRAZOS = {
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  saltar: '<path d="M5 5l10 7-10 7zM19 5v14"/>',
  sonido: '<path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mudo: '<path d="M11 5L6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6"/>',
  ojo: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  proyector: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
};

export function icono(nombre) {
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
}

// Barra que se consume durante el turno
export function barraTiempo(estado, inicio) {
  if (!estado.turnoHasta) {
    return '';
  }

  const total = estado.segundos * 1000;
  const pasado = Math.max(0, Math.min(total, total - (estado.turnoHasta - inicio)));

  return `<div class="tiempo" aria-hidden="true"><span style="animation-duration: ${total}ms; animation-delay: -${pasado}ms"></span></div>`;
}

export function region(raiz, clave) {
  return raiz.querySelector(`[data-region="${clave}"]`);
}

export function esqueleto(raiz, nombre, html) {
  if (raiz.dataset.vista === nombre) {
    return;
  }

  raiz.dataset.vista = nombre;
  raiz.innerHTML = html;
}

// Solo repinta si el HTML cambió, para no cortar animaciones
const ultimo = new WeakMap();

export function pintar(elemento, html) {
  if (!elemento || ultimo.get(elemento) === html) {
    return;
  }

  ultimo.set(elemento, html);
  elemento.innerHTML = html;
}
