import { formatRp } from '../../lib/utils';
import './Receipt.css';
import type { CartItem, PaymentMethod } from '../../types/database';

interface ReceiptProps {
  storeName: string;
  transactionNumber: string;
  items: CartItem[];
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  date?: Date;
}

export function Receipt({
  storeName,
  transactionNumber,
  items,
  subtotal,
  total,
  paymentMethod,
  notes,
  date = new Date(),
}: ReceiptProps) {
  return (
    <div id="receipt-print" className="receipt">
      <div className="receipt-header">
        <h2>{storeName}</h2>
        <p>{transactionNumber}</p>
        <p>{date.toLocaleString('id-ID')}</p>
      </div>
      <hr />
      <div className="receipt-items">
        {items.map((item) => (
          <div key={item.product.id} className="receipt-row">
            <div>
              <div>{item.product.name}</div>
              {item.notes && <small>Cat: {item.notes}</small>}
              <small>
                {item.quantity} x {formatRp(item.product.price)}
              </small>
            </div>
            <div>
              {formatRp(
                item.product.price *
                  (1 - (item.product.discount_percent || 0) / 100) *
                  item.quantity
              )}
            </div>
          </div>
        ))}
      </div>
      <hr />
      <div className="receipt-total">
        <div>Subtotal</div>
        <div>{formatRp(subtotal)}</div>
      </div>
      <div className="receipt-total grand">
        <div>TOTAL</div>
        <div>{formatRp(total)}</div>
      </div>
      <p className="receipt-pay">Bayar: {paymentMethod.toUpperCase()}</p>
      {notes && <p className="receipt-notes">Catatan: {notes}</p>}
      <p className="receipt-thanks">Terima kasih! 🙏</p>
    </div>
  );
}
