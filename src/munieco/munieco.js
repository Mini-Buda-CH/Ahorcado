// Horca y muñeco en SVG; cada error dibuja una parte

import { MAX_ERRORES } from '../partida/partida.js';

const HORCA = [
  'M20 236 H150',
  'M60 236 V16',
  'M60 16 H160',
  'M160 16 V48',
  'M60 56 L100 16',
];

const PARTES = [
  'M160 48 a24 24 0 1 1 0 48 a24 24 0 1 1 0 -48',
  'M160 96 V164',
  'M160 112 L128 144',
  'M160 112 L192 144',
  'M160 164 L132 210',
  'M160 164 L188 210',
];

export function munieco(errores) {
  const horca = HORCA.map((d) => `<path class="horca" d="${d}"/>`).join('');

  const partes = PARTES
    .slice(0, errores)
    .map((d, i) => `<path class="parte ${i === errores - 1 ? 'nueva' : ''}" pathLength="1" d="${d}"/>`)
    .join('');

  return `
    <svg class="munieco" viewBox="0 0 220 250" role="img" aria-label="Ahorcado: ${errores} de ${MAX_ERRORES} errores">
      ${horca}
      ${partes}
    </svg>
  `;
}
