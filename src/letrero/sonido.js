// Clac de las paletas sintetizado: un golpe corto de ruido filtrado

const DURACION = 0.03;

const SEPARACION = 0.02;

let contexto = null;

let ruido = null;

let ultimo = 0;

// El navegador solo deja sonar después de que alguien toca la página
export function activarSonido() {
  try {
    contexto ??= new AudioContext();
    contexto.resume();
  } catch {
    contexto = null;
  }
}

function crearRuido() {
  const muestras = Math.floor(contexto.sampleRate * DURACION);
  const buffer = contexto.createBuffer(1, muestras, contexto.sampleRate);
  const datos = buffer.getChannelData(0);

  for (let i = 0; i < muestras; i++) {
    datos[i] = (Math.random() * 2 - 1) * (1 - i / muestras);
  }

  return buffer;
}

export function clac() {
  if (!contexto || contexto.state !== 'running') {
    return;
  }

  const ahora = contexto.currentTime;

  // Con muchas casillas a la vez basta un golpe cada pocos milisegundos
  if (ahora - ultimo < SEPARACION) {
    return;
  }

  ultimo = ahora;
  ruido ??= crearRuido();

  const fuente = contexto.createBufferSource();
  const filtro = contexto.createBiquadFilter();
  const volumen = contexto.createGain();

  fuente.buffer = ruido;
  filtro.type = 'bandpass';
  filtro.frequency.value = 2400 + Math.random() * 800;
  filtro.Q.value = 1.2;
  volumen.gain.setValueAtTime(0.35, ahora);
  volumen.gain.exponentialRampToValueAtTime(0.001, ahora + DURACION);

  fuente.connect(filtro).connect(volumen).connect(contexto.destination);
  fuente.start(ahora);
}
