import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatRp } from './utils';
import type { Transaction } from '../types/database';

export function exportTransactionsPDF(
  transactions: Transaction[],
  title: string,
  storeName: string
) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(storeName, 14, 20);
  doc.setFontSize(12);
  doc.setTextColor(100);
  doc.text(title, 14, 28);
  doc.setTextColor(0);

  autoTable(doc, {
    startY: 35,
    head: [['No', 'Tanggal', 'Metode', 'Total']],
    body: transactions.map((t, i) => [
      i + 1,
      new Date(t.created_at).toLocaleString('id-ID'),
      t.payment_method.toUpperCase(),
      formatRp(t.total),
    ]),
  });

  const total = transactions.reduce((s, t) => s + Number(t.total), 0);
  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 35;
  doc.setFontSize(11);
  doc.text(`Total: ${formatRp(total)}`, 14, finalY + 10);
  doc.save(`laporan-${Date.now()}.pdf`);
}

export function exportTransactionsExcel(transactions: Transaction[], sheetName: string) {
  const rows = transactions.map((t) => ({
    'No Transaksi': t.transaction_number,
    Tanggal: new Date(t.created_at).toLocaleString('id-ID'),
    Metode: t.payment_method,
    Subtotal: t.subtotal,
    Diskon: t.discount,
    Total: t.total,
    Catatan: t.notes || '',
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `laporan-${Date.now()}.xlsx`);
}
