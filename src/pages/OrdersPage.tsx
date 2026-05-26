import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { formatRp, generateNumber } from '../lib/utils';
import type { OnlineOrder, OrderStatus } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { SkeletonTable } from '../components/ui/Skeleton';
import './OrdersPage.css';

const statuses: { value: OrderStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'diproses', label: 'Diproses' },
  { value: 'dikirim', label: 'Dikirim' },
  { value: 'selesai', label: 'Selesai' },
];

export function OrdersPage() {
  const [orders, setOrders] = useState<OnlineOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    customer_name: '',
    customer_phone: '',
    address: '',
    notes: '',
    items: [{ product_name: '', quantity: 1, unit_price: 0 }],
  });

  useEffect(() => {
    loadOrders();
    const channel = supabase
      .channel('orders')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'online_orders' }, loadOrders)
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadOrders = async () => {
    const { data } = await supabase
      .from('online_orders')
      .select('*, online_order_items(*)')
      .order('created_at', { ascending: false });
    if (data) setOrders(data as OnlineOrder[]);
    setLoading(false);
  };

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  const updateStatus = async (id: string, status: OrderStatus) => {
    const { error } = await supabase
      .from('online_orders')
      .update({ status })
      .eq('id', id);
    if (error) toast.error(error.message);
    else {
      toast.success('Status diperbarui');
      loadOrders();
    }
  };

  const createOrder = async () => {
    if (!form.customer_name || !form.customer_phone || !form.address) {
      toast.error('Lengkapi data pelanggan');
      return;
    }
    const validItems = form.items.filter((i) => i.product_name && i.unit_price > 0);
    if (validItems.length === 0) {
      toast.error('Tambahkan minimal 1 item');
      return;
    }

    const subtotal = validItems.reduce((s, i) => s + i.unit_price * i.quantity, 0);
    const orderNumber = generateNumber('ORD');

    const { data: order, error } = await supabase
      .from('online_orders')
      .insert({
        order_number: orderNumber,
        customer_name: form.customer_name,
        customer_phone: form.customer_phone,
        address: form.address,
        notes: form.notes,
        status: 'pending',
        subtotal,
        total: subtotal,
      })
      .select()
      .single();

    if (error || !order) {
      toast.error(error?.message || 'Gagal');
      return;
    }

    await supabase.from('online_order_items').insert(
      validItems.map((i) => ({
        order_id: order.id,
        product_name: i.product_name,
        quantity: i.quantity,
        unit_price: i.unit_price,
        subtotal: i.unit_price * i.quantity,
      }))
    );

    await supabase.from('notifications').insert({
      type: 'order_baru',
      title: 'Order Baru',
      message: `Order ${orderNumber} dari ${form.customer_name}`,
      reference_id: order.id,
    });

    toast.success('Order dibuat');
    setModalOpen(false);
    setForm({
      customer_name: '',
      customer_phone: '',
      address: '',
      notes: '',
      items: [{ product_name: '', quantity: 1, unit_price: 0 }],
    });
    loadOrders();
  };

  return (
    <div className="page">
      <div className="page-header orders-header">
        <div>
          <h1 className="page-title">Order Online</h1>
          <p className="page-subtitle">Kelola pesanan delivery & pickup</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>+ Order Baru</Button>
      </div>

      <div className="status-filters">
        <button
          type="button"
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          Semua
        </button>
        {statuses.map((s) => (
          <button
            key={s.value}
            type="button"
            className={`status-${s.value} ${filter === s.value ? 'active' : ''}`}
            onClick={() => setFilter(s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState icon="📦" title="Belum ada order" description="Order online akan muncul di sini" />
      ) : (
        <div className="orders-list">
          {filtered.map((o) => (
            <Card key={o.id} className="order-card" padding="md">
              <div className="order-top">
                <div>
                  <span className="order-num">{o.order_number}</span>
                  <h3>{o.customer_name}</h3>
                  <p className="order-contact">📱 {o.customer_phone}</p>
                  <p className="order-addr">📍 {o.address}</p>
                  {o.notes && <p className="order-notes">💬 {o.notes}</p>}
                </div>
                <div className="order-side">
                  <span className={`badge status-badge-${o.status}`}>{o.status}</span>
                  <strong className="order-total">{formatRp(o.total)}</strong>
                  <span className="order-date">
                    {new Date(o.created_at).toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
              <div className="order-items-preview">
                {o.online_order_items?.map((item) => (
                  <span key={item.id}>
                    {item.product_name} x{item.quantity}
                  </span>
                ))}
              </div>
              <div className="order-actions">
                {statuses.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    className={o.status === s.value ? 'active' : ''}
                    onClick={() => updateStatus(o.id, s.value)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Order Online Baru" size="lg">
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Nama Pelanggan</label>
            <input
              className="form-input"
              value={form.customer_name}
              onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">WhatsApp</label>
            <input
              className="form-input"
              value={form.customer_phone}
              onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
            />
          </div>
          <div className="form-group full">
            <label className="form-label">Alamat</label>
            <textarea
              className="form-input"
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="form-group full">
            <label className="form-label">Catatan</label>
            <input
              className="form-input"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>
        </div>
        {form.items.map((item, idx) => (
          <div key={idx} className="order-item-row">
            <input
              className="form-input"
              placeholder="Nama menu"
              value={item.product_name}
              onChange={(e) => {
                const items = [...form.items];
                items[idx].product_name = e.target.value;
                setForm({ ...form, items });
              }}
            />
            <input
              className="form-input"
              type="number"
              placeholder="Qty"
              value={item.quantity}
              onChange={(e) => {
                const items = [...form.items];
                items[idx].quantity = Number(e.target.value);
                setForm({ ...form, items });
              }}
            />
            <input
              className="form-input"
              type="number"
              placeholder="Harga"
              value={item.unit_price || ''}
              onChange={(e) => {
                const items = [...form.items];
                items[idx].unit_price = Number(e.target.value);
                setForm({ ...form, items });
              }}
            />
          </div>
        ))}
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setForm({
              ...form,
              items: [...form.items, { product_name: '', quantity: 1, unit_price: 0 }],
            })
          }
        >
          + Item
        </Button>
        <Button fullWidth onClick={createOrder} style={{ marginTop: 16 }}>
          Simpan Order
        </Button>
      </Modal>
    </div>
  );
}
