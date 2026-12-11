import options from '../data/options.json';
import site from '../data/site.json';
import type { Catalog } from './schema';
import { validateCatalog } from './validate';

let cached: Catalog | undefined;

// Lee y valida los datos del sitio y las opciones del armador. Si algo está mal cargado, el build se frena con la
// lista de errores.
export function getCatalog(): Catalog {
  cached ??= validateCatalog({ options, site });
  return cached;
}
