// /robots.txt: buscadores e IA pueden leer todo el sitio; avisa dónde está el mapa del sitio.
import type { APIRoute } from 'astro';
import { getCatalog } from '../lib/catalog';
import { robotsTxt } from '../lib/seo';

export const GET: APIRoute = () =>
  new Response(robotsTxt(getCatalog().site.url), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
