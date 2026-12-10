/**
 * SEO de las páginas de categoría de la tienda (/productos?category=<slug>).
 *
 * Todas compartían el título, la descripción y el canonical de /productos, así
 * que para Google eran copias de la portada de la tienda y no podían
 * posicionar por "air shower", "UMA", "filtros de aire", etc. Aquí cada
 * categoría recibe los suyos.
 */
import { getCategoryBySlug, getCategoryById } from '@/lib/filter-category-service';
import { getCategoryName, getCategoryDescription } from '@/lib/i18n-helpers';

export interface SeoDeCategoria {
  nombre: string;
  titulo: string;
  descripcion: string;
  canonical: string;
  alternativas: Array<{ lang: string; url: string }>;
}

const sinHtml = (texto: string): string =>
  texto.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

const recortar = (texto: string, max = 160): string =>
  texto.length <= max ? texto : `${texto.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;

export async function seoDeCategoria(
  url: URL,
  lang: 'es' | 'en',
  sitio: URL | string
): Promise<SeoDeCategoria | null> {
  const slug = url.searchParams.get('category');
  const id = Number(url.searchParams.get('filter_category_id'));

  let categoria: any = null;
  try {
    if (slug) categoria = await getCategoryBySlug(slug);
    else if (Number.isInteger(id) && id > 0) categoria = await getCategoryById(id);
  } catch {
    categoria = null;
  }
  if (!categoria?.slug) return null;

  const nombre = getCategoryName(categoria, lang);
  const propia = sinHtml(getCategoryDescription(categoria, lang) || '');
  const descripcion = recortar(
    propia.length >= 50
      ? propia
      : lang === 'en'
        ? `${nombre} by Star Filters: manufacturing and sales from Guadalajara to Mexico City and all of Mexico. Browse the catalog and request a quote.`
        : `${nombre} de Star Filters: fabricación y venta en Guadalajara, CDMX y todo México. Consulta el catálogo y solicita tu cotización.`
  );

  const consulta = `?category=${encodeURIComponent(categoria.slug)}`;
  const es = new URL(`/productos${consulta}`, sitio).href;
  const en = new URL(`/en/products${consulta}`, sitio).href;

  return {
    nombre,
    titulo: `${nombre} | Star Filters`,
    descripcion,
    canonical: lang === 'en' ? en : es,
    alternativas: [
      { lang: 'es', url: es },
      { lang: 'en', url: en },
      { lang: 'x-default', url: es },
    ],
  };
}
