# Panduan Pemula — Kasir Makanan Pro

Panduan ini ditulis untuk yang baru pertama kali setup aplikasi ini.  
Ikuti **urutan nomor**, jangan loncat dulu.

---

## Yang kamu butuhkan dulu

1. **Komputer Windows** (sudah punya ✅)
2. **Internet**
3. **Akun gratis** di:
   - [supabase.com](https://supabase.com) — untuk database & login
4. **Node.js** terinstall di komputer

### Cek apakah Node.js sudah terinstall

1. Tekan tombol **Windows**
2. Ketik `PowerShell` → buka **Windows PowerShell**
3. Ketik perintah ini lalu Enter:

```powershell
node -v
```

- Kalau muncul angka seperti `v20.x.x` atau `v22.x.x` → **sudah OK**, lanjut ke Bagian 1
- Kalau muncul error "not recognized" → install dulu:
  1. Buka https://nodejs.org
  2. Download versi **LTS** (tombol hijau)
  3. Install seperti aplikasi biasa (Next → Next)
  4. **Restart** PowerShell, cek lagi `node -v`

---

## BAGIAN 1 — Buka folder project

1. Buka **File Explorer**
2. Masuk ke folder:

```
Desktop → ekspedisi makesa → kasir-makanan
```

3. Di dalam folder itu harus ada file seperti:
   - `package.json`
   - folder `src`
   - folder `supabase`

---

## BAGIAN 2 — Install dependency (sekali saja)

1. Buka **PowerShell**
2. Masuk ke folder project:

```powershell
cd "C:\Users\Velix\OneDrive\Desktop\ekspedisi makesa\kasir-makanan"
```

3. Ketik:

```powershell
npm install
```

4. Tunggu sampai selesai (bisa 1–3 menit).  
   Kalau tidak ada error merah besar → **berhasil**.

---

## BAGIAN 3 — Buat akun Supabase (database online)

Supabase = tempat menyimpan data produk, order, login, dll di internet (gratis).

### Langkah 3.1 — Daftar & buat project

1. Buka browser → https://supabase.com
2. Klik **Start your project** → login pakai GitHub atau email
3. Klik **New project**
4. Isi:
   - **Name**: `kasir-makanan` (bebas)
   - **Database Password**: buat password kuat → **CATAT di notes HP**, jangan lupa!
   - **Region**: pilih **Southeast Asia (Singapore)** kalau ada
5. Klik **Create new project**
6. Tunggu 1–2 menit sampai status project **Active** (hijau)

### Langkah 3.2 — Jalankan SQL (buat tabel database)

1. Di dashboard Supabase, menu kiri → klik **SQL Editor**
2. Klik **New query**
3. Di komputer kamu, buka file:

```
kasir-makanan → supabase → schema.sql
```

4. **Select All** (Ctrl+A) → **Copy** (Ctrl+C) semua isinya
5. **Paste** (Ctrl+V) ke kotak SQL di Supabase
6. Klik tombol **Run** (atau Ctrl+Enter)
7. Harus muncul pesan sukses (hijau). Kalau ada error merah, screenshot dan tanya.

### Langkah 3.3 — Buat Storage (tempat upload foto)

1. Menu kiri → **Storage**
2. Klik **New bucket**
3. Buat bucket pertama:
   - Name: `product-images`
   - Centang **Public bucket** ✅
   - Create
4. Ulangi buat bucket kedua:
   - Name: `store-assets`
   - Centang **Public bucket** ✅
   - Create

### Langkah 3.4 — Ambil kunci API (untuk aplikasi)

1. Menu kiri → **Project Settings** (ikon gear)
2. Klik **API** di submenu
3. Catat 2 nilai ini (copy ke Notepad dulu):

| Nama di Supabase | Contoh bentuk |
|------------------|---------------|
| **Project URL** | `https://abcdefgh.supabase.co` |
| **anon public** key | `eyJhbGciOiJIUzI1NiIsInR5cCI6...` (panjang) |

⚠️ Jangan share **service_role** key ke orang lain.

---

## BAGIAN 4 — File `.env` (sambungkan app ke Supabase)

1. Di folder `kasir-makanan`, cari file `.env.example`
2. **Copy** file itu → **Paste** di folder yang sama
3. **Rename** salinannya jadi: `.env` (titik di depan, tanpa .example)
4. Buka `.env` pakai Notepad
5. Isi seperti ini (ganti dengan data kamu dari Bagian 3.4):

```env
VITE_SUPABASE_URL=https://ISI-PROJECT-URL-KAMU.supabase.co
VITE_SUPABASE_ANON_KEY=ISI-ANON-KEY-KAMU
```

6. **Save** (Ctrl+S)

---

## BAGIAN 5 — Buat akun login (admin)

### Langkah 5.1 — Tambah user di Supabase

1. Supabase → menu **Authentication**
2. Klik **Users**
3. Klik **Add user** → **Create new user**
4. Isi:
   - **Email**: misalnya `admin@tokosaya.com`
   - **Password**: misalnya `Admin123!` (minimal 6 karakter)
   - Centang **Auto Confirm User** ✅ (penting!)
5. Klik **Create user**

### Langkah 5.2 — Jadikan user itu ADMIN

1. Supabase → **SQL Editor** → **New query**
2. Paste perintah ini (ganti email sesuai yang kamu buat):

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'admin@tokosaya.com';
```

3. Klik **Run**
4. Harus muncul `Success` — artinya role admin sudah aktif

> Kalau mau buat akun **kasir** nanti: buat user baru di Authentication, lalu role otomatis `kasir` (tidak perlu UPDATE).

---

## BAGIAN 6 — Jalankan aplikasi

1. Buka PowerShell
2. Masuk folder (kalau belum):

```powershell
cd "C:\Users\Velix\OneDrive\Desktop\ekspedisi makesa\kasir-makanan"
```

3. Jalankan:

```powershell
npm run dev
```

4. Tunggu sampai muncul tulisan seperti:

```
  ➜  Local:   http://localhost:5173/
```

5. Buka **Chrome/Edge** → ketik di address bar: `http://localhost:5173`
6. Halaman **Login** harus muncul
7. Login pakai email & password dari Bagian 5

🎉 Kalau masuk dashboard → **setup berhasil!**

---

## BAGIAN 7 — Coba fitur dasar (urutan disarankan)

### 7.1 Tambah kategori & produk (menu admin)

1. Sidebar → **Menu & Produk**
2. Klik **+ Kategori** → ketik misalnya `Makanan Berat`
3. Klik **+ Tambah Produk** → isi nama, harga, stok → **Simpan**

### 7.2 Coba kasir (POS)

1. Sidebar → **Kasir / POS**
2. Klik produk → masuk keranjang
3. Pilih metode bayar (Cash / Transfer / QRIS)
4. Klik **Bayar & Cetak Struk**

### 7.3 Order online

1. Sidebar → **Order Online**
2. Klik **+ Order Baru** → isi nama, WA, alamat

### 7.4 Pengaturan toko

1. Sidebar → **Pengaturan** (hanya admin)
2. Isi nama toko, upload logo, setting printer

---

## Troubleshooting (kalau error)

### "Invalid API key" / halaman kosong setelah login

- Cek file `.env` — URL dan key harus benar, tanpa spasi
- Setelah edit `.env`, **stop** server (Ctrl+C di PowerShell) lalu `npm run dev` lagi

### Login gagal "Invalid login credentials"

- Pastikan email & password sama dengan di Supabase → Authentication → Users
- Pastikan user sudah **Auto Confirm**

### Upload foto gagal

- Pastikan bucket `product-images` dan `store-assets` sudah dibuat
- Pastikan keduanya **Public**

### PowerShell tidak bisa `cd` ke folder

- Path pakai tanda petik karena ada spasi: `ekspedisi makesa`

### Port 5173 sudah dipakai

- Tutup terminal lain yang jalanin `npm run dev`
- Atau buka link alternatif yang ditampilkan di terminal

---

## Ringkasan singkat (cheat sheet)

| Langkah | Apa yang dilakukan |
|--------|---------------------|
| 1 | Install Node.js (kalau belum) |
| 2 | `npm install` di folder kasir-makanan |
| 3 | Buat project Supabase + jalankan `schema.sql` |
| 4 | Buat bucket storage |
| 5 | Isi file `.env` |
| 6 | Buat user + set role admin |
| 7 | `npm run dev` → buka localhost:5173 |

---

## Mau bantuan?

Kalau stuck di langkah tertentu, kirim:
1. **Nomor bagian** yang error (misalnya Bagian 5)
2. **Screenshot** error-nya

Supaya bisa dibantu lebih tepat.
