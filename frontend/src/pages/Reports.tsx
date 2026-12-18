import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  FileText,
  Boxes,
  TrendingUp,
  Percent,
  Truck,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { reportsApi } from '../services/api';

interface ReportCardItem {
  id: string;
  title: string;
  description: string;
  icon: any;
  badge: string;
  badgeStyle: string;
}

export const Reports: React.FC = () => {
  const [downloading, setDownloading] = useState<string | null>(null);

  const reportTypes: ReportCardItem[] = [
    {
      id: 'inventory',
      title: 'Inventory Valuation Report',
      description: 'Comprehensive audit of all parts, stock quantities, purchase costs, selling prices, and total inventory tied valuation.',
      icon: Boxes,
      badge: 'FINANCIAL & STOCK',
      badgeStyle: 'bg-teal-blue/20 text-mint-green border-teal-blue/40'
    },
    {
      id: 'low_stock',
      title: 'Low Stock & Restock Alert Report',
      description: 'Deficit analysis for products at or below minimum reorder thresholds with associated suppliers and shelf bins.',
      icon: AlertTriangle,
      badge: 'URGENT ACTION',
      badgeStyle: 'bg-amber-500/10 text-amber-400 border-amber-500/20'
    },
    {
      id: 'sales',
      title: 'Sales Register & Transaction Report',
      description: 'Chronological sales register with invoice numbers, customer names, payment methods, tax, discounts, and totals.',
      icon: TrendingUp,
      badge: 'REVENUE AUDIT',
      badgeStyle: 'bg-teal-blue/20 text-mint-green border-teal-blue/40'
    },
    {
      id: 'profit',
      title: 'Gross Profit & Margin Analysis',
      description: 'Transaction-by-transaction profit margins calculating exact variance between selling prices and original purchase costs.',
      icon: Percent,
      badge: 'PROFITABILITY',
      badgeStyle: 'bg-steel-blue/30 text-slate-200 border-steel-blue'
    },
    {
      id: 'ai_forecast',
      title: 'Demand Forecast & Velocity Report',
      description: 'Multi-horizon 7/15/30-day demand projections, velocity turnover classification, and recommended reorders.',
      icon: TrendingUp,
      badge: 'FORECASTING',
      badgeStyle: 'bg-teal-blue/20 text-mint-green border-teal-blue/40'
    },
    {
      id: 'purchases',
      title: 'Purchase Orders & Restock Report',
      description: 'Procurement status, ordered quantities, supplier shipment receipts, and vendor financial totals.',
      icon: Truck,
      badge: 'PROCUREMENT',
      badgeStyle: 'bg-steel-blue/30 text-slate-200 border-steel-blue'
    },
    {
      id: 'suppliers',
      title: 'Supplier Performance & Directory',
      description: 'Supplier directory with contact info, performance ratings, payment terms, and supplied product lines.',
      icon: Truck,
      badge: 'VENDORS',
      badgeStyle: 'bg-steel-blue/30 text-slate-300 border-steel-blue'
    },
    {
      id: 'performance',
      title: 'Product Catalog Performance Report',
      description: 'Overview of warranty records, product conditions, OEM cross-references, and shelf bin mappings.',
      icon: Boxes,
      badge: 'CATALOG',
      badgeStyle: 'bg-teal-blue/20 text-mint-green border-teal-blue/40'
    }
  ];

  const handleDownload = (type: string, format: 'excel' | 'pdf') => {
    setDownloading(`${type}-${format}`);
    const url = format === 'excel'
      ? reportsApi.downloadExcelUrl(type)
      : reportsApi.downloadPdfUrl(type);

    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(() => {
      setDownloading(null);
    }, 1500);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-steel-blue/60">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <FileSpreadsheet className="w-6 h-6 text-teal-blue" />
            Executive Reports & Document Exports
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Generate and export production-ready Excel (.xlsx) spreadsheets and formatted PDF reports
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-300 font-mono flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-steel-blue/30 border border-teal-blue/30">
            <CheckCircle className="w-4 h-4 text-mint-green" />
            <span>OpenPyXL & ReportLab Ready</span>
          </span>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportTypes.map((rep) => {
          const Icon = rep.icon;
          const isDownloadingExcel = downloading === `${rep.id}-excel`;
          const isDownloadingPdf = downloading === `${rep.id}-pdf`;

          return (
            <div key={rep.id} className="card-glow p-5 rounded-xl flex flex-col justify-between group">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-dark-navy border border-steel-blue text-teal-blue group-hover:border-teal-blue/50 transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white group-hover:text-mint-green transition-colors">
                        {rep.title}
                      </h3>
                      <span className={`text-[10px] font-mono font-bold px-2 py-0.2 rounded border ${rep.badgeStyle} inline-block mt-0.5`}>
                        {rep.badge}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-300 mt-3 leading-relaxed">
                  {rep.description}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 pt-3 border-t border-steel-blue/60 flex items-center gap-2">
                {/* Excel Button */}
                <button
                  onClick={() => handleDownload(rep.id, 'excel')}
                  disabled={isDownloadingExcel}
                  className="flex-1 py-2 px-3 rounded-lg bg-teal-blue/20 hover:bg-teal-blue/30 border border-teal-blue/40 text-mint-green hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <Download className={`w-3.5 h-3.5 ${isDownloadingExcel ? 'animate-bounce' : ''}`} />
                  <span>{isDownloadingExcel ? 'Generating...' : 'Export Excel (.xlsx)'}</span>
                </button>

                {/* PDF Button */}
                <button
                  onClick={() => handleDownload(rep.id, 'pdf')}
                  disabled={isDownloadingPdf}
                  className="flex-1 py-2 px-3 rounded-lg bg-steel-blue/40 hover:bg-steel-blue/60 border border-steel-blue text-slate-200 hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <FileText className={`w-3.5 h-3.5 ${isDownloadingPdf ? 'animate-bounce' : ''}`} />
                  <span>{isDownloadingPdf ? 'Rendering...' : 'Download PDF (.pdf)'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
