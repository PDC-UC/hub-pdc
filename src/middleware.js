// Pide usuario y clave para entrar a la Zona de Consejo (todo lo que empiece con /consejo).
// El resto del sitio es público. El usuario y la clave se guardan en Vercel, no en el código:
//   CONSEJO_USUARIO  y  CONSEJO_CLAVE   (Vercel → Settings → Environment Variables)
// Si falta alguna de las dos, la zona queda cerrada para todos.
import { defineMiddleware } from 'astro:middleware';

const PROTEGIDO = /^\/consejo(\/|$)/;

function leer(nombre) {
  const desdeProceso = typeof process !== 'undefined' ? process.env?.[nombre] : undefined;
  return desdeProceso ?? import.meta.env?.[nombre];
}

// Compara sin cortar en la primera diferencia, para no filtrar la clave por tiempos de respuesta.
function iguales(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  const largo = Math.max(x.length, y.length);
  for (let i = 0; i < largo; i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

function credenciales(request) {
  const cabecera = request.headers.get('authorization') || '';
  if (!cabecera.toLowerCase().startsWith('basic ')) return null;
  try {
    const bytes = Uint8Array.from(atob(cabecera.slice(6).trim()), (c) => c.charCodeAt(0));
    const texto = new TextDecoder().decode(bytes);
    const i = texto.indexOf(':');
    if (i < 0) return null;
    return { usuario: texto.slice(0, i), clave: texto.slice(i + 1) };
  } catch {
    return null;
  }
}

function pedirClave(mensaje, estado = 401) {
  return new Response(mensaje, {
    status: estado,
    headers: {
      'WWW-Authenticate': 'Basic realm="Zona de Consejo", charset="UTF-8"',
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = new URL(context.request.url);
  if (!PROTEGIDO.test(pathname)) return next();

  const usuario = leer('CONSEJO_USUARIO');
  const clave = leer('CONSEJO_CLAVE');
  if (!usuario || !clave) {
    return new Response('La Zona de Consejo está cerrada: falta configurar el usuario y la clave.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
    });
  }

  const dadas = credenciales(context.request);
  if (!dadas || !iguales(dadas.usuario, usuario) | !iguales(dadas.clave, clave)) {
    return pedirClave('Necesitas el usuario y la clave de la Zona de Consejo.');
  }

  const respuesta = await next();
  const copia = new Response(respuesta.body, respuesta);
  copia.headers.set('Cache-Control', 'private, no-store');
  copia.headers.set('X-Robots-Tag', 'noindex');
  return copia;
});
