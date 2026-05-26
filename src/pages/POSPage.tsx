import { useEffect, useState } from 'react';
import { Minus, Plus, Trash2, Printer, CreditCard, Banknote, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { useCartStore } from '../stores/cartStore';
import { useAuth } from '../contexts/AuthContext';
import { formatRp, generateNumber, getEffectivePrice } from '../lib/utils';
import type { Product, PaymentMethod, StoreSettings } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { Receipt } from '../components/pos/Receipt';
import { EmptyState } from '../components/ui/EmptyState';
import './POSPage.css';

const paymentMethods: { id: PaymentMethod; label: string; icon: React.ReactNode }[] = [
  { id: 'cash', label: 'Cash', icon: <Banknote size={18} /> },
  { id: 'transfer', label: 'Transfer', icon: <CreditCard size={18} /> },
  { id: 'qris', label: 'QRIS', icon: <QrCode size={18} /> },
];

export function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [store, setStore] = useState<StoreSettings | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [receiptModal, setReceiptModal] = useState(false);
  const [lastReceipt, setLastReceipt] = useState<{
    number: string;
    items: typeof cartItems;
    subtotal: number;
    total: number;
    method: PaymentMethod;
    notes: string;
  } | null>(null);

  const { user } = useAuth();
  const cart = useCartStore();
  const cartItems = cart.items;

  useEffect(() => {
    loadProducts();
    loadStore();
  }, []);

  const loadProducts = async () => {
    const { data } = await supabase
      .from('products')
      .select('*')
      .eq('is_available', true)
      .gt('stock', 0)
      .order('name');
    if (data) setProducts(data as Product[]);
  };

  const loadStore = async () => {
    const { data } = await supabase.from('store_settings').select('*').limit(1).single();
    if (data) setStore(data as StoreSettings);
  };

  const filteredProducts = products;

  const handleCheckout = async () => {
    if (cartItems.length === 0) {
      toast.error('Keranjang kosong');
      return;
    }
    setCheckoutLoading(true);
    const txNumber = generateNumber('TX');
    const subtotal = cart.getSubtotal();
    const total = cart.getTotal();

    const { data: tx, error } = await supabase
      .from('transactions')
      .insert({
        transaction_number: txNumber,
        cashier_id: user?.id,
        payment_method: cart.paymentMethod,
        subtotal,
        discount: 0,
        total,
        notes: cart.notes,
      })
      .select()
      .single();

    if (error || !tx) {
      toast.error(error?.message || 'Gagal checkout');
      setCheckoutLoading(false);
      return;
    }

    const items = cartItems.map((item) => ({
      transaction_id: tx.id,
      product_id: item.product.id,
      product_name: item.product.name,
      quantity: item.quantity,
      unit_price: getEffectivePrice(item.product),
      discount_percent: item.product.discount_percent,
      notes: item.notes,
      subtotal: getEffectivePrice(item.product) * item.quantity,
    }));

    await supabase.from('transaction_items').insert(items);

    for (const item of cartItems) {
      await supabase
        .from('products')
        .update({ stock: item.product.stock - item.quantity })
        .eq('id', item.product.id);

      if (item.product.stock - item.quantity <= 0) {
        await supabase
          .from('products')
          .update({ is_available: false })
          .eq('id', item.product.id);
        await supabase.from('notifications').insert({
          type: 'stok_habis',
          title: 'Stok Habis',
          message: `${item.product.name} stok habis`,
        });
      }
    }

    setLastReceipt({
      number: txNumber,
      items: [...cartItems],
      subtotal,
      total,
      method: cart.paymentMethod,
      notes: cart.notes,
    });

    cart.clearCart();
    setReceiptModal(true);
    toast.success('Transaksi berhasil!');
    loadProducts();
    setCheckoutLoading(false);
  };

  const printReceipt = () => window.print();

  return (
    <div className="page pos-page">
      <div className="page-header">
        <h1 className="page-title">Kasir / POS</h1>
        <p className="page-subtitle">Point of Sale — Offline & Online</p>
      </div>

      <div className="pos-layout">
        <div className="pos-products">
          <div className="pos-product-grid">
            {filteredProducts.map((p) => (
              <button
                key={p.id}
                type="button"
                className="pos-product-btn glass"
                onClick={() => cart.addItem(p)}
              >
                {p.image_url ? (
                  <img src={p.image_url} alt="" />
                ) : (
                  <span className="pos-emoji">🍜</span>
                )}
                <span className="pos-name">{p.name}</span>
                <span className="pos-price">{formatRp(getEffectivePrice(p))}</span>
              </button>
            ))}
          </div>
          {filteredProducts.length === 0 && (
            <EmptyState title="Tidak ada produk tersedia" description="Stok habis atau belum ditambahkan" />
          )}
        </div>

        <Card className="pos-cart" padding="md">
          <h3>Keranjang ({cart.getItemCount()})</h3>

          <div className="cart-items">
            {cartItems.length === 0 ? (
              <p className="cart-empty">Keranjang kosong</p>
            ) : (
              cartItems.map((item) => (
                <div key={item.product.id} className="cart-item">
                  <div className="cart-item-info">
                    <strong>{item.product.name}</strong>
                    <input
                      className="cart-note"
                      placeholder="Catatan..."
                      value={item.notes || ''}
                      onChange={(e) => cart.updateNotes(item.product.id, e.target.value)}
                    />
                  </div>
                  <div className="cart-item-controls">
                    <button type="button" onClick={() => cart.updateQuantity(item.product.id, item.quantity - 1)}>
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button type="button" onClick={() => cart.updateQuantity(item.product.id, item.quantity + 1)}>
                      <Plus size={14} />
                    </button>
                    <button type="button" className="remove" onClick={() => cart.removeItem(item.product.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="cart-item-total">
                    {formatRp(getEffectivePrice(item.product) * item.quantity)}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="payment-methods">
            {paymentMethods.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`pay-btn ${cart.paymentMethod === m.id ? 'active' : ''}`}
                onClick={() => cart.setPaymentMethod(m.id)}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          <textarea
            className="form-input"
            placeholder="Catatan pesanan..."
            rows={2}
            value={cart.notes}
            onChange={(e) => cart.setOrderNotes(e.target.value)}
          />

          <div className="cart-summary">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatRp(cart.getSubtotal())}</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatRp(cart.getTotal())}</span>
            </div>
          </div>

          <Button fullWidth size="lg" loading={checkoutLoading} onClick={handleCheckout}>
            Bayar & Cetak Struk
          </Button>
        </Card>
      </div>

      <Modal open={receiptModal} onClose={() => setReceiptModal(false)} title="Struk / Invoice" size="sm">
        {lastReceipt && (
          <>
            <Receipt
              storeName={store?.store_name || 'Toko'}
              transactionNumber={lastReceipt.number}
              items={lastReceipt.items}
              subtotal={lastReceipt.subtotal}
              total={lastReceipt.total}
              paymentMethod={lastReceipt.method}
              notes={lastReceipt.notes}
            />
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <Button fullWidth onClick={printReceipt}>
                <Printer size={18} /> Cetak
              </Button>
              <Button variant="ghost" fullWidth onClick={() => setReceiptModal(false)}>
                Tutup
              </Button>
            </div>
          </>
        )}
      </Modal>

      <div style={{ display: 'none' }}>
        {lastReceipt && (
          <Receipt
            storeName={store?.store_name || 'Toko'}
            transactionNumber={lastReceipt.number}
            items={lastReceipt.items}
            subtotal={lastReceipt.subtotal}
            total={lastReceipt.total}
            paymentMethod={lastReceipt.method}
            notes={lastReceipt.notes}
          />
        )}
      </div>
    </div>
  );
}
