import type {
  ActivityEvent,
  CounterReservation,
  DeliveryAssignment,
  MedicineProduct,
  PharmacyOrder,
} from "../domain/types";

let liveOrders: PharmacyOrder[] = [];
let liveProducts: MedicineProduct[] = [];
let livePickups: CounterReservation[] = [];
let liveDeliveries: DeliveryAssignment[] = [];
let liveActivity: ActivityEvent[] = [];

export function getOrders(): PharmacyOrder[] {
  return liveOrders;
}

export function upsertOrder(order: PharmacyOrder): PharmacyOrder {
  liveOrders = [order, ...liveOrders.filter((item) => item.id !== order.id)];
  return order;
}

export function getProducts(): MedicineProduct[] {
  return liveProducts;
}

export function upsertProduct(product: MedicineProduct): MedicineProduct {
  const exists = liveProducts.some((item) => item.id === product.id);
  liveProducts = exists
    ? liveProducts.map((item) => (item.id === product.id ? product : item))
    : [product, ...liveProducts];
  return product;
}

export function getReservations(): { pickups: CounterReservation[]; deliveries: DeliveryAssignment[] } {
  return { pickups: livePickups, deliveries: liveDeliveries };
}

export function upsertPickup(pickup: CounterReservation): CounterReservation {
  const exists = livePickups.some((item) => item.id === pickup.id);
  livePickups = exists
    ? livePickups.map((item) => (item.id === pickup.id ? pickup : item))
    : [pickup, ...livePickups];
  return pickup;
}

export function upsertDelivery(delivery: DeliveryAssignment): DeliveryAssignment {
  const exists = liveDeliveries.some((item) => item.id === delivery.id);
  liveDeliveries = exists
    ? liveDeliveries.map((item) => (item.id === delivery.id ? delivery : item))
    : [delivery, ...liveDeliveries];
  return delivery;
}

export function getActivity(): ActivityEvent[] {
  return liveActivity;
}

export function addActivityEvent(event: ActivityEvent): ActivityEvent {
  liveActivity = [event, ...liveActivity].slice(0, 100);
  return event;
}

export function clearAllLiveData() {
  liveOrders = [];
  liveProducts = [];
  livePickups = [];
  liveDeliveries = [];
  liveActivity = [];
}
