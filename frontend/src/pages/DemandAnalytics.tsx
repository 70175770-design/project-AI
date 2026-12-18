import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  Package,
  Layers,
  Activity,
  BarChart2,
  Calendar,
  Clock,
  CheckCircle,
  RefreshCw,
  Sliders
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { aiApi } from '../services/api';
import { DemandForecastItem, AnomalyItem } from '../types';

export const DemandAnalytics: React.FC = () => {
  const [forecasts, setForecasts] = useState<DemandForecastItem[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [selectedClusterFilter, setSelectedClusterFilter] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [fRes, aRes] = await Promise.all([
        aiApi.getForecast(),
        aiApi.getAnomalies()
      ]);
      setForecasts(fRes.data);
      setAnomalies(aRes.data);
    } catch (err) {
      console.error("Failed to load demand analytics:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredForecasts = forecasts.filter(f => {
    if (selectedClusterFilter === 'all') return true;
    return f.velocity_cluster === selectedClusterFilter;
  });

  // Top items chart data for 7d vs 15d vs 30d comparison
  const chartData = forecasts.slice(0, 8).map(f => ({
    name: f.product_name.length > 18 ? f.product_name.slice(0, 18) + '...' : f.product_name,
    '7D Demand': Math.round(f.forecast_7d),
    '15D Demand': Math.round(f.forecast_15d),
    '30D Demand': Math.round(f.forecast_30d),
    currentStock: f.current_stock
  }));

  // Reorder urgent items
  const reorderUrgent = forecasts.filter(f => f.suggested_reorder_qty > 0);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-steel-blue/60">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
              <TrendingUp className="w-6 h-6 text-teal-blue" />
              Demand & Restock Analytics
            </h1>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-teal-blue/20 text-mint-green border border-teal-blue/40 font-mono">
              INVENTORY FORECASTING
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Historical run-rate projections, safety stock requirements, and automated replenishment recommendations
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={isLoading}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-steel-blue hover:bg-steel-blue/80 text-mint-green border border-teal-blue/30 text-xs font-semibold transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {/* Analytics KPI Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[10px] font-mono uppercase tracking-wider">Forecasting Model</span>
            <Activity className="w-4 h-4 text-teal-blue" />
          </div>
          <p className="text-base font-bold text-white mt-1">90-Day Trend Rate</p>
          <p className="text-[11px] text-mint-green font-mono mt-0.5">Moving Average Velocity</p>
        </div>

        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[10px] font-mono uppercase tracking-wider">Velocity Groups</span>
            <Layers className="w-4 h-4 text-teal-blue" />
          </div>
          <p className="text-base font-bold text-white mt-1">Fast / Med / Slow</p>
          <p className="text-[11px] text-mint-green font-mono mt-0.5">3 Turnover Categories</p>
        </div>

        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[10px] font-mono uppercase tracking-wider">Recommended Reorders</span>
            <Package className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl font-bold text-amber-300 mt-1 font-mono">{reorderUrgent.length} SKUs</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Lead-Time & Buffer Optimized</p>
        </div>

        <div className="card-glow p-4 rounded-xl">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[10px] font-mono uppercase tracking-wider">Demand Variance Flags</span>
            <AlertTriangle className="w-4 h-4 text-teal-blue" />
          </div>
          <p className="text-xl font-bold text-mint-green mt-1 font-mono">{anomalies.length} Volume Spikes</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Statistical Variance</p>
        </div>
      </div>

      {/* Main Demand Forecast Chart */}
      <div className="card-glow p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-white flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-teal-blue" />
              Multi-Horizon Demand Projections: Next 7, 15, and 30 Days
            </h3>
            <p className="text-xs text-slate-300">Projected unit consumption across forward-looking business horizons</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="flex items-center gap-1.5 text-teal-blue">
              <span className="w-3 h-3 rounded bg-teal-blue" /> 7D Demand
            </span>
            <span className="flex items-center gap-1.5 text-steel-blue">
              <span className="w-3 h-3 rounded bg-steel-blue" /> 15D Demand
            </span>
            <span className="flex items-center gap-1.5 text-mint-green">
              <span className="w-3 h-3 rounded bg-mint-green" /> 30D Demand
            </span>
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 20, right: 20, left: -20, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2F4A63" vertical={false} />
              <XAxis dataKey="name" stroke="#5B91A3" fontSize={10} angle={-15} textAnchor="end" tickLine={false} />
              <YAxis stroke="#5B91A3" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#131B2B', borderColor: '#2F4A63', borderRadius: '8px', fontSize: '11px', color: '#CFEAE0' }}
                formatter={(val: any, name: any) => [`${val} Units`, name]}
              />
              <Bar dataKey="7D Demand" fill="#5B91A3" radius={[3, 3, 0, 0]} />
              <Bar dataKey="15D Demand" fill="#2F4A63" radius={[3, 3, 0, 0]} />
              <Bar dataKey="30D Demand" fill="#CFEAE0" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Inventory Restock Ledger Table */}
      <div className="card-glow rounded-xl overflow-hidden space-y-4 p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <Package className="w-4 h-4 text-teal-blue" />
              Automated Restock & Replenishment Matrix
            </h3>
            <p className="text-[11px] text-slate-300">
              Formula: Reorder Qty = (Avg Daily × Lead Time) + Safety Stock - Current Stock - Pending POs
            </p>
          </div>

          <div className="flex items-center gap-1 text-xs">
            <span className="text-slate-400 font-mono text-[11px] mr-1">Turnover Speed:</span>
            {['all', 'Fast Moving', 'Medium Moving', 'Slow Moving'].map((c) => (
              <button
                key={c}
                onClick={() => setSelectedClusterFilter(c)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
                  selectedClusterFilter === c
                    ? 'bg-teal-blue/30 text-mint-green border border-teal-blue/50'
                    : 'text-slate-400 hover:text-white bg-dark-navy border border-steel-blue'
                }`}
              >
                {c === 'all' ? 'All Speed Groups' : c}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-steel-blue bg-dark-navy text-slate-300 font-mono text-[11px]">
                <th className="p-3">Product Name & Part #</th>
                <th className="p-3 text-center">Velocity</th>
                <th className="p-3 text-right">In Stock</th>
                <th className="p-3 text-right">Daily Run-Rate</th>
                <th className="p-3 text-right">7D / 15D / 30D Forecast</th>
                <th className="p-3 text-center">Depletion Time</th>
                <th className="p-3 text-right">Suggested Reorder</th>
                <th className="p-3 text-center">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel-blue/40 font-mono">
              {filteredForecasts.map((f) => {
                const isFast = f.velocity_cluster === 'Fast Moving';
                const isSlow = f.velocity_cluster === 'Slow Moving';
                const clusterBadge = isFast
                  ? 'bg-teal-blue/20 text-mint-green border-teal-blue/40'
                  : isSlow
                  ? 'bg-steel-blue/20 text-slate-300 border-steel-blue/40'
                  : 'bg-teal-blue/10 text-teal-blue border-teal-blue/30';

                const daysLeft = f.days_of_stock_remaining;
                const isUrgent = daysLeft < 14;

                return (
                  <tr key={f.product_id} className="hover:bg-steel-blue/20 text-xs">
                    <td className="p-3 font-sans">
                      <p className="font-bold text-white">{f.product_name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{f.part_number} • {f.category}</p>
                    </td>

                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${clusterBadge}`}>
                        {f.velocity_cluster}
                      </span>
                    </td>

                    <td className="p-3 text-right text-white font-bold">
                      {f.current_stock}
                    </td>

                    <td className="p-3 text-right text-slate-300">
                      {f.avg_daily_sales.toFixed(1)} / day
                    </td>

                    <td className="p-3 text-right text-mint-green font-semibold">
                      {Math.round(f.forecast_7d)} / {Math.round(f.forecast_15d)} / {Math.round(f.forecast_30d)}
                    </td>

                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isUrgent ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'text-slate-300'
                      }`}>
                        {daysLeft >= 365 ? '> 1 Year' : `${daysLeft} days`}
                      </span>
                    </td>

                    <td className="p-3 text-right">
                      {f.suggested_reorder_qty > 0 ? (
                        <span className="px-2 py-0.5 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/40 font-bold">
                          +{f.suggested_reorder_qty} units
                        </span>
                      ) : (
                        <span className="text-slate-500">Sufficient</span>
                      )}
                    </td>

                    <td className="p-3 text-center text-slate-300">
                      {Math.round(f.confidence_score * 100)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Demand Variance & Volume Spikes Section */}
      <div className="card-glow p-5 rounded-xl space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-teal-blue" />
              Sales Volume Deviations & Unusual Spikes
            </h3>
            <p className="text-[11px] text-slate-300">
              Significant historical fluctuations detected outside normal expected range
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/40">
            AUDIT LOG
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-steel-blue bg-dark-navy text-slate-300 font-mono text-[11px]">
                <th className="p-3">Event Date</th>
                <th className="p-3">Product Name</th>
                <th className="p-3 text-center">Volume Sold</th>
                <th className="p-3">Expected Range</th>
                <th className="p-3 text-center">Deviation</th>
                <th className="p-3">Classification</th>
                <th className="p-3 text-center">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel-blue/40 font-mono text-[11px]">
              {anomalies.map((a, i) => (
                <tr key={i} className="hover:bg-steel-blue/20">
                  <td className="p-3 text-slate-400">{a.date}</td>
                  <td className="p-3 font-sans font-bold text-white">{a.product_name}</td>
                  <td className="p-3 text-center font-bold text-mint-green">{a.quantity_sold} units</td>
                  <td className="p-3 text-slate-300">{a.expected_range}</td>
                  <td className="p-3 text-center text-amber-300 font-bold">{a.deviation_score}σ</td>
                  <td className="p-3 font-sans text-slate-200">
                    <span className="px-2 py-0.5 rounded bg-dark-navy border border-steel-blue">
                      {a.anomaly_type}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      a.alert_level === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/30' : 'bg-teal-blue/20 text-mint-green border border-teal-blue/30'
                    }`}>
                      {a.alert_level}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
