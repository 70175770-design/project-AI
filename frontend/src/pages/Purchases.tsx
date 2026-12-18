import React, { useState, useEffect } from 'react';
import {
  PackagePlus,
  Truck,
  Plus,
  CheckCircle,
  Clock,
  Trash2,
  Calendar,
  X,
  AlertCircle
} from 'lucide-react';
import { purchasesApi, suppliersApi, productsApi } from '../services/api';
import { PurchaseOrder, Supplier, Product } from '../types';
import { useAuth } from '../context/AuthContext';

export const Purchases: React.FC = () => {
  const { user } = useAuth();
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // New PO Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<number>(1);
  const [poNotes, setPoNotes] = useState('');
  const [poItems, setPoItems] = useState<{ product_id: number; quantity_ordered: number; unit_cost: number }[]>([]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [poRes, supRes, pRes] = await Promise.all([
        purchasesApi.list(),
        suppliersApi.list(),
        productsApi.list()
      ]);
      setPurchaseOrders(poRes.data);
      setSuppliers(supRes.data);
      setProducts(pRes.data);
      if (supRes.data.length > 0) {
        setSelectedSupplierId(supRes.data[0].id);
      }
    } catch (err) {
      console.error("Failed to load purchase orders:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenNewPO = () => {
    if (products.length === 0) return;
    setPoItems([
      { product_id: products[0].id, quantity_ordered: 20, unit_cost: products[0].purchase_price }
    ]);
    setPoNotes('');
    setIsModalOpen(true);
  };

  const addLineItem = () => {
    if (products.length === 0) return;
    setPoItems(prev => [
      ...prev,
      { product_id: products[0].id, quantity_ordered: 10, unit_cost: products[0].purchase_price }
    ]);
  };

  const removeLineItem = (idx: number) => {
    setPoItems(prev => prev.filter((_, i) => i !== idx));
  };

  const updateLineItem = (idx: number, field: string, val: any) => {
    setPoItems(prev =>
      prev.map((item, i) => {
        if (i === idx) {
          const updated = { ...item, [field]: val };
          if (field === 'product_id') {
            const p = products.find(prod => prod.id === val);
            if (p) updated.unit_cost = p.purchase_price;
          }
          return updated;
        }
        return item;
      })
    );
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (poItems.length === 0) {
      alert("Please add at least one line item.");
      return;
    }
    try {
      await purchasesApi.create({
        supplier_id: selectedSupplierId,
        items: poItems,
        notes: poNotes
      });
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to create PO");
    }
  };

  const handleReceivePO = async (poId: number) => {
    if (confirm("Confirm receipt of this purchase order? Inventory quantities will be automatically updated.")) {
      try {
        await purchasesApi.receive(poId);
        loadData();
      } catch (err: any) {
        alert(err.response?.data?.detail || "Failed to receive PO");
      }
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-navy-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <PackagePlus className="w-6 h-6 text-cyan-400" />
            Purchase Management & Restocking
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Supplier procurement orders, shipment receiving, and automated inventory replenishment
          </p>
        </div>

        {user?.role !== 'staff' && (
          <button
            onClick={handleOpenNewPO}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs transition-colors shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Create Purchase Order</span>
          </button>
        )}
      </div>

      {/* PO Orders List */}
      <div className="card-glow rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-navy-700 bg-navy-950 text-slate-400 font-mono text-[11px]">
                <th className="p-3.5">PO Number</th>
                <th className="p-3.5">Supplier Company</th>
                <th className="p-3.5">Order Date</th>
                <th className="p-3.5 text-center">Status</th>
                <th className="p-3.5 text-right">Total Amount</th>
                <th className="p-3.5">Items Summary</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800 font-mono">
              {purchaseOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 font-sans">
                    No purchase orders recorded yet. Click "Create Purchase Order" to restock.
                  </td>
                </tr>
              ) : (
                purchaseOrders.map((po) => {
                  const isReceived = po.status === 'RECEIVED';
                  return (
                    <tr key={po.id} className="hover:bg-navy-800/40 text-xs">
                      <td className="p-3.5 font-bold text-cyan-300">{po.po_number}</td>
                      <td className="p-3.5 font-sans font-semibold text-white">{po.supplier_name}</td>
                      <td className="p-3.5 text-slate-400">
                        {new Date(po.created_at).toLocaleDateString()}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isReceived ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        }`}>
                          {isReceived ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                          {po.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-bold text-white">
                        ${po.total_amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-3.5 font-sans text-slate-300">
                        {po.items.map(it => `${it.product_name} (x${it.quantity_ordered})`).join(', ') || 'No line items'}
                      </td>
                      <td className="p-3.5 text-center font-sans">
                        {!isReceived && user?.role !== 'staff' && (
                          <button
                            onClick={() => handleReceivePO(po.id)}
                            className="px-3 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold transition-all"
                          >
                            Receive & Restock
                          </button>
                        )}
                        {isReceived && (
                          <span className="text-[11px] text-slate-400 font-mono">Restocked ✓</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Purchase Order Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-navy-800 flex items-center justify-between bg-navy-950">
              <h3 className="font-bold text-white text-sm">Create New Purchase Order</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePO} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Select Supplier</label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                >
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.company} ({s.name} - Terms: {s.payment_terms})
                    </option>
                  ))}
                </select>
              </div>

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-slate-300 font-bold">Purchase Line Items</label>
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="text-xs text-cyan-400 hover:underline flex items-center gap-1 font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Product
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {poItems.map((item, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-navy-950 border border-navy-800 flex items-center gap-2">
                      <div className="flex-1">
                        <select
                          value={item.product_id}
                          onChange={(e) => updateLineItem(idx, 'product_id', Number(e.target.value))}
                          className="w-full px-2 py-1.5 bg-navy-900 border border-navy-700 rounded text-xs text-white"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.product_name} ({p.part_number})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="w-24">
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={item.quantity_ordered}
                          onChange={(e) => updateLineItem(idx, 'quantity_ordered', parseInt(e.target.value) || 1)}
                          className="w-full px-2 py-1.5 bg-navy-900 border border-navy-700 rounded text-xs text-white text-center font-mono"
                        />
                      </div>

                      <div className="w-24">
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Unit Cost"
                          value={item.unit_cost}
                          onChange={(e) => updateLineItem(idx, 'unit_cost', parseFloat(e.target.value) || 0)}
                          className="w-full px-2 py-1.5 bg-navy-900 border border-navy-700 rounded text-xs text-white text-right font-mono"
                        />
                      </div>

                      <span className="w-20 text-right font-mono font-bold text-emerald-400">
                        ${(item.quantity_ordered * item.unit_cost).toFixed(2)}
                      </span>

                      {poItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLineItem(idx)}
                          className="p-1 text-slate-400 hover:text-red-400"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Order Notes</label>
                <input
                  type="text"
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  placeholder="e.g. Expedited freight delivery required for brake pads"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-navy-800">
                <span className="text-sm font-bold text-slate-300">
                  Total PO Cost: <strong className="text-cyan-400 font-mono">
                    ${poItems.reduce((a, b) => a + b.quantity_ordered * b.unit_cost, 0).toFixed(2)}
                  </strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold"
                  >
                    Issue Purchase Order
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
