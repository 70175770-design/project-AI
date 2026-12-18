import React, { useState, useEffect } from 'react';
import {
  Warehouse,
  History,
  ArrowDownRight,
  ArrowUpRight,
  Sliders,
  AlertTriangle,
  MapPin,
  CheckCircle,
  Plus,
  RefreshCw,
  Search,
  Filter,
  X
} from 'lucide-react';
import { inventoryApi, productsApi } from '../services/api';
import { StockMovement, Product } from '../types';
import { useAuth } from '../context/AuthContext';

export const Inventory: React.FC = () => {
  const { user } = useAuth();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedType, setSelectedType] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);

  // Stock Adjustment Modal
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustForm, setAdjustForm] = useState({
    product_id: 1,
    movement_type: 'STOCK_IN',
    quantity: 10,
    reason: 'Routine Restock'
  });

  // Shelf edit state
  const [editingShelfId, setEditingShelfId] = useState<number | null>(null);
  const [newShelfLocation, setNewShelfLocation] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [movRes, prodsRes] = await Promise.all([
        inventoryApi.getMovements({ movement_type: selectedType || undefined, limit: 100 }),
        productsApi.list()
      ]);
      setMovements(movRes.data);
      setProducts(prodsRes.data);
      if (prodsRes.data.length > 0) {
        setAdjustForm(prev => ({ ...prev, product_id: prodsRes.data[0].id }));
      }
    } catch (err) {
      console.error("Failed to load inventory:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedType]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await inventoryApi.adjustStock(adjustForm);
      setIsAdjustModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Stock adjustment failed");
    }
  };

  const handleSaveShelf = async (productId: number) => {
    if (!newShelfLocation.trim()) return;
    try {
      await inventoryApi.updateShelfLocation(productId, newShelfLocation);
      setEditingShelfId(null);
      loadData();
    } catch (err) {
      alert("Failed to update shelf location");
    }
  };

  const getMovementBadge = (type: string) => {
    switch (type) {
      case 'STOCK_IN':
      case 'PURCHASE_RECEIPT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <ArrowUpRight className="w-3 h-3" /> {type.replace('_', ' ')}
          </span>
        );
      case 'SALE':
      case 'STOCK_OUT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <ArrowDownRight className="w-3 h-3" /> {type}
          </span>
        );
      case 'DAMAGE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-red-500/10 text-red-400 border border-red-500/20">
            DAMAGE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            ADJUSTMENT
          </span>
        );
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-navy-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Warehouse className="w-6 h-6 text-cyan-400" />
            Inventory & Stock Operations
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-time stock ledger, warehouse location aisle mapping, and audit movement logs
          </p>
        </div>

        {user?.role !== 'staff' && (
          <button
            onClick={() => setIsAdjustModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs transition-colors shadow-lg shadow-cyan-500/20"
          >
            <Sliders className="w-4 h-4" />
            <span>Stock In / Out Adjustment</span>
          </button>
        )}
      </div>

      {/* Warehouse Locations Grid View */}
      <div className="card-glow p-5 rounded-xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-cyan-400" />
              Warehouse Shelf & Bin Mapping (Aisle - Shelf - Bin)
            </h3>
            <p className="text-[11px] text-slate-400">Click any location badge to update warehouse coordinates</p>
          </div>
          <button
            onClick={loadData}
            className="p-1.5 rounded-lg bg-navy-800 text-slate-400 hover:text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-64 overflow-y-auto p-1">
          {products.map((p) => (
            <div key={p.id} className="p-3 rounded-lg bg-navy-950/70 border border-navy-800 flex items-center justify-between text-xs">
              <div className="min-w-0 pr-2">
                <p className="font-semibold text-white truncate">{p.product_name}</p>
                <p className="text-[10px] text-slate-400 font-mono">{p.part_number} • {p.available_quantity} left</p>
              </div>

              {editingShelfId === p.id ? (
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="text"
                    value={newShelfLocation}
                    onChange={(e) => setNewShelfLocation(e.target.value)}
                    placeholder="A1-S2-B3"
                    className="w-20 px-2 py-1 bg-navy-900 border border-cyan-500 rounded text-[10px] text-white font-mono"
                  />
                  <button
                    onClick={() => handleSaveShelf(p.id)}
                    className="p-1 rounded bg-cyan-500 text-navy-950 hover:bg-cyan-400"
                  >
                    <CheckCircle className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => setEditingShelfId(null)}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setEditingShelfId(p.id);
                    setNewShelfLocation(p.warehouse_location || 'A1-S1-B1');
                  }}
                  title="Click to edit location"
                  className="px-2 py-1 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 font-mono text-[10px] font-bold hover:bg-cyan-500/20 shrink-0"
                >
                  {p.warehouse_location || 'A1-S1-B1'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Stock Movements Audit Ledger */}
      <div className="card-glow rounded-xl overflow-hidden space-y-4 p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-white flex items-center gap-2">
              <History className="w-4 h-4 text-cyan-400" />
              Stock Movement Audit Ledger
            </h3>
            <p className="text-[11px] text-slate-400">Complete immutable record of all product entries, deductions, and sales</p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-1.5 bg-navy-950 border border-navy-700 rounded-lg text-xs text-slate-200"
            >
              <option value="">All Movement Types</option>
              <option value="STOCK_IN">Stock In</option>
              <option value="STOCK_OUT">Stock Out</option>
              <option value="SALE">POS Sales</option>
              <option value="PURCHASE_RECEIPT">PO Receipts</option>
              <option value="ADJUSTMENT">Adjustments</option>
              <option value="DAMAGE">Damage Waste</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-navy-700 bg-navy-950 text-slate-400 font-mono text-[11px]">
                <th className="p-3">Timestamp</th>
                <th className="p-3">Product Name</th>
                <th className="p-3">Type</th>
                <th className="p-3 text-center">Change Qty</th>
                <th className="p-3 text-center">Prev Qty</th>
                <th className="p-3 text-center">New Qty</th>
                <th className="p-3">Reason / Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800 font-mono">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-sans">
                    No movement records found.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-navy-800/40 text-[11px]">
                    <td className="p-3 text-slate-400">
                      {new Date(m.created_at).toLocaleString()}
                    </td>
                    <td className="p-3 font-sans font-bold text-white">
                      {m.product_name}
                    </td>
                    <td className="p-3">
                      {getMovementBadge(m.movement_type)}
                    </td>
                    <td className={`p-3 text-center font-bold ${m.quantity > 0 ? 'text-emerald-400' : 'text-blue-400'}`}>
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                    </td>
                    <td className="p-3 text-center text-slate-400">
                      {m.previous_quantity}
                    </td>
                    <td className="p-3 text-center font-bold text-white">
                      {m.new_quantity}
                    </td>
                    <td className="p-3 text-slate-300 font-sans">
                      {m.reason || 'N/A'} {m.reference_id ? `(${m.reference_id})` : ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment Modal */}
      {isAdjustModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-bold text-white text-sm">Stock Movement & Adjustment</h3>
              <button onClick={() => setIsAdjustModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Select Product</label>
                <select
                  value={adjustForm.product_id}
                  onChange={(e) => setAdjustForm({ ...adjustForm, product_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.product_name} ({p.available_quantity} currently in stock)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Movement Action</label>
                <select
                  value={adjustForm.movement_type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, movement_type: e.target.value })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                >
                  <option value="STOCK_IN">Stock In (Add Units)</option>
                  <option value="STOCK_OUT">Stock Out (Deduct Units)</option>
                  <option value="ADJUSTMENT">Direct Audit Count (Set Absolute)</option>
                  <option value="DAMAGE">Damage / Scrap (Deduct Units)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Reason for Movement</label>
                <input
                  type="text"
                  required
                  value={adjustForm.reason}
                  onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
                  placeholder="e.g. Warehouse physical count reconciliation"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-navy-800">
                <button
                  type="button"
                  onClick={() => setIsAdjustModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold"
                >
                  Confirm Stock Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
