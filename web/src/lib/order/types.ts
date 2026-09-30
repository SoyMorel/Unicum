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

export type CatalogOrder = {
  kind: 'catalog';
  createdAt: string;
  items: OrderItem[];
  total: number;
};

export type CustomOrder = {
  kind: 'custom';
  createdAt: string;
  garment: string;
  color: string;
  size: string;
  zones: string[];
  notes?: string;
};

export type Order = CatalogOrder | CustomOrder;

// Hoy: WhatsApp. Mañana: guardar en la base y después WhatsApp.
export interface OrderChannel {
  send(order: Order): Promise<void>;
}
