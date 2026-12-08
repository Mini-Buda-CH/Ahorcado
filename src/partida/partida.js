// Reglas de la partida. Funciones puras: el anfitrión es el único que las aplica

import { ABECEDARIO, MAX_PISTA, limpiarFrase, validarFrase, mascara, ocultas, apariciones, mismaFrase } from '../palabras/letras.js';
import { TODAS, CATEGORIAS } from '../palabras/banco.js';

export const MIN_JUGADORES = 2;

export const MAX_JUGADORES = 12;

export const MAX_ERRORES = 6;

export const RONDAS = [3, 5, 8];

// 0 es sin límite
export const SEGUNDOS = [0, 15, 30, 45];

export const COLORES = ['verde', 'cielo', 'naranja', 'rojo', 'rosa', 'lila', 'amarillo', 'blanco'];

export const PUNTOS = {
  letra: 10,
  resolver: 50,
};

// Textos de error que ve el jugador
export const ERRORES = {
  llena: 'La sala está llena',
  pocos: `Se necesitan al menos ${MIN_JUGADORES} jugadores`,
  noTurno: 'No es tu turno',
  usada: 'Esa letra ya salió',
  letra: 'Esa letra no es válida',
  rondas: 'Número de rondas no válido',
  segundos: 'Tiempo no válido',
  categoria: 'Categoría no válida',
  color: 'Ese color ya lo tiene otro jugador',
  fase: 'Eso no se puede hacer ahora',
  desconocido: 'Acción desconocida',
};

export function crearPartida(codigo) {
  return {
    codigo,
    fase: 'lobby',
    jugadores: [],
    rondas: 5,
    ronda: 0,
    segundos: 30,
    categoria: TODAS,
    frase: '',
    tema: '',
    pista: '',
    usadas: [],
    errores: 0,
    turno: null,
    turnoHasta: null,
    arranca: 0,
    ultimo: null,
    resultado: null,
    salidas: [],
    sonido: true,
  };
}

export function buscarJugador(estado, id) {
  return estado.jugadores.find((jugador) => jugador.id === id);
}

export function ranking(estado) {
  return [...estado.jugadores].sort((a, b) => b.puntos - a.puntos);
}

function limpiarTexto(valor, maximo) {
  return String(valor ?? '').trim().slice(0, maximo);
}

// Colores que usan los demás mientras quede alguno libre
export function coloresOcupados(estado, id) {
  const ocupados = estado.jugadores
    .filter((jugador) => jugador.id !== id)
    .map((jugador) => jugador.color);

  if (COLORES.every((color) => ocupados.includes(color))) {
    return [];
  }

  return ocupados;
}

function colorLibre(estado, id, pedido) {
  const ocupados = coloresOcupados(estado, id);

  if (COLORES.includes(pedido) && !ocupados.includes(pedido)) {
    return pedido;
  }

  return COLORES.find((color) => !ocupados.includes(color)) ?? COLORES[0];
}

function enJuego(jugador) {
  return jugador.participa && jugador.conectado;
}

function reiniciarTiempo(estado, ahora) {
  estado.turnoHasta = estado.turno && estado.segundos > 0 ? ahora + estado.segundos * 1000 : null;
}

// Pasa al siguiente jugador conectado que juega esta ronda
function siguienteTurno(estado, ahora, desde = estado.turno) {
  const lista = estado.jugadores;
  const inicio = Math.max(0, lista.findIndex((jugador) => jugador.id === desde));

  estado.turno = null;

  for (let paso = 1; paso <= lista.length; paso++) {
    const candidato = lista[(inicio + paso) % lista.length];

    if (enJuego(candidato)) {
      estado.turno = candidato.id;
      break;
    }
  }

  reiniciarTiempo(estado, ahora);
}

function terminarRonda(estado, tipo, por) {
  estado.resultado = {
    tipo,
    por,
    frase: estado.frase,
  };

  estado.fase = estado.ronda >= estado.rondas ? 'fin' : 'entre';
  estado.turno = null;
  estado.turnoHasta = null;
  estado.arranca++;
}

