-- Kasir Makanan — Supabase Schema
-- Jalankan di SQL Editor Supabase Dashboard

-- Extensions
create extension if not exists "uuid-ossp";

-- Enums
create type user_role as enum ('admin', 'kasir');
create type payment_method as enum ('cash', 'transfer', 'qris');
create type order_status as enum ('pending', 'diproses', 'dikirim', 'selesai');
create type notification_type as enum ('order_baru', 'stok_habis', 'info');

-- Profiles (extends auth.users)
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role user_role not null default 'kasir',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Store settings
create table if not exists store_settings (
  id uuid primary key default uuid_generate_v4(),
  store_name text not null default 'Toko Makanan',
  logo_url text,
  address text,
  phone text,
  printer_name text,
  printer_width int default 58,
  tax_percent numeric(5,2) default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into store_settings (store_name) values ('Kasir Makanan') on conflict do nothing;

-- Categories
create table if not exists categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  sort_order int default 0,
  created_at timestamptz not null default now()
);

-- Products
create table if not exists products (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  description text,
  price numeric(12,2) not null default 0,
  discount_percent numeric(5,2) default 0,
  stock int not null default 0,
  category_id uuid references categories(id) on delete set null,
  image_url text,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Customers
create table if not exists customers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  phone text,
  address text,
  is_loyal boolean default false,
  total_orders int default 0,
  total_spent numeric(14,2) default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- POS Transactions
create table if not exists transactions (
  id uuid primary key default uuid_generate_v4(),
  transaction_number text not null unique,
  cashier_id uuid references profiles(id) on delete set null,
  customer_id uuid references customers(id) on delete set null,
  payment_method payment_method not null default 'cash',
  subtotal numeric(14,2) not null default 0,
  discount numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists transaction_items (
  id uuid primary key default uuid_generate_v4(),
  transaction_id uuid not null references transactions(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  quantity int not null default 1,
  unit_price numeric(12,2) not null,
  discount_percent numeric(5,2) default 0,
  notes text,
  subtotal numeric(14,2) not null
);

-- Online Orders
create table if not exists online_orders (
  id uuid primary key default uuid_generate_v4(),
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  address text not null,
  notes text,
  status order_status not null default 'pending',
  subtotal numeric(14,2) not null default 0,
  total numeric(14,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists online_order_items (
  id uuid primary key default uuid_generate_v4(),
  order_id uuid not null references online_orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  product_name text not null,
  quantity int not null default 1,
  unit_price numeric(12,2) not null,
  subtotal numeric(14,2) not null
);

-- Notifications
create table if not exists notifications (
  id uuid primary key default uuid_generate_v4(),
  type notification_type not null default 'info',
  title text not null,
  message text not null,
  is_read boolean default false,
  reference_id uuid,
  created_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role_val public.user_role;
begin
  user_role_val := 'kasir';
  if new.raw_user_meta_data->>'role' in ('admin', 'kasir') then
    user_role_val := (new.raw_user_meta_data->>'role')::public.user_role;
  end if;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    user_role_val
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = excluded.full_name;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

grant usage on schema public to supabase_auth_admin;
grant all on table public.profiles to supabase_auth_admin;

-- Updated at trigger
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger products_updated before update on products
  for each row execute procedure update_updated_at();

create trigger profiles_updated before update on profiles
  for each row execute procedure update_updated_at();

-- RLS
alter table profiles enable row level security;
alter table store_settings enable row level security;
alter table categories enable row level security;
alter table products enable row level security;
alter table customers enable row level security;
alter table transactions enable row level security;
alter table transaction_items enable row level security;
alter table online_orders enable row level security;
alter table online_order_items enable row level security;
alter table notifications enable row level security;

-- Policies: authenticated users can read/write (refine in production)
create policy "auth read profiles" on profiles for select to authenticated using (true);
create policy "enable insert for auth trigger" on profiles for insert
  to authenticated, service_role with check (true);
create policy "auth update own profile" on profiles for update to authenticated using (auth.uid() = id);
create policy "admin manage profiles" on profiles for all to authenticated
  using (exists (select 1 from profiles where id = auth.uid() and role = 'admin'));

create policy "auth all store_settings" on store_settings for all to authenticated using (true) with check (true);
create policy "auth all categories" on categories for all to authenticated using (true) with check (true);
create policy "auth all products" on products for all to authenticated using (true) with check (true);
create policy "auth all customers" on customers for all to authenticated using (true) with check (true);
create policy "auth all transactions" on transactions for all to authenticated using (true) with check (true);
create policy "auth all transaction_items" on transaction_items for all to authenticated using (true) with check (true);
create policy "auth all online_orders" on online_orders for all to authenticated using (true) with check (true);
create policy "auth all online_order_items" on online_order_items for all to authenticated using (true) with check (true);
create policy "auth all notifications" on notifications for all to authenticated using (true) with check (true);

-- Storage bucket for product images
-- Buat bucket "product-images" di Supabase Storage (public)

-- Indexes
create index if not exists idx_products_category on products(category_id);
create index if not exists idx_products_available on products(is_available);
create index if not exists idx_transactions_created on transactions(created_at desc);
create index if not exists idx_online_orders_status on online_orders(status);
create index if not exists idx_notifications_unread on notifications(is_read) where is_read = false;
