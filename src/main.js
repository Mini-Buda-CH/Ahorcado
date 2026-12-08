// Punto de entrada: une la red, las reglas y las vistas

import QRCode from 'qrcode';

import { aplicar, crearPartida, estadoPublico, COLORES } from './partida/partida.js';
import { elegirFrase } from './palabras/banco.js';
import { validarFrase } from './palabras/letras.js';
import { abrirSala, unirse, nuevoCodigo, codigoValido } from './red/red.js';
import { montarInicio } from './inicio/inicio.js';
import { montarMonitor } from './monitor/monitor.js';
import { montarProyector } from './proyector/proyector.js';
import { montarJugador } from './jugador/jugador.js';
import { activarSonido, clac } from './letrero/sonido.js';

const DOCE_HORAS = 12 * 3600 * 1000;

const ACCIONES_JUGADOR = ['letra', 'resolver', 'color'];

const TEMA_PROPIO = 'Frase del anfitrión';

// Textos que ve el usuario
const TEXTOS = {
  claveMala: 'Esa clave no es válida',
  sinSala: 'No encuentro esa sala. Revisa la clave',
  conectando: 'Conectando con la sala',
  salirMonitor: 'Si sales se cierra la sala para todos. ¿Salir?',
  pantallaCompleta: 'Toca para pantalla completa y sonido',
};

const raiz = document.getElementById('app');

const avisos = document.getElementById('avisos');

// Almacenamiento: si el navegador lo bloquea, el juego sigue sin guardar
function leer(clave, almacen = localStorage) {
  try {
    return JSON.parse(almacen.getItem(clave));
  } catch {
    return null;
  }
}

function guardar(clave, valor, almacen = localStorage) {
  try {
    almacen.setItem(clave, JSON.stringify(valor));
  } catch {
    // Sin almacenamiento disponible
  }
}

function borrar(clave, almacen = localStorage) {
  try {
    almacen.removeItem(clave);
  } catch {
    // Sin almacenamiento disponible
  }
}

const yo = leer('ahorcado.yo') ?? {
  id: crypto.randomUUID(),
  nombre: '',
  color: COLORES[Math.floor(Math.random() * COLORES.length)],
};

const app = {
  pantalla: 'portada',
  rol: 'jugador',
  codigo: '',
  estado: null,
  red: null,
  conexiones: new Map(),
  qr: '',
  desfase: 0,
  reloj: null,
  tiempoClave: null,
  inicioTiempo: 0,
  verRespuesta: false,
  resolviendo: false,
};

function ahora() {
  return Date.now() + app.desfase;
}

function avisar(texto) {
  avisos.textContent = texto;
  clearTimeout(avisar.espera);

  avisar.espera = setTimeout(() => {
    avisos.textContent = '';
  }, 3200);
}

function urlUnirse(codigo) {
  return `${location.origin}${location.pathname}?sala=${codigo}`;
}

function token(nombre) {
  return getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
}

// Monitor: es el anfitrión y el único que aplica las reglas

function programarTiempo() {
  clearTimeout(app.reloj);

  if (!app.estado.turnoHasta) {
    return;
  }

  const espera = Math.max(0, app.estado.turnoHasta - Date.now());

  app.reloj = setTimeout(() => despachar({ tipo: 'tiempo' }), espera + 50);
}

function despachar(accion) {
  const { estado, error } = aplicar(app.estado, accion, Date.now());

  if (error) {
    return error;
  }

  app.estado = estado;

  // El proyector lee esta copia
  guardar('ahorcado.monitor', {
    codigo: app.codigo,
    estado,
    guardadoEn: Date.now(),
  });

  app.red?.difundir({ t: 'estado', estado: estadoPublico(estado), ahora: Date.now() });
  programarTiempo();
  pintarTodo();

  return null;
}

