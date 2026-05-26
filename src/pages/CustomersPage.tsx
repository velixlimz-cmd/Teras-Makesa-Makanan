import { useEffect, useState } from 'react';
import { Search, Star, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { formatRp } from '../lib/utils';
import type { Customer } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonTable } from '../components/ui/Skeleton';
import './CustomersPage.css';

export function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', address: '', is_loyal: false });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    const { data } = await supabase.from('customers').select('*').order('name');
    if (data) setCustomers(data as Customer[]);
    setLoading(false);
  };

  const filtered = customers.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search)
  );

  const handleSave = async () => {
    if (!form.name) {
      toast.error('Nama wajib diisi');
      return;
    }
    const { error } = await supabase.from('customers').insert(form);
    if (error) toast.error(error.message);
    else {
      toast.success('Pelanggan ditambahkan');
      setModalOpen(false);
      setForm({ name: '', phone: '', address: '', is_loyal: false });
      loadCustomers();
    }
  };

  const toggleLoyal = async (c: Customer) => {
    await supabase
      .from('customers')
      .update({ is_loyal: !c.is_loyal })
      .eq('id', c.id);
    loadCustomers();
    toast.success(c.is_loyal ? 'Dihapus dari loyal' : 'Ditandai loyal');
  };

  return (
    <div className="page">
      <div className="page-header customers-header">
        <div>
          <h1 className="page-title">Pelanggan</h1>
          <p className="page-subtitle">Data pelanggan & riwayat pembelian</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={18} /> Tambah
        </Button>
      </div>

      <div className="search-bar glass">
        <Search size={18} />
        <input
          placeholder="Cari nama atau nomor..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="👥" title="Belum ada pelanggan" />
      ) : (
        <div className="customers-grid">
          {filtered.map((c) => (
            <Card key={c.id} className="customer-card" hover padding="md">
              <div className="customer-avatar">
                {c.name.charAt(0).toUpperCase()}
              </div>
              <div className="customer-info">
                <h3>
                  {c.name}
                  {c.is_loyal && (
                    <span className="loyal-badge">
                      <Star size={12} fill="currentColor" /> Loyal
                    </span>
                  )}
                </h3>
                {c.phone && <p>📱 {c.phone}</p>}
                {c.address && <p className="addr">📍 {c.address}</p>}
                <div className="customer-stats">
                  <span>{c.total_orders} order</span>
                  <span>{formatRp(c.total_spent)}</span>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => toggleLoyal(c)}>
                {c.is_loyal ? 'Hapus Loyal' : 'Tandai Loyal'}
              </Button>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Pelanggan">
        <div className="form-group">
          <label className="form-label">Nama</label>
          <input
            className="form-input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Telepon</label>
          <input
            className="form-input"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Alamat</label>
          <textarea
            className="form-input"
            rows={2}
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <Button fullWidth onClick={handleSave}>
          Simpan
        </Button>
      </Modal>
    </div>
  );
}
