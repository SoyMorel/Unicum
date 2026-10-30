import type { ResponsiveImage } from '../../lib/images';
import type { PriceVersion } from '../../lib/pricing';
import type { ColorOption, Variant } from '../../lib/schema';

export type CardProduct = {
  id: string;
  code: string;
  model: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  image: ResponsiveImage;
  colors: ColorOption[];
  // Versiones de la prenda (línea clásica, premium, niño…), con sus talles y precios.
  versions: PriceVersion[];
  variants?: Variant[];
  eager: boolean;
};