function alMensajeMonitor(clave, mensaje) {
  if (!mensaje || typeof mensaje !== 'object') {
    return;
  }

  if (mensaje.t === 'hola') {
    const id = String(mensaje.id ?? '').slice(0, 64);

    if (!id) {
      return;
    }

    app.conexiones.set(clave, { id });

    const error = despachar({ tipo: 'unir', id, nombre: mensaje.nombre, color: mensaje.color });

    if (error) {
      app.red.enviar(clave, { t: 'error', texto: error, fatal: true });
      return;
    }

    app.red.enviar(clave, { t: 'estado', estado: estadoPublico(app.estado), ahora: Date.now() });
    return;
  }

  const conexion = app.conexiones.get(clave);
  const accion = mensaje.accion;

  if (mensaje.t !== 'accion' || !conexion || !accion || !ACCIONES_JUGADOR.includes(accion.tipo)) {
    return;
  }

  // El id siempre sale de la conexión, nunca del mensaje
  const error = despachar({
    tipo: accion.tipo,
    letra: String(accion.letra ?? ''),
    intento: String(accion.intento ?? '').slice(0, 80),
    color: accion.color,
    id: conexion.id,
  });

  if (error) {
    app.red.enviar(clave, { t: 'error', texto: error });
  }
}

function alCerrarMonitor(clave) {
  const conexion = app.conexiones.get(clave);

  app.conexiones.delete(clave);

  const sigue = [...app.conexiones.values()].some((otra) => otra.id === conexion?.id);

  if (conexion && !sigue) {
    despachar({ tipo: 'salir', id: conexion.id });
  }
}

function generarQr(codigo) {
  const colores = {
    dark: token('--color-fondo'),
    light: token('--color-texto'),
  };

  QRCode.toString(urlUnirse(codigo), { type: 'svg', margin: 1, color: colores }).then((svg) => {
    app.qr = svg;
    pintarTodo();
  });
}

function crearSala(codigo, estadoGuardado) {
  app.rol = 'monitor';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = estadoGuardado ?? crearPartida(codigo);

  // Tras recargar nadie está conectado hasta que vuelva a saludar
  for (const jugador of app.estado.jugadores) {
    jugador.conectado = false;
  }

  app.estado.turno = null;
  app.estado.turnoHasta = null;

  history.replaceState(null, '', `?monitor=${codigo}`);

  guardar('ahorcado.monitor', {
    codigo,
    estado: app.estado,
    guardadoEn: Date.now(),
  });

  generarQr(codigo);

  app.red = abrirSala(codigo, {
    alAbrir: () => pintarTodo(),
    alError: avisar,
    alMensaje: alMensajeMonitor,
    alCerrar: alCerrarMonitor,
  });

  pintarTodo();
}

// Usa la frase propia si hay una; si no, saca otra del banco
function iniciarRonda() {
  const campo = raiz.querySelector('#frase-propia');
  const campoPista = raiz.querySelector('#pista-propia');
  const propia = campo?.value.trim() ?? '';
  const pista = campoPista?.value.trim() ?? '';

  if (propia) {
    const error = validarFrase(propia);

    if (error) {
      avisar(error);
      return;
    }
  }

  const elegida = propia ? { frase: propia, tema: TEMA_PROPIO } : elegirFrase(app.estado.categoria, app.estado.salidas);
  const error = despachar({ tipo: 'iniciar', ...elegida, pista });

  if (error) {
    avisar(error);
    return;
  }

  for (const vaciar of [campo, campoPista]) {
    if (vaciar) {
      vaciar.value = '';
    }
  }
}

// Proyector: otra ventana del mismo navegador que solo lee lo que guarda el monitor
function abrirProyector(codigo) {
  app.rol = 'proyector';
  app.codigo = codigo;
  app.pantalla = 'sala';

  const leerEstado = () => {
    const guardado = leer('ahorcado.monitor')?.estado;

    app.estado = guardado ? estadoPublico(guardado) : null;
  };

  leerEstado();
  generarQr(codigo);

  window.addEventListener('storage', (evento) => {
    if (evento.key !== 'ahorcado.monitor') {
      return;
    }

    leerEstado();
    pintarTodo();
  });

  const velo = document.createElement('button');

  velo.className = 'velo';
  velo.textContent = TEXTOS.pantallaCompleta;

  velo.addEventListener('click', () => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    activarSonido();
    velo.remove();
  });

  document.body.append(velo);
  pintarTodo();
}

// Clientes: los jugadores

