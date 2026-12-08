// Letras del teclado y cómo se comparan con la frase

export const ABECEDARIO = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'];

export const MAX_FRASE = 40;

export const MAX_PALABRA = 14;

export const MAX_PISTA = 60;

// Textos de error de la frase
export const ERRORES_FRASE = {
  vacia: 'La frase necesita al menos una letra',
  larga: `La frase admite hasta ${MAX_FRASE} caracteres`,
  palabra: `Cada palabra admite hasta ${MAX_PALABRA} caracteres`,
  caracter: 'La frase solo admite letras, números, espacios y signos comunes',
};

const PERMITIDOS = /^[\p{L}0-9 '’.,:¿?¡!&-]+$/u;

// Á cuenta como A y Ü como U; la Ñ es letra propia
export function normalizar(caracter) {
  const mayuscula = String(caracter ?? '').toUpperCase();

  if (mayuscula === 'Ñ') {
    return 'Ñ';
  }

  return mayuscula.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function esLetra(caracter) {
  return ABECEDARIO.includes(normalizar(caracter));
}

export function limpiarFrase(frase) {
  return String(frase ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
}

export function validarFrase(frase) {
  const limpia = limpiarFrase(frase);

  if (![...limpia].some(esLetra)) {
    return ERRORES_FRASE.vacia;
  }

  if (limpia.length > MAX_FRASE) {
    return ERRORES_FRASE.larga;
  }

  if (limpia.split(' ').some((palabra) => palabra.length > MAX_PALABRA)) {
    return ERRORES_FRASE.palabra;
  }

  if (!PERMITIDOS.test(limpia)) {
    return ERRORES_FRASE.caracter;
  }

  return null;
}

// Lo que se puede mostrar: la letra si ya salió, null si sigue oculta
export function mascara(frase, usadas) {
  return [...frase].map((caracter) => {
    if (!esLetra(caracter)) {
      return caracter;
    }

    return usadas.includes(normalizar(caracter)) ? caracter : null;
  });
}

export function ocultas(frase, usadas) {
  return mascara(frase, usadas).filter((caracter) => caracter === null).length;
}

export function apariciones(frase, letra) {
  return [...frase].filter((caracter) => esLetra(caracter) && normalizar(caracter) === letra).length;
}

// Compara solo letras y números: ignora acentos, signos y espacios de más
export function mismaFrase(a, b) {
  const base = (texto) => [...limpiarFrase(texto)]
    .map(normalizar)
    .filter((caracter) => /[A-ZÑ0-9]/.test(caracter))
    .join('');

  return base(a) !== '' && base(a) === base(b);
}
