/**
 * Shared constants & types for the Services + Logistics modules.
 * Money is always integer kobo (see lib/money.ts).
 */

export const SERVICE_CATEGORIES = [
  "Tractor Hire",
  "Land Preparation",
  "Irrigation",
  "Soil Testing",
  "Veterinary Care",
  "Farm Consulting",
  "Equipment Repair",
  "Harvesting",
  "Storage",
  "Processing",
  "Transportation",
] as const;

export type ServiceRequestStatus = "pending" | "accepted" | "completed" | "cancelled";

export type DeliveryStatus =
  | "pending"
  | "assigned"
  | "in_transit"
  | "delivered"
  | "cancelled";

export interface ServiceRow {
  id: string;
  title: string;
  category: string;
  description: string | null;
  price_kobo: number;
  price_unit: string;
  location: string | null;
  is_active: boolean;
  provider_id: string;
  created_at: string;
  provider?: { full_name: string | null } | null;
}

export interface ServiceRequestRow {
  id: string;
  service_id: string;
  requester_id: string;
  details: string | null;
  preferred_date: string | null;
  status: ServiceRequestStatus;
  created_at: string;
  service?: { id: string; title: string; provider_id?: string } | null;
  requester?: { full_name: string | null } | null;
}

export interface DeliveryRow {
  id: string;
  requester_id: string;
  transporter_id: string | null;
  pickup: string;
  destination: string;
  produce: string;
  quantity: number;
  unit: string;
  delivery_date: string | null;
  status: DeliveryStatus;
  created_at: string;
  requester?: { full_name: string | null } | null;
  transporter?: { full_name: string | null } | null;
}

export const DELIVERY_STEPS: { key: DeliveryStatus; label: string }[] = [
  { key: "pending", label: "Requested" },
  { key: "assigned", label: "Transporter assigned" },
  { key: "in_transit", label: "In transit" },
  { key: "delivered", label: "Delivered" },
];

export const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  completed: "Completed",
  cancelled: "Cancelled",
  assigned: "Assigned",
  in_transit: "In transit",
  delivered: "Delivered",
};

/** Tailwind classes for a small status pill (uses existing palette only). */
export function statusBadgeClass(status: string): string {
  switch (status) {
    case "pending":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "accepted":
    case "assigned":
      return "bg-sky-100 text-sky-900 border-sky-200";
    case "in_transit":
      return "bg-violet-100 text-violet-900 border-violet-200";
    case "completed":
    case "delivered":
      return "bg-emerald-100 text-emerald-900 border-emerald-200";
    case "cancelled":
      return "bg-red-100 text-red-900 border-red-200";
    default:
      return "bg-emerald-50 text-emerald-900 border-emerald-100";
  }
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
