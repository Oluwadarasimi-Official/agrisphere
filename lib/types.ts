/** Shared domain types for AgriSphere. DB tables are prefixed `as_`. */

export type Role = "farmer" | "trader" | "buyer" | "technician" | "admin";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  phone: string | null;
  avatar_url: string | null;
  location: string | null;
  business_name: string | null;
  created_at: string;
}

export type BusinessMemberRole =
  | "owner"
  | "manager"
  | "cashier"
  | "inventory_staff";

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  location: string | null;
  created_at: string;
}

export type PaymentMethod =
  | "cash"
  | "bank_transfer"
  | "card"
  | "mobile_money"
  | "credit";

export type SalePaymentStatus = "paid" | "partial" | "unpaid" | "credit";

export interface Product {
  id: string;
  seller_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  price_kobo: number;
  unit: string;
  stock: number;
  image_url: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
