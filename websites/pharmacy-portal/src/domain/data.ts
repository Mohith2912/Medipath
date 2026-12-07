import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Boxes,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardList,
  LayoutDashboard,
  PackageCheck,
  ReceiptText,
  Settings,
} from "lucide-react";
import type {
  ActivityEvent,
  CounterReservation,
  DeliveryAssignment,
  FacilitySample,
  MedicineProduct,
  PageId,
  PharmacyOrder,
} from "./types";

export interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Incoming orders", icon: ClipboardList },
  { id: "quotes", label: "Quotes", icon: ReceiptText },
  { id: "fulfilment", label: "Fulfilment", icon: PackageCheck },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "reservations", label: "Reservations & pickups", icon: CalendarDays },
  { id: "alerts", label: "Alerts", icon: AlertTriangle },
  { id: "analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { id: "settings", label: "Staff & settings", icon: Settings },
];

export const initialOrders: PharmacyOrder[] = [];
export const initialMedicines: MedicineProduct[] = [];
export const initialPickups: CounterReservation[] = [];
export const initialDeliveries: DeliveryAssignment[] = [];
export const initialActivity: ActivityEvent[] = [];
export const initialFacilityReadings: FacilitySample[] = [];