function entrar(codigo) {
  app.rol = 'jugador';
  app.codigo = codigo;
  app.pantalla = 'sala';
  app.estado = null;

  guardar('ahorcado.sala', { codigo }, sessionStorage);
  history.replaceState(null, '', `?sala=${codigo}`);

  app.red = unirse(codigo, {
    alAbrir: () => {
      app.red.enviar({ t: 'hola', ...yo });
    },

    alEstado: (estadoRed) => {
      if (estadoRed === 'sin-sala') {
        avisar(TEXTOS.sinSala);
      }
    },

    alMensaje: (mensaje) => {
      if (mensaje?.t === 'estado') {
        const antes = app.estado?.turno;

        app.desfase = mensaje.ahora - Date.now();
        app.estado = mensaje.estado;

        // Aviso al celular cuando le toca
        if (app.estado.turno === yo.id && antes !== yo.id) {
          navigator.vibrate?.(200);
        }

        if (app.estado.turno !== yo.id || app.estado.fase !== 'ronda') {
          app.resolviendo = false;
        }

        pintarTodo();
        return;
      }

      if (mensaje?.t === 'error' && mensaje.fatal) {
        salir();
        avisar(mensaje.texto);
        return;
      }

      if (mensaje?.t === 'error') {
        avisar(mensaje.texto);
      }
    },
  });

  pintarTodo();
}

function actuar(accion) {
  app.red?.enviar({ t: 'accion', accion });
}

function salir() {
  app.red?.cerrar();
  clearTimeout(app.reloj);

  if (app.rol === 'monitor') {
    borrar('ahorcado.monitor');
  }

  borrar('ahorcado.sala', sessionStorage);
  history.replaceState(null, '', location.pathname);

  app.red = null;
  app.estado = null;
  app.conexiones.clear();
  app.qr = '';
  app.pantalla = 'portada';
  app.rol = 'jugador';
  app.resolviendo = false;
  pintarTodo();
}

function pintarTodo() {
  if (app.pantalla !== 'sala') {
    montarInicio(raiz, {
      pantalla: app.pantalla,
      codigo: app.codigo,
      yo,
    });
    return;
  }

  if (!app.estado) {
    raiz.dataset.vista = 'espera';
    raiz.innerHTML = `<main class="inicio"><p class="cuerpo">${TEXTOS.conectando}.</p></main>`;
    return;
  }

  // La barra de tiempo arranca una vez por turno
  if (app.estado.turnoHasta !== app.tiempoClave) {
    app.tiempoClave = app.estado.turnoHasta;
    app.inicioTiempo = app.rol === 'jugador' ? ahora() : Date.now();
  }

  const ctx = {
    estado: app.estado,
    yo,
    qr: app.qr,
    urlUnirse: urlUnirse(app.codigo),
    inicioTiempo: app.inicioTiempo,
    verRespuesta: app.verRespuesta,
    resolviendo: app.resolviendo,
  };

  if (app.rol === 'monitor') {
    montarMonitor(raiz, { ...ctx, publico: estadoPublico(app.estado) });
  } else if (app.rol === 'proyector') {
    montarProyector(raiz, { ...ctx, alGirar: app.estado.sonido ? clac : null });
  } else {
    montarJugador(raiz, ctx);
  }
}

// Eventos

function alClic(evento) {
  const boton = evento.target.closest('[data-accion]');

  if (!boton || boton.disabled) {
    return;
  }

  const { accion, valor } = boton.dataset;

  if (accion === 'crear') {
    crearSala(nuevoCodigo());
  } else if (accion === 'volver') {
    app.pantalla = 'portada';
    history.replaceState(null, '', location.pathname);
    pintarTodo();
  } else if (accion === 'color') {
    yo.color = valor;
    guardar('ahorcado.yo', yo);

    if (app.pantalla === 'sala') {
      actuar({ tipo: 'color', color: valor });
    }

    pintarTodo();
  } else if (accion === 'salir') {
    if (app.rol !== 'monitor' || confirm(TEXTOS.salirMonitor)) {
      salir();
    }
  } else if (accion === 'abrirProyector') {
    window.open(`?proyector=${app.codigo}`, 'proyector');
  } else if (accion === 'rondas' || accion === 'segundos') {
    despachar({ tipo: 'configurar', [accion]: Number(valor) });
  } else if (accion === 'categoria') {
    despachar({ tipo: 'configurar', categoria: valor });
  } else if (accion === 'sonido') {
    despachar({ tipo: 'configurar', sonido: !app.estado.sonido });
  } else if (accion === 'iniciar') {
    iniciarRonda();
  } else if (accion === 'saltar' || accion === 'nuevaPartida') {
    despachar({ tipo: accion });
  } else if (accion === 'letra') {
    actuar({ tipo: 'letra', letra: valor });
  } else if (accion === 'abrirResolver' || accion === 'cerrarResolver') {
    app.resolviendo = accion === 'abrirResolver';
    pintarTodo();
    raiz.querySelector('#intento')?.focus();
  }
}

