/**
 * Fichas del sitio anterior (PHP): /product/<código> → su ficha actual.
 *
 * Google y otros sitios siguen enlazando esas URLs. Al cambiar de sitio
 * caían todas en /productos y se perdieron sus visitas; con un 301 a la ficha
 * equivalente, el valor de cada URL vieja pasa a la página nueva.
 *
 * Los destinos son slugs en español de /productos/<slug>. Para inglés se
 * busca el slug_en del mismo producto (ver destinoDeCodigoViejo).
 */
import { getProductBySlug } from '@/lib/product-service';
import { urlDeProducto } from '@/lib/product-url';

/** código viejo → slug del producto actual */
const FICHAS_VIEJAS: Record<string, string> = {
  mp_gel: 'hepa-mini-pleat-sello-gel',
  mp_neo: 'hepa-mini-pleat-sello-neopreno',
  w: 'filtro-v-w',
  met_lav: 'metalico-lavable',
  bolsa: 'filtro-bolsa',
  th: 'terminal-hood-hepa-filter',
  uma: 'manejadora-de-aire-uma',
  airshowers: 'air-shower',
  gabinete_d: 'gabinete-ductado',
  gabinete_a: 'gabinete-autopropulsado',
  cab_flu_h: 'cabina-de-flujo-horizontal',
  colector_p: 'colector-de-polvos',
  carbon_imp: 'carbon-activado-impregnado',
  // No hay carbón granular en el catálogo: va al único de carbón activado.
  carbon_gran: 'carbon-activado-impregnado',
  // La ficha vieja era "Filtro HEPA de alta capacidad" (99.97 %, clase H13),
  // no el pleat de alta capacidad.
  ac: 'filtro-hepa-de-alta-capacidad',
};

/**
 * Curva sanitaria: hoy no tiene ficha propia y se manda a la categoría de
 * accesorios para cuarto limpio. Cuando exista su ficha, basta con borrar
 * esta constante y añadir `curva: '<slug>'` a FICHAS_VIEJAS.
 */
const CATEGORIA_DE_CURVA_SANITARIA = 'accesorios-cuarto-limpio';

/** códigos sin producto equivalente → slug de la categoría de la tienda */
const CATEGORIAS_VIEJAS: Record<string, string> = {
  curva: CATEGORIA_DE_CURVA_SANITARIA,
  // Filtro inercial: ya no se vende; va a la familia de filtros de aire.
  inercial: 'filtros-de-aire',
};

/**
 * Destino (ruta relativa) de un código del sitio anterior, o null si el
 * código no es uno de los conocidos.
 */
export async function destinoDeCodigoViejo(
  codigo: string,
  lang: 'es' | 'en'
): Promise<string | null> {
  const clave = codigo.toLowerCase();

  // Object.hasOwn: "constructor" o "toString" no son códigos viejos.
  if (Object.hasOwn(CATEGORIAS_VIEJAS, clave)) {
    const base = lang === 'en' ? '/en/products' : '/productos';
    return `${base}?category=${CATEGORIAS_VIEJAS[clave]}`;
  }

  if (!Object.hasOwn(FICHAS_VIEJAS, clave)) return null;
  const slug = FICHAS_VIEJAS[clave];
  if (lang === 'es') return `/productos/${slug}`;

  // En inglés la ficha tiene otro slug: se busca para llegar en un solo salto.
  // Si la consulta falla, /en/products/<slug español> también llega (redirige).
  const producto = await getProductBySlug(slug).catch(() => null);
  return producto ? urlDeProducto(producto, 'en') : `/en/products/${slug}`;
}
