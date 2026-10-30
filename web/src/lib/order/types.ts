// Contrato del pedido: el panel futuro guarda exactamente esto.
export type OrderItem = {
  productId: string;
  code: string;
  model: string;
  edition: string;
  garment: string;
  // La versión elegida (línea clásica, premium, niño…), con su nombre legible.
  version: string;
  color: string;
  size: string;
  // Talle especial (6, 8, 10 de adulto): tiene otro precio y en el mensaje se aclara.
  special: boolean;
  qty: number;
  unitPrice: number;
};

// Un diseño personalizado del carrito, con etiquetas legibles. El precio final lo cotiza UNICUM.
export type CustomItem = {
  garment: string;
  version: string;
  color: string;
  size: string;
  special: boolean;
  zones: string[];
  notes?: string;
  qty: number;
  startingPrice: number;
};

export type Order = {
  kind: 'cart';
  createdAt: string;
  items: OrderItem[];
  custom: CustomItem[];
  // Solo los productos del Shop: los diseños se cotizan aparte.
  total: number;
};

// Hoy: WhatsApp. Mañana: guardar en la base y después WhatsApp.
export interface OrderChannel {
  send(order: Order): Promise<void>;
}
