export type UserRole = 'admin' | 'kasir';
export type PaymentMethod = 'cash' | 'transfer' | 'qris';
export type OrderStatus = 'pending' | 'diproses' | 'dikirim' | 'selesai';
export type NotificationType = 'order_baru' | 'stok_habis' | 'info';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: string;
  store_name: string;
  logo_url?: string;
  address?: string;
  phone?: string;
  printer_name?: string;
  printer_width: number;
  tax_percent: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  discount_percent: number;
  stock: number;
  category_id?: string;
  image_url?: string;
  is_available: boolean;
  created_at: string;
  updated_at: string;
  categories?: Category;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  is_loyal: boolean;
  total_orders: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface Transaction {
  id: string;
  transaction_number: string;
  cashier_id?: string;
  customer_id?: string;
  payment_method: PaymentMethod;
  subtotal: number;
  discount: number;
  total: number;
  notes?: string;
  created_at: string;
  transaction_items?: TransactionItem[];
  profiles?: Profile;
}

export interface TransactionItem {
  id: string;
  transaction_id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  discount_percent: number;
  notes?: string;
  subtotal: number;
}

export interface OnlineOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  notes?: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  created_at: string;
  updated_at: string;
  online_order_items?: OnlineOrderItem[];
}

export interface OnlineOrderItem {
  id: string;
  order_id: string;
  product_id?: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  reference_id?: string;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  notes?: string;
}