function alEnviar(evento) {
  const formulario = evento.target.closest('[data-formulario]');

  if (!formulario) {
    return;
  }

  evento.preventDefault();

  const tipo = formulario.dataset.formulario;

  if (tipo === 'unirse') {
    const codigo = formulario.codigo.value.trim().toUpperCase();

    if (!codigoValido(codigo)) {
      avisar(TEXTOS.claveMala);
      return;
    }

    app.codigo = codigo;
    app.pantalla = 'perfil';
    history.replaceState(null, '', `?sala=${codigo}`);
    pintarTodo();
    return;
  }

  if (tipo === 'pista') {
    despachar({ tipo: 'pista', pista: formulario.pista.value });
    return;
  }

  if (tipo === 'resolver') {
    actuar({ tipo: 'resolver', intento: formulario.intento.value });
    app.resolviendo = false;
    pintarTodo();
    return;
  }

  yo.nombre = formulario.nombre.value.trim();
  guardar('ahorcado.yo', yo);
  entrar(app.codigo);
}

// Ver respuesta: solo mientras se mantiene presionado
function verRespuesta(visible) {
  if (app.verRespuesta === visible) {
    return;
  }

  app.verRespuesta = visible;
  pintarTodo();
}

function alPresionar(evento) {
  if (evento.target.closest('[data-ver]')) {
    evento.preventDefault();
    verRespuesta(true);
  }
}

function alSoltar() {
  verRespuesta(false);
}

// Teclado físico: el jugador en turno escribe letras
function alTeclear(evento) {
  const libre = evento.target === document.body || evento.target.matches('button');
  const enTurno = app.rol === 'jugador' && app.estado?.fase === 'ronda' && app.estado.turno === yo.id && !app.resolviendo;
  const letra = evento.key.length === 1 ? evento.key.toUpperCase() : '';

  if (evento.target.closest?.('[data-ver]') && (evento.key === 'Enter' || evento.key === ' ')) {
    evento.preventDefault();
    verRespuesta(true);
    return;
  }

  if (libre && enTurno && /^[A-ZÑ]$/.test(letra) && !evento.ctrlKey && !evento.metaKey && !app.estado.usadas.includes(letra)) {
    actuar({ tipo: 'letra', letra });
  }
}

raiz.addEventListener('click', alClic);
raiz.addEventListener('submit', alEnviar);
raiz.addEventListener('pointerdown', alPresionar);
document.addEventListener('pointerup', alSoltar);
document.addEventListener('pointercancel', alSoltar);
document.addEventListener('keydown', alTeclear);
document.addEventListener('keyup', alSoltar);
window.addEventListener('blur', alSoltar);

// Arranque: reanuda el monitor o la sala si se recargó la página

function arrancar() {
  const parametros = new URLSearchParams(location.search);
  const monitor = parametros.get('monitor');
  const proyector = parametros.get('proyector');
  const sala = (parametros.get('sala') ?? '').toUpperCase();
  const guardado = leer('ahorcado.monitor');
  const sesion = leer('ahorcado.sala', sessionStorage);

  if (codigoValido(proyector ?? '')) {
    abrirProyector(proyector);
    return;
  }

  if (monitor && guardado?.codigo === monitor && Date.now() - guardado.guardadoEn < DOCE_HORAS) {
    crearSala(monitor, guardado.estado);
    return;
  }

  if (codigoValido(sala) && sesion?.codigo === sala) {
    entrar(sala);
    return;
  }

  if (codigoValido(sala)) {
    app.codigo = sala;
    app.pantalla = 'perfil';
  }

  pintarTodo();
}

arrancar();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
