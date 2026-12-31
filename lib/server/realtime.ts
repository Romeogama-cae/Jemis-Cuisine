import { EventEmitter } from 'events';

export type RealtimeEventType =
  | 'order_created'
  | 'order_updated'
  | 'menu_updated'
  | 'config_updated'
  | 'tables_updated'
  | 'closing_created'
  | 'reviews_updated'
  | 'reservations_updated'
  | 'inquiries_updated'
  | 'staff_updated';

export interface RealtimeEvent {
  type: RealtimeEventType;
  orderId?: string;
  orderCode?: string;
  status?: string;
  ts: string;
}

const globalForBus = globalThis as unknown as {
  __restaurantEventBus?: EventEmitter;
};

function getBus(): EventEmitter {
  if (!globalForBus.__restaurantEventBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalForBus.__restaurantEventBus = emitter;
  }
  return globalForBus.__restaurantEventBus;
}

export function publishEvent(event: Omit<RealtimeEvent, 'ts'>): void {
  const payload: RealtimeEvent = { ...event, ts: new Date().toISOString() };
  getBus().emit('event', payload);
}

export function subscribeEvents(listener: (event: RealtimeEvent) => void): () => void {
  const bus = getBus();
  bus.on('event', listener);
  return () => {
    bus.off('event', listener);
  };
}