function fallar(estado, ahora) {
  estado.errores++;

  if (estado.errores >= MAX_ERRORES) {
    terminarRonda(estado, 'ahorcado', null);
    return;
  }

  siguienteTurno(estado, ahora);
}

const acciones = {
  unir(estado, accion, ahora) {
    const id = limpiarTexto(accion.id, 64);
    const existente = buscarJugador(estado, id);

    if (!id) {
      return ERRORES.desconocido;
    }

    // Vuelve tras recargar: conserva puntos y lugar en la ronda
    if (existente) {
      existente.conectado = true;
      existente.nombre = limpiarTexto(accion.nombre, 20) || existente.nombre;

      if (estado.fase === 'ronda' && !estado.turno && existente.participa) {
        estado.turno = id;
        reiniciarTiempo(estado, ahora);
      }

      return null;
    }

    if (estado.jugadores.length >= MAX_JUGADORES) {
      return ERRORES.llena;
    }

    estado.jugadores.push({
      id,
      nombre: limpiarTexto(accion.nombre, 20) || `Jugador ${estado.jugadores.length + 1}`,
      color: colorLibre(estado, id, accion.color),
      conectado: true,
      puntos: 0,
      participa: estado.fase !== 'ronda',
    });

    return null;
  },

  salir(estado, accion, ahora) {
    const jugador = buscarJugador(estado, accion.id);

    if (!jugador) {
      return null;
    }

    if (estado.fase === 'lobby') {
      estado.jugadores = estado.jugadores.filter((otro) => otro.id !== accion.id);
      return null;
    }

    jugador.conectado = false;

    if (estado.turno === accion.id) {
      siguienteTurno(estado, ahora);
    }

    return null;
  },

  color(estado, accion) {
    const jugador = buscarJugador(estado, accion.id);

    if (!jugador || !COLORES.includes(accion.color)) {
      return ERRORES.desconocido;
    }

    if (coloresOcupados(estado, accion.id).includes(accion.color)) {
      return ERRORES.color;
    }

    jugador.color = accion.color;

    return null;
  },

  configurar(estado, accion) {
    if (accion.rondas !== undefined) {
      if (estado.fase !== 'lobby') {
        return ERRORES.fase;
      }

      if (!RONDAS.includes(accion.rondas)) {
        return ERRORES.rondas;
      }

      estado.rondas = accion.rondas;
    }

    if (accion.segundos !== undefined) {
      if (!SEGUNDOS.includes(accion.segundos)) {
        return ERRORES.segundos;
      }

      estado.segundos = accion.segundos;
    }

    if (accion.categoria !== undefined) {
      const valida = accion.categoria === TODAS || CATEGORIAS.some((categoria) => categoria.id === accion.categoria);

      if (!valida) {
        return ERRORES.categoria;
      }

      estado.categoria = accion.categoria;
    }

    if (accion.sonido !== undefined) {
      estado.sonido = Boolean(accion.sonido);
    }

    return null;
  },

  // El monitor elige la frase antes de despachar, así estas reglas no dependen del azar
  iniciar(estado, accion, ahora) {
    if (estado.fase !== 'lobby' && estado.fase !== 'entre') {
      return ERRORES.fase;
    }

    const conectados = estado.jugadores.filter((jugador) => jugador.conectado);

    if (conectados.length < MIN_JUGADORES) {
      return ERRORES.pocos;
    }

    const error = validarFrase(accion.frase);

    if (error) {
      return error;
    }

    for (const jugador of estado.jugadores) {
      jugador.participa = jugador.conectado;
    }

    estado.fase = 'ronda';
    estado.ronda++;
    estado.frase = limpiarFrase(accion.frase);
    estado.tema = limpiarTexto(accion.tema, 40);
    estado.pista = limpiarTexto(accion.pista, MAX_PISTA);
    estado.usadas = [];
    estado.errores = 0;
    estado.ultimo = null;
    estado.resultado = null;
    estado.salidas.push(String(accion.frase));

    const antes = estado.jugadores[(estado.arranca - 1 + estado.jugadores.length) % estado.jugadores.length];

    siguienteTurno(estado, ahora, antes.id);

    return null;
  },

  letra(estado, accion, ahora) {
    if (estado.fase !== 'ronda') {
      return ERRORES.fase;
    }

    if (estado.turno !== accion.id) {
      return ERRORES.noTurno;
    }

    if (!ABECEDARIO.includes(accion.letra)) {
      return ERRORES.letra;
    }

    if (estado.usadas.includes(accion.letra)) {
      return ERRORES.usada;
    }

    const veces = apariciones(estado.frase, accion.letra);
    const jugador = buscarJugador(estado, accion.id);

    estado.usadas.push(accion.letra);
    jugador.puntos += veces * PUNTOS.letra;

    estado.ultimo = {
      tipo: 'letra',
      id: accion.id,
      letra: accion.letra,
      acierto: veces > 0,
      puntos: veces * PUNTOS.letra,
    };

    if (veces === 0) {
      fallar(estado, ahora);
      return null;
    }

    if (ocultas(estado.frase, estado.usadas) === 0) {
      terminarRonda(estado, 'resuelta', accion.id);
      return null;
    }

    reiniciarTiempo(estado, ahora);

    return null;
  },

  resolver(estado, accion, ahora) {
    if (estado.fase !== 'ronda') {
      return ERRORES.fase;
    }

    if (estado.turno !== accion.id) {
      return ERRORES.noTurno;
    }

    const jugador = buscarJugador(estado, accion.id);
    const acierto = mismaFrase(estado.frase, accion.intento);
    const puntos = acierto ? PUNTOS.resolver + ocultas(estado.frase, estado.usadas) * PUNTOS.letra : 0;

    jugador.puntos += puntos;

    estado.ultimo = {
      tipo: 'resolver',
      id: accion.id,
      acierto,
      puntos,
    };

    if (acierto) {
      terminarRonda(estado, 'resuelta', accion.id);
      return null;
    }

    fallar(estado, ahora);

    return null;
  },

  // El anfitrión puede cambiar la pista a media ronda
  pista(estado, accion) {
    if (estado.fase !== 'ronda') {
      return ERRORES.fase;
    }

    estado.pista = limpiarTexto(accion.pista, MAX_PISTA);

    return null;
  },

  // Lo despacha el reloj del monitor; si el turno ya cambió no hace nada
  tiempo(estado, _accion, ahora) {
    if (estado.fase !== 'ronda' || !estado.turnoHasta || ahora < estado.turnoHasta) {
      return null;
    }

    estado.ultimo = {
      tipo: 'tiempo',
      id: estado.turno,
    };

    siguienteTurno(estado, ahora);

    return null;
  },

  saltar(estado, _accion, ahora) {
    if (estado.fase !== 'ronda') {
      return ERRORES.fase;
    }

    siguienteTurno(estado, ahora);

    return null;
  },

  nuevaPartida(estado) {
    if (estado.fase !== 'fin') {
      return ERRORES.fase;
    }

    estado.fase = 'lobby';
    estado.ronda = 0;
    estado.resultado = null;
    estado.ultimo = null;
    estado.usadas = [];
    estado.errores = 0;
    estado.frase = '';
    estado.tema = '';
    estado.pista = '';
    estado.jugadores = estado.jugadores.filter((jugador) => jugador.conectado);

    for (const jugador of estado.jugadores) {
      jugador.puntos = 0;
      jugador.participa = true;
    }

    return null;
  },
};

export function aplicar(estado, accion, ahora = 0) {
  const regla = acciones[accion?.tipo];

  if (!regla) {
    return { estado, error: ERRORES.desconocido };
  }

  const copia = structuredClone(estado);
  const error = regla(copia, accion, ahora);

  return error ? { estado, error } : { estado: copia, error: null };
}

// Lo que reciben jugadores y proyector: nunca la frase mientras se juega
export function estadoPublico(estado) {
  const { frase, salidas, ...resto } = estado;

  return {
    ...resto,
    mascara: mascara(frase, estado.usadas),
  };
}
