import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { supabase, PRODUCT_BUCKET } from '../lib/supabase';
import { formatRp, slugify, getEffectivePrice } from '../lib/utils';
import type { Product, Category } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { SkeletonCard } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import './MenuPage.css';

const emptyProduct = {
  name: '',
  description: '',
  price: 0,
  discount_percent: 0,
  stock: 0,
  category_id: '',
  is_available: true,
};

export function MenuPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(emptyProduct);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [prodRes, catRes] = await Promise.all([
      supabase.from('products').select('*, categories(name)').order('name'),
      supabase.from('categories').select('*').order('sort_order'),
    ]);
    if (prodRes.data) setProducts(prodRes.data as Product[]);
    if (catRes.data) setCategories(catRes.data as Category[]);
    setLoading(false);
  };

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const openCreate = () => {
    setEditing(null);
    setForm(emptyProduct);
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || '',
      price: p.price,
      discount_percent: p.discount_percent,
      stock: p.stock,
      category_id: p.category_id || '',
      is_available: p.is_available,
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return editing?.image_url || null;
    const ext = imageFile.name.split('.').pop();
    const path = `${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, imageFile);
    if (error) {
      toast.error('Gagal upload gambar: ' + error.message);
      return null;
    }
    const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path);
    return data.publicUrl;
  };

  const handleSave = async () => {
    if (!form.name || form.price <= 0) {
      toast.error('Nama dan harga wajib diisi');
      return;
    }
    setSaving(true);
    const imageUrl = await uploadImage();

    const payload = {
      name: form.name,
      description: form.description,
      price: form.price,
      discount_percent: form.discount_percent,
      stock: form.stock,
      category_id: form.category_id || null,
      is_available: form.is_available,
      ...(imageUrl ? { image_url: imageUrl } : {}),
    };

    if (editing) {
      const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
      if (error) toast.error(error.message);
      else {
        toast.success('Produk diperbarui');
        if (form.stock <= 0) await notifyLowStock(form.name);
      }
    } else {
      const { error } = await supabase.from('products').insert(payload);
      if (error) toast.error(error.message);
      else toast.success('Produk ditambahkan');
    }

    setSaving(false);
    setModalOpen(false);
    loadData();
  };

  const notifyLowStock = async (name: string) => {
    await supabase.from('notifications').insert({
      type: 'stok_habis',
      title: 'Stok Habis',
      message: `${name} stok habis`,
    });
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus produk ini?')) return;
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Produk dihapus');
      loadData();
    }
  };

  const addCategory = async () => {
    const name = prompt('Nama kategori:');
    if (!name) return;
    await supabase.from('categories').insert({ name, slug: slugify(name) });
    loadData();
    toast.success('Kategori ditambahkan');
  };

  return (
    <div className="page">
      <div className="page-header menu-header">
        <div>
          <h1 className="page-title">Menu & Produk</h1>
          <p className="page-subtitle">Kelola menu makanan, harga, stok & diskon</p>
        </div>
        <div className="menu-actions">
          <Button variant="ghost" size="sm" onClick={addCategory}>
            + Kategori
          </Button>
          <Button onClick={openCreate}>
            <Plus size={18} /> Tambah Produk
          </Button>
        </div>
      </div>

      <div className="search-bar glass">
        <Search size={18} />
        <input
          placeholder="Cari produk..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="product-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="🍜"
          title="Belum ada produk"
          description="Tambahkan menu makanan pertama Anda"
          action={<Button onClick={openCreate}>Tambah Produk</Button>}
        />
      ) : (
        <div className="product-grid">
          {filtered.map((p) => (
            <Card key={p.id} className="product-card" hover padding="sm">
              <div className="product-img">
                {p.image_url ? (
                  <img src={p.image_url} alt={p.name} />
                ) : (
                  <span>🍽️</span>
                )}
                {!p.is_available && <span className="out-badge">Habis</span>}
                {p.discount_percent > 0 && (
                  <span className="disc-badge">-{p.discount_percent}%</span>
                )}
              </div>
              <div className="product-body">
                <h3>{p.name}</h3>
                <p className="product-price">
                  {formatRp(getEffectivePrice(p))}
                  {p.discount_percent > 0 && (
                    <s>{formatRp(p.price)}</s>
                  )}
                </p>
                <div className="product-meta">
                  <span>Stok: {p.stock}</span>
                  <span className={p.is_available ? 'badge badge-green' : 'badge badge-red'}>
                    {p.is_available ? 'Tersedia' : 'Habis'}
                  </span>
                </div>
                <div className="product-actions">
                  <button type="button" onClick={() => openEdit(p)}>
                    <Pencil size={16} />
                  </button>
                  <button type="button" className="danger" onClick={() => handleDelete(p.id)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Produk' : 'Tambah Produk'}
        size="lg"
      >
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Nama</label>
            <input
              className="form-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Kategori</label>
            <select
              className="form-input"
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
            >
              <option value="">Tanpa kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Harga (Rp)</label>
            <input
              className="form-input"
              type="number"
              value={form.price || ''}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Diskon (%)</label>
            <input
              className="form-input"
              type="number"
              min={0}
              max={100}
              value={form.discount_percent || ''}
              onChange={(e) =>
                setForm({ ...form, discount_percent: Number(e.target.value) })
              }
            />
          </div>
          <div className="form-group">
            <label className="form-label">Stok</label>
            <input
              className="form-input"
              type="number"
              value={form.stock || ''}
              onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="form-input"
              value={form.is_available ? '1' : '0'}
              onChange={(e) =>
                setForm({ ...form, is_available: e.target.value === '1' })
              }
            >
              <option value="1">Tersedia</option>
              <option value="0">Habis</option>
            </select>
          </div>
          <div className="form-group full">
            <label className="form-label">Deskripsi</label>
            <textarea
              className="form-input"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div className="form-group full">
            <label className="form-label">Foto Makanan</label>
            <label className="upload-zone">
              <ImagePlus size={24} />
              <span>{imageFile?.name || 'Pilih gambar'}</span>
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>
        </div>
        <Button fullWidth loading={saving} onClick={handleSave}>
          Simpan
        </Button>
      </Modal>
    </div>
  );
}
