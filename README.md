# Kasir Makanan Pro

Aplikasi kasir modern untuk bisnis makanan online & offline. Dibangun dengan **React + Vite + TypeScript + Supabase**.

## Tema

- Kuning, merah, hitam elegan
- Glassmorphism & animasi halus
- Dark mode (default) + light mode
- Responsive mobile

## Fitur

| Modul | Fitur |
|-------|--------|
| **Auth** | Login admin/kasir, role management |
| **Dashboard** | Statistik, grafik penjualan, transaksi terbaru |
| **Menu** | CRUD produk, upload foto, kategori, stok, diskon |
| **POS** | Keranjang, pembayaran (cash/transfer/QRIS), struk |
| **Order Online** | Status order, data pelanggan & alamat |
| **Pelanggan** | Data pelanggan, customer loyal |
| **Laporan** | Harian/mingguan/bulanan, export PDF & Excel |
| **Notifikasi** | Order masuk, stok habis (realtime) |
| **Settings** | Toko, logo, printer, role |

## Setup

### 1. Install

```bash
cd kasir-makanan
npm install
```

### 2. Supabase

1. Buat project di [supabase.com](https://supabase.com)
2. Jalankan SQL dari `supabase/schema.sql` di SQL Editor
3. Buat Storage buckets (public):
   - `product-images`
   - `store-assets`
4. Copy `.env.example` → `.env`:

```env
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 3. Buat user

Di Supabase Dashboard → Authentication → Users → Add user.

Untuk role **admin**, set metadata saat signup atau update di tabel `profiles`:

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'admin@toko.com';
```

### 4. Jalankan

```bash
npm run dev
```

Buka http://localhost:5173

## Struktur Folder

```
src/
├── components/
│   ├── auth/       # ProtectedRoute
│   ├── layout/     # Sidebar, Header, AppLayout
│   ├── pos/        # Receipt
│   └── ui/         # Button, Card, Modal, Skeleton...
├── contexts/       # AuthContext
├── lib/            # supabase, utils, export
├── pages/          # Semua halaman
├── stores/         # cart, theme (zustand)
└── types/          # TypeScript types
```

## Build Production

```bash
npm run build
npm run preview
```

## Tech Stack

- React 19 + Vite + TypeScript
- Supabase (Auth, PostgreSQL, Storage, Realtime)
- React Router v7
- Zustand, Framer Motion, Recharts, Sonner
- jsPDF + xlsx (export)
