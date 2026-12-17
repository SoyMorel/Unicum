import { optionsSchema, siteSchema, type Catalog } from './schema';
import { collectingParse } from './zodIssues';

export type RawCatalog = {
  options: unknown;
  site: unknown;
};

export function validateCatalog(raw: RawCatalog): Catalog {
  const issues: string[] = [];
  const parse = collectingParse(issues);

  const options = parse(optionsSchema, raw.options, 'options.json');
  const site = parse(siteSchema, raw.site, 'site.json');

  // Cada versión usa grupos de talles que tienen que existir en "sizeSets".
  if (options) {
    for (const [garment, versions] of Object.entries(options.versions)) {
      for (const v of versions) {
        for (const set of [v.sizes, v.specialSizes].filter((s): s is string => !!s)) {
          if (!options.sizeSets[set]) issues.push(`options.json: ${garment} / ${v.id} usa el grupo de talles "${set}", que no está en options.json`);
        }
      }
    }
  }

  if (issues.length || !options || !site) {
    throw new Error('Datos del sitio con errores:\n- ' + issues.join('\n- '));
  }

  return { options, site };
}
