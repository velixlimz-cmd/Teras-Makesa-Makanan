import { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../lib/supabase';
import { formatRp, getDateRange } from '../lib/utils';
import { exportTransactionsPDF, exportTransactionsExcel } from '../lib/export';
import type { Transaction } from '../types/database';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/Card';
import { SkeletonTable } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import './ReportsPage.css';

type Period = 'daily' | 'weekly' | 'monthly';

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>('daily');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [storeName, setStoreName] = useState('Kasir Makanan');

  useEffect(() => {
    loadReport();
  }, [period]);

  const loadReport = async () => {
    setLoading(true);
    const { start, end } = getDateRange(period);

    const { data: store } = await supabase.from('store_settings').select('store_name').limit(1).single();
    if (store) setStoreName(store.store_name);

    const { data } = await supabase
      .from('transactions')
      .select('*')
      .gte('created_at', start)
      .lte('created_at', end)
      .order('created_at', { ascending: false });

    if (data) setTransactions(data as Transaction[]);
    setLoading(false);
  };

  const total = transactions.reduce((s, t) => s + Number(t.total), 0);
  const periodLabel = { daily: 'Harian', weekly: 'Mingguan', monthly: 'Bulanan' }[period];

  const handleExportPDF = () => {
    if (transactions.length === 0) {
      toast.error('Tidak ada data');
      return;
    }
    exportTransactionsPDF(transactions, `Laporan ${periodLabel}`, storeName);
    toast.success('PDF diunduh');
  };

  const handleExportExcel = () => {
    if (transactions.length === 0) {
      toast.error('Tidak ada data');
      return;
    }
    exportTransactionsExcel(transactions, periodLabel);
    toast.success('Excel diunduh');
  };

  return (
    <div className="page">
      <div className="page-header reports-header">
        <div>
          <h1 className="page-title">Laporan</h1>
          <p className="page-subtitle">Laporan penjualan & export data</p>
        </div>
        <div className="export-btns">
          <Button variant="secondary" size="sm" onClick={handleExportPDF}>
            <FileDown size={16} /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <FileSpreadsheet size={16} /> Excel
          </Button>
        </div>
      </div>

      <div className="period-tabs">
        {(['daily', 'weekly', 'monthly'] as Period[]).map((p) => (
          <button
            key={p}
            type="button"
            className={period === p ? 'active' : ''}
            onClick={() => setPeriod(p)}
          >
            {p === 'daily' ? 'Harian' : p === 'weekly' ? 'Mingguan' : 'Bulanan'}
          </button>
        ))}
      </div>

      <div className="grid-3" style={{ marginBottom: 24 }}>
        <StatCard label="Total Transaksi" value={transactions.length} accent="yellow" />
        <StatCard label={`Pendapatan ${periodLabel}`} value={formatRp(total)} accent="red" />
        <StatCard
          label="Rata-rata"
          value={formatRp(transactions.length ? total / transactions.length : 0)}
          accent="green"
        />
      </div>

      <Card padding="lg">
        <h3 className="card-heading">Detail Transaksi — {periodLabel}</h3>
        {loading ? (
          <SkeletonTable rows={8} />
        ) : transactions.length === 0 ? (
          <EmptyState title="Tidak ada transaksi" description={`Belum ada data periode ${periodLabel.toLowerCase()}`} />
        ) : (
          <div className="report-table">
            <div className="report-row header">
              <span>No</span>
              <span>Tanggal</span>
              <span>Metode</span>
              <span>Total</span>
            </div>
            {transactions.map((t) => (
              <div key={t.id} className="report-row">
                <span>{t.transaction_number}</span>
                <span>{new Date(t.created_at).toLocaleString('id-ID')}</span>
                <span className={`badge badge-${t.payment_method === 'cash' ? 'yellow' : 'red'}`}>
                  {t.payment_method}
                </span>
                <span className="amount">{formatRp(t.total)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
