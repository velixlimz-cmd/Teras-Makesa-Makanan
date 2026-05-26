import { useEffect, useState } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Star,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { supabase } from '../lib/supabase';
import { formatRp } from '../lib/utils';
import { StatCard } from '../components/ui/Card';
import { Card } from '../components/ui/Card';
import { SkeletonTable } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import type { Transaction } from '../types/database';
import './DashboardPage.css';

export function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    dailySales: 0,
    totalOrders: 0,
    totalRevenue: 0,
    topProduct: '-',
  });
  const [chartData, setChartData] = useState<{ name: string; total: number }[]>([]);
  const [recentTx, setRecentTx] = useState<Transaction[]>([]);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: transactions } = await supabase
      .from('transactions')
      .select('*, transaction_items(*)')
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false });

    const { data: allTx } = await supabase
      .from('transactions')
      .select('total, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    const txList = (transactions || []) as Transaction[];
    const dailySales = txList.reduce((s, t) => s + Number(t.total), 0);

    const { count: orderCount } = await supabase
      .from('online_orders')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', today.toISOString());

    const { data: allTime } = await supabase.from('transactions').select('total');
    const totalRevenue = (allTime || []).reduce((s, t) => s + Number(t.total), 0);

    const itemCounts: Record<string, number> = {};
    txList.forEach((t) => {
      t.transaction_items?.forEach((item) => {
        itemCounts[item.product_name] = (itemCounts[item.product_name] || 0) + item.quantity;
      });
    });
    const topProduct =
      Object.entries(itemCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '-';

    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const chart = last7.map((date) => {
      const dayTotal = (allTx || [])
        .filter((t) => t.created_at.startsWith(date))
        .reduce((s, t) => s + Number(t.total), 0);
      return {
        name: new Date(date).toLocaleDateString('id-ID', { weekday: 'short' }),
        total: dayTotal,
      };
    });

    setStats({
      dailySales,
      totalOrders: orderCount || txList.length,
      totalRevenue,
      topProduct,
    });
    setChartData(chart);
    setRecentTx(txList.slice(0, 8));
    setLoading(false);
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Ringkasan penjualan hari ini</p>
      </div>

      <div className="grid-4">
        <StatCard
          label="Penjualan Hari Ini"
          value={formatRp(stats.dailySales)}
          icon={<DollarSign size={22} />}
          accent="yellow"
        />
        <StatCard
          label="Total Order"
          value={stats.totalOrders}
          icon={<ShoppingBag size={22} />}
          accent="red"
        />
        <StatCard
          label="Total Pemasukan"
          value={formatRp(stats.totalRevenue)}
          icon={<TrendingUp size={22} />}
          accent="green"
        />
        <StatCard
          label="Produk Terlaris"
          value={stats.topProduct}
          icon={<Star size={22} />}
          accent="yellow"
        />
      </div>

      <div className="dashboard-grid">
        <Card className="chart-card" padding="lg">
          <h3 className="card-heading">Grafik Penjualan (7 Hari)</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="goldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#fbbf24" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="name" stroke="#737373" fontSize={12} />
                <YAxis stroke="#737373" fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  contentStyle={{
                    background: '#171717',
                    border: '1px solid rgba(251,191,36,0.2)',
                    borderRadius: 12,
                  }}
                  formatter={(v) => [formatRp(Number(v) || 0), 'Total']}
                />
                <Area
                  type="monotone"
                  dataKey="total"
                  stroke="#fbbf24"
                  strokeWidth={2}
                  fill="url(#goldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padding="lg">
          <h3 className="card-heading">Transaksi Terbaru</h3>
          {loading ? (
            <SkeletonTable rows={5} />
          ) : recentTx.length === 0 ? (
            <EmptyState title="Belum ada transaksi" description="Transaksi POS akan muncul di sini" />
          ) : (
            <div className="tx-list">
              {recentTx.map((t) => (
                <div key={t.id} className="tx-item">
                  <div>
                    <div className="tx-number">{t.transaction_number}</div>
                    <div className="tx-date">
                      {new Date(t.created_at).toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div className="tx-right">
                    <span className={`badge badge-${t.payment_method === 'cash' ? 'yellow' : 'red'}`}>
                      {t.payment_method}
                    </span>
                    <strong>{formatRp(t.total)}</strong>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
