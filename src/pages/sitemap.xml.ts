import type { APIRoute } from 'astro';
import { getProducts, getBlogPosts, getActiveCaseStudies } from '@/lib/database';
import { getActiveCategories, getParentCategories } from '@/lib/filter-category-service';
import { ensureProductSlugs } from '@/lib/product-service';
import { urlDeProducto } from '@/lib/product-url';

export const GET: APIRoute = async ({ site }) => {
  const siteUrl = site?.href || 'https://www.starfilters.mx/';

  // Obtener productos y posts del blog
  await ensureProductSlugs();
  const products = await getProducts(1000, 0);
  const blogPosts = await getBlogPosts(1000, 0);

  // Tipos de filtro (/filtros/<slug>), familias de la tienda
  // (/productos?category=<slug>) y casos de éxito. Si alguna consulta falla,
  // el sitemap sale sin ese bloque en vez de romperse entero.
  const tiposDeFiltro = await getActiveCategories().catch(() => []);
  const familias = await getParentCategories().catch(() => []);
  const casos = await getActiveCaseStudies().catch(() => []);

  const xml = (texto: unknown) => String(texto ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fecha = (valor: unknown) => {
    const d = valor ? new Date(valor as any) : new Date();
    return (isNaN(d.getTime()) ? new Date() : d).toISOString();
  };
  // Cada página dinámica sale en sus dos idiomas.
  const enDosIdiomas = (es: string, en: string, modificada: unknown, prioridad: string, frecuencia = 'weekly') =>
    [es, en].map(ruta => `
  <url>
    <loc>${xml(siteUrl + ruta)}</loc>
    <lastmod>${fecha(modificada)}</lastmod>
    <changefreq>${frecuencia}</changefreq>
    <priority>${prioridad}</priority>
  </url>`).join('');
  
  // Páginas estáticas (ES y EN)
  const staticPages = [
    { url: '', priority: '1.0', changefreq: 'daily' },
    { url: 'filtros', priority: '0.9', changefreq: 'daily' },
    { url: 'accesorios', priority: '0.85', changefreq: 'weekly' },
    { url: 'cuartos-limpios', priority: '0.8', changefreq: 'weekly' },
    { url: 'servicios', priority: '0.8', changefreq: 'weekly' },
    { url: 'soluciones', priority: '0.8', changefreq: 'weekly' },
    { url: 'casos-de-exito', priority: '0.85', changefreq: 'weekly' },
    { url: 'blog', priority: '0.7', changefreq: 'daily' },
    { url: 'contacto', priority: '0.6', changefreq: 'monthly' },
    { url: 'acerca-de', priority: '0.6', changefreq: 'monthly' },
    { url: 'preguntas-frecuentes', priority: '0.5', changefreq: 'monthly' },
    { url: 'productos', priority: '0.9', changefreq: 'daily' },
    { url: 'terms', priority: '0.3', changefreq: 'yearly' },
    { url: 'privacy', priority: '0.3', changefreq: 'yearly' },
    { url: 'en', priority: '0.9', changefreq: 'daily' },
    { url: 'en/filters', priority: '0.9', changefreq: 'daily' },
    { url: 'en/cleanrooms', priority: '0.8', changefreq: 'weekly' },
    { url: 'en/services', priority: '0.8', changefreq: 'weekly' },
    { url: 'en/solutions', priority: '0.8', changefreq: 'weekly' },
    { url: 'en/success-cases', priority: '0.85', changefreq: 'weekly' },
    { url: 'en/blog', priority: '0.7', changefreq: 'daily' },
    { url: 'en/contact', priority: '0.6', changefreq: 'monthly' },
    { url: 'en/about', priority: '0.6', changefreq: 'monthly' },
    { url: 'en/faq', priority: '0.5', changefreq: 'monthly' },
    { url: 'en/products', priority: '0.9', changefreq: 'daily' },
    { url: 'en/terms', priority: '0.3', changefreq: 'yearly' },
    { url: 'en/privacy', priority: '0.3', changefreq: 'yearly' },
  ];
  
  // Generar XML del sitemap
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  ${staticPages.map(page => `
  <url>
    <loc>${siteUrl}${page.url}</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('')}
  ${products.flatMap(product => (['es', 'en'] as const).map(lang => `
  <url>
    <loc>${siteUrl}${urlDeProducto(product, lang).slice(1)}</loc>
    <lastmod>${new Date(product.updated_at).toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
    ${product.image_url ? `
    <image:image>
      <image:loc>${xml(product.image_url)}</image:loc>
      <image:title>${xml(product.name)}</image:title>
    </image:image>` : ''}
  </url>`)).join('')}
  ${blogPosts.flatMap(post => ['blog/', 'en/blog/'].map(prefijo => `
  <url>
    <loc>${siteUrl}${prefijo}${post.uuid}</loc>
    <lastmod>${fecha(post.updated_at)}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
    ${post.featured_image ? `
    <image:image>
      <image:loc>${xml(post.featured_image)}</image:loc>
      <image:title>${xml(post.title)}</image:title>
    </image:image>` : ''}
  </url>`)).join('')}
  ${familias.filter(c => c.slug).map(c => enDosIdiomas(
    `productos?category=${encodeURIComponent(c.slug)}`,
    `en/products?category=${encodeURIComponent(c.slug)}`,
    c.updated_at, '0.85')).join('')}
  ${tiposDeFiltro.filter(c => c.slug).map(c => enDosIdiomas(
    `filtros/${encodeURIComponent(c.slug)}`,
    `en/filters/${encodeURIComponent(c.slug)}`,
    c.updated_at, '0.8')).join('')}
  ${casos.filter(c => c.slug).map(c => enDosIdiomas(
    `casos-de-exito/${encodeURIComponent(c.slug)}`,
    `en/success-cases/${encodeURIComponent(c.slug)}`,
    (c as any).updated_at, '0.7', 'monthly')).join('')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
