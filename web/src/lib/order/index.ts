import site from '../../data/site.json';
import { createWhatsAppChannel } from './whatsapp';
import type { OrderChannel } from './types';

export const orderChannel: OrderChannel = createWhatsAppChannel(site.whatsapp, site.whatsappGreeting);
