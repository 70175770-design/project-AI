import React, { useEffect, useState } from 'react';
import {
  Boxes,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  XCircle,
  Percent,
  Activity,
  ArrowUpRight,
  Zap,
  BarChart3,
  PieChart as PieIcon,
  RefreshCw
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { dashboardApi, productsApi } from '../services/api';
import { DashboardData, Product } from '../types';

// Palette matching user's custom color theme
const COLORS = ['#5B91A3', '#CFEAE0', '#2F4A63', '#7DA7B6', '#A8D5C8', '#426889'];

interface DashboardProps {
  onNavigate: (page: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDashboard = async () => {
    setIsLoading(true);
    try {
      const [statsRes, lowStockRes] = await Promise.all([
        dashboardApi.getStats(),
        productsApi.list({ stock_status: 'low' })
      ]);
      setData(statsRes.data);
      setLowStockProducts(lowStockRes.data.slice(0, 5));
    } catch (err) {
      console.error("Dashboard data load error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-teal-blue">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-teal-blue border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-wider text-mint-green">LOADING OPERATIONS METRICS...</span>
        </div>
      </div>
    );
  }

  const { kpis, charts } = data;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b border-steel-blue/60">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Operations & Inventory Dashboard
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/40">
              LIVE
            </span>
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Complete inventory status, sales revenue, and automated restock indicators
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchDashboard}
            className="p-2 rounded-lg bg-steel-blue/60 hover:bg-steel-blue text-slate-200 hover:text-white border border-teal-blue/30 transition-colors"
            title="Refresh metrics"
          >
            <RefreshCw className="w-4 h-4 text-teal-blue" />
          </button>
          <button
            onClick={() => onNavigate('pos')}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-teal-blue to-steel-blue hover:from-teal-blue/90 hover:to-steel-blue/90 text-mint-green font-bold text-xs shadow-lg shadow-teal-blue/20 transition-all flex items-center gap-2 border border-teal-blue/50"
          >
            <Zap className="w-4 h-4 text-mint-green" />
            <span>Open POS Terminal</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Total Products */}
        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[11px] font-mono uppercase tracking-wider">Total Catalog SKUs</span>
            <Boxes className="w-4 h-4 text-teal-blue" />
          </div>
          <p className="text-2xl font-black text-white mt-2 tracking-tight">
            {kpis.total_products.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-300 mt-1 flex items-center gap-1">
            <span>In Stock:</span>
            <span className="text-mint-green font-mono font-semibold">{kpis.total_inventory_qty.toLocaleString()} units</span>
          </p>
        </div>

        {/* Card 2: Inventory Value */}
        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[11px] font-mono uppercase tracking-wider">Total Inventory Value</span>
            <DollarSign className="w-4 h-4 text-mint-green" />
          </div>
          <p className="text-2xl font-black text-white mt-2 tracking-tight font-mono">
            ${kpis.total_inventory_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-300 mt-1 flex items-center gap-1">
            <span>Retail Valuation:</span>
            <span className="text-mint-green font-mono font-semibold">
              ${kpis.retail_value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>

        {/* Card 3: Today's Sales */}
        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[11px] font-mono uppercase tracking-wider">Today's Sales</span>
            <TrendingUp className="w-4 h-4 text-teal-blue" />
          </div>
          <p className="text-2xl font-black text-white mt-2 tracking-tight font-mono">
            ${kpis.today_sales.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-300 mt-1 flex items-center gap-1">
            <span>30D Rev:</span>
            <span className="text-slate-200 font-mono font-semibold">${kpis.monthly_revenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </p>
        </div>

        {/* Card 4: Gross Profit */}
        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[11px] font-mono uppercase tracking-wider">30-Day Gross Profit</span>
            <Percent className="w-4 h-4 text-mint-green" />
          </div>
          <p className="text-2xl font-black text-mint-green mt-2 tracking-tight font-mono">
            ${kpis.gross_profit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[11px] text-slate-300 mt-1 flex items-center gap-1">
            <span>Margin:</span>
            <span className="text-mint-green font-mono font-bold">{kpis.profit_margin}%</span>
          </p>
        </div>
      </div>

      {/* Low Stock & Out of Stock Alert Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          onClick={() => onNavigate('products')}
          className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between cursor-pointer hover:bg-amber-500/15 transition-colors group"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-300">Low Stock Reorder Alerts</p>
              <p className="text-[11px] text-slate-300">
                <span className="font-mono font-bold text-white">{kpis.low_stock_count}</span> products at or below minimum threshold
              </p>
            </div>
          </div>
          <span className="text-xs text-amber-400 font-semibold group-hover:translate-x-1 transition-transform">
            Review →
          </span>
        </div>

        <div
          onClick={() => onNavigate('products')}
          className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between cursor-pointer hover:bg-red-500/15 transition-colors group"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/20 text-red-400">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-red-300">Out of Stock Warnings</p>
              <p className="text-[11px] text-slate-300">
                <span className="font-mono font-bold text-white">{kpis.out_of_stock_count}</span> items with zero stock remaining
              </p>
            </div>
          </div>
          <span className="text-xs text-red-400 font-semibold group-hover:translate-x-1 transition-transform">
            Order Now →
          </span>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Revenue Trend Area Chart */}
        <div className="lg:col-span-2 card-glow p-5 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-blue" />
                Sales & Revenue Trend
              </h3>
              <p className="text-[11px] text-slate-300">Monthly revenue volume across all automotive categories</p>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-steel-blue/50 text-mint-green border border-teal-blue/30">
              HISTORICAL
            </span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.sales_trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="themeGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#5B91A3" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#2F4A63" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2F4A63" vertical={false} />
                <XAxis dataKey="month" stroke="#5B91A3" fontSize={11} tickLine={false} />
                <YAxis stroke="#5B91A3" fontSize={11} tickLine={false} tickFormatter={(val) => `$${val}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#131B2B', borderColor: '#2F4A63', borderRadius: '8px', fontSize: '11px', color: '#CFEAE0' }}
                  formatter={(val: any) => [`$${val.toLocaleString()}`, 'Revenue']}
                />
                <Area type="monotone" dataKey="revenue" stroke="#CFEAE0" strokeWidth={2.5} fillOpacity={1} fill="url(#themeGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Donut Chart */}
        <div className="card-glow p-5 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <PieIcon className="w-4 h-4 text-teal-blue" />
                Category Distribution
              </h3>
              <p className="text-[11px] text-slate-300">Inventory spread across 5-level hierarchy</p>
            </div>
          </div>

          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.categories}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={75}
                  paddingAngle={4}
                >
                  {charts.categories.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#131B2B', borderColor: '#2F4A63', borderRadius: '8px', fontSize: '11px', color: '#CFEAE0' }}
                  formatter={(val: any, name: any) => [`${val} Products`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-steel-blue/60 text-[10px]">
            {charts.categories.map((cat, i) => (
              <div key={i} className="flex items-center gap-1.5 truncate">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-slate-300 truncate">{cat.name}</span>
                <span className="font-mono text-mint-green ml-auto">{cat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Second Row: Top Selling Products & Velocity Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Selling Products Bar Chart */}
        <div className="lg:col-span-2 card-glow p-5 rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-teal-blue" />
                Top Selling Parts & Accessories
              </h3>
              <p className="text-[11px] text-slate-300">High volume items ranked by units sold</p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs text-teal-blue hover:text-mint-green hover:underline font-medium"
            >
              Export Report →
            </button>
          </div>

          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.top_selling} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2F4A63" vertical={false} />
                <XAxis dataKey="name" stroke="#5B91A3" fontSize={10} angle={-15} textAnchor="end" tickLine={false} />
                <YAxis stroke="#5B91A3" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#131B2B', borderColor: '#2F4A63', borderRadius: '8px', fontSize: '11px', color: '#CFEAE0' }}
                  formatter={(val: any, name: any) => [name === 'revenue' ? `$${val}` : `${val} Units`, name === 'revenue' ? 'Revenue' : 'Units Sold']}
                />
                <Bar dataKey="sold" name="Units Sold" fill="#5B91A3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Velocity Turnover Breakdown */}
        <div className="card-glow p-5 rounded-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-blue" />
                Product Velocity & Turnover
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/40 font-mono">
                TURNOVER
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mb-4">
              Velocity segmentation based on sales frequency to optimize safety buffers:
            </p>

            <div className="space-y-3">
              {charts.velocity.map((v) => {
                const isFast = v.name === 'Fast Moving';
                const isMed = v.name === 'Medium Moving';
                const color = isFast
                  ? 'text-mint-green border-teal-blue/40 bg-teal-blue/20'
                  : isMed
                  ? 'text-teal-blue border-teal-blue/30 bg-steel-blue/30'
                  : 'text-slate-300 border-steel-blue bg-dark-navy/60';
                return (
                  <div key={v.name} className={`p-3 rounded-xl border flex items-center justify-between ${color}`}>
                    <div>
                      <p className="text-xs font-bold">{v.name}</p>
                      <p className="text-[10px] opacity-80">
                        {isFast ? 'High turnover, frequent reorder' : isMed ? 'Stable steady demand' : 'Dormant or high value stock'}
                      </p>
                    </div>
                    <span className="text-lg font-black font-mono">{v.count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => onNavigate('demand-analytics')}
            className="w-full mt-4 py-2 rounded-lg bg-steel-blue hover:bg-steel-blue/80 text-mint-green text-xs font-bold border border-teal-blue/30 transition-all flex items-center justify-center gap-1.5"
          >
            <span>View Full 7/15/30-Day Projections</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
