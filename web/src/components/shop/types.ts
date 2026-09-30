import type { ResponsiveImage } from '../../lib/images';
import type { ColorOption, PriceEntry, Variant } from '../../lib/schema';

export type CardProduct = {
  id: string;
  code: string;
  model: string;
  editionName: string;
  garment: string;
  garmentLabel: string;
  image: ResponsiveImage;
  colors: ColorOption[];
  sizes: string[];
  variants?: Variant[];
  priceOverride?: number;
  price: PriceEntry | undefined;
  eager: boolean;
};
