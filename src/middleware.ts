import { defineMiddleware } from 'astro:middleware';

/**
 * Una sola forma de cada URL: sin barra final.
 *
 * /filtros/ y /filtros respondían las dos con 200 y cada una se declaraba
 * canónica de sí misma, así que Google veía dos páginas iguales. Ahora la
 * versión con barra redirige (301) a la versión sin barra.
 *
 * Vive aquí y no en nginx porque nginx solo se encarga del protocolo y del
 * dominio (http→https, sin www→www) y eso ocurre antes de llegar a la app:
 * las dos reglas no se pisan. Se dejan fuera /admin y /api: /admin/ lo sirve
 * express.static con su propia redirección (/admin → /admin/) y una regla
 * general haría un ciclo; en /api un 301 convertiría un POST en GET.
 *
 * El Location es relativo a propósito: detrás del proxy Astro cree que su
 * origen es localhost, y una URL absoluta mandaría al visitante ahí.
 */
export const onRequest = defineMiddleware((context, next) => {
  const { request, url } = context;
  const ruta = url.pathname;

  if (
    (request.method === 'GET' || request.method === 'HEAD') &&
    ruta.length > 1 &&
    ruta.endsWith('/') &&
    !/^\/(admin|api)(\/|$)/.test(ruta)
  ) {
    const sinBarra = ruta.replace(/\/+$/, '');
    // "//otro-sitio.com/" se leería como otro dominio: esas no se tocan.
    if (sinBarra && !sinBarra.startsWith('//')) {
      return new Response(null, {
        status: 301,
        headers: { Location: `${sinBarra}${url.search}` },
      });
    }
  }

  return next();
});
