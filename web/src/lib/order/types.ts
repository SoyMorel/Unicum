// Contrato del pedido: el panel futuro guarda exactamente esto.
export type OrderItem = {
  productId: string;
  code: string;
  model: string;
  edition: string;
  garment: string;
  color: string;
  size: string;
  qty: number;
  unitPrice: number;
};

// Un diseño personalizado del carrito, con etiquetas legibles. El precio final lo cotiza UNICUM.
export type CustomItem = {
  garment: string;
  color: string;
  size: string;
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
