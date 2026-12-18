import React from 'react';
import { X, Printer, Car, CheckCircle } from 'lucide-react';
import { Sale } from '../types';

interface InvoiceModalProps {
  sale: Sale | null;
  isOpen: boolean;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ sale, isOpen, onClose }) => {
  if (!isOpen || !sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-navy/80 backdrop-blur-sm animate-fadeIn">
      <div className="bg-dark-navy border border-steel-blue rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Actions Header */}
        <div className="p-4 border-b border-steel-blue flex items-center justify-between bg-dark-navy/90">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-mint-green" />
            <span className="font-bold text-sm text-white">Transaction Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-blue hover:bg-teal-blue/80 text-mint-green font-bold text-xs transition-colors shadow-sm"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-steel-blue/40 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div id="printable-invoice" className="flex-1 overflow-y-auto p-8 bg-dark-navy text-slate-100 font-sans">
          {/* Invoice Header */}
          <div className="flex items-start justify-between border-b border-steel-blue pb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-steel-blue via-teal-blue to-mint-green flex items-center justify-center text-dark-navy font-bold">
                <Car className="w-6 h-6 text-mint-green" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-white">AutoStock</h1>
                <p className="text-xs text-slate-300">Smart Automotive Parts & Accessories</p>
                <p className="text-[11px] text-slate-400 mt-1">100 Motorway Blvd, Automotive District</p>
                <p className="text-[11px] text-slate-400">Phone: +1-800-555-AUTO | service@autostock.com</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold font-mono px-2.5 py-1 rounded bg-teal-blue/20 text-mint-green border border-teal-blue/30 uppercase">
                Official Invoice
              </span>
              <p className="text-sm font-mono font-bold text-white mt-2">{sale.invoice_number}</p>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {new Date(sale.created_at).toLocaleString()}
              </p>
            </div>
          </div>

          {/* Customer & Payment Info */}
          <div className="grid grid-cols-2 gap-4 my-6 text-xs bg-steel-blue/30 p-4 rounded-xl border border-steel-blue/60">
            <div>
              <p className="text-slate-400 font-mono uppercase text-[10px] tracking-wider">Billed To Customer</p>
              <p className="font-bold text-white text-sm mt-0.5">{sale.customer_name || 'Walk-in Customer'}</p>
              {sale.customer_phone && <p className="text-slate-300 mt-0.5 font-mono">{sale.customer_phone}</p>}
            </div>
            <div className="text-right">
              <p className="text-slate-400 font-mono uppercase text-[10px] tracking-wider">Payment Method</p>
              <p className="font-bold text-mint-green text-sm mt-0.5">{sale.payment_method}</p>
              <p className="text-slate-400 text-[11px] mt-0.5">Payment Status: Paid in Full</p>
            </div>
          </div>

          {/* Line Items Table */}
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-steel-blue text-slate-300 font-mono text-[11px]">
                <th className="py-2.5">Item Description</th>
                <th className="py-2.5">Part #</th>
                <th className="py-2.5 text-center">Qty</th>
                <th className="py-2.5 text-right">Unit Price</th>
                <th className="py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-steel-blue/40">
              {sale.items.map((item, index) => (
                <tr key={index}>
                  <td className="py-3 font-medium text-slate-200">{item.product_name}</td>
                  <td className="py-3 font-mono text-slate-400">{item.part_number}</td>
                  <td className="py-3 text-center font-bold text-white">{item.quantity}</td>
                  <td className="py-3 text-right font-mono text-slate-300">${item.unit_price.toFixed(2)}</td>
                  <td className="py-3 text-right font-mono font-bold text-mint-green">${item.total_price.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Summary */}
          <div className="mt-6 pt-4 border-t border-steel-blue flex justify-end">
            <div className="w-64 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span className="font-mono text-white">${sale.subtotal.toFixed(2)}</span>
              </div>
              {sale.discount_amount > 0 && (
                <div className="flex justify-between text-mint-green">
                  <span>Discount:</span>
                  <span className="font-mono">-${sale.discount_amount.toFixed(2)}</span>
                </div>
              )}
              {sale.tax_amount > 0 && (
                <div className="flex justify-between text-slate-400">
                  <span>Sales Tax (5%):</span>
                  <span className="font-mono text-white">${sale.tax_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-mint-green border-t border-steel-blue pt-2">
                <span>Total Amount:</span>
                <span className="font-mono">${sale.total_amount.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Footer Notes */}
          <div className="mt-8 pt-6 border-t border-steel-blue text-center text-[11px] text-slate-400">
            <p>Thank you for choosing AutoStock!</p>
            <p className="mt-1">Standard warranty applies as per product manufacturer specifications. Keep this receipt for warranty claims.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
