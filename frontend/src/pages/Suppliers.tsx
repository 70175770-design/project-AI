import React, { useState, useEffect } from 'react';
import { Truck, Plus, Star, Phone, Mail, MapPin, Edit2, Trash2, X, ExternalLink } from 'lucide-react';
import { suppliersApi } from '../services/api';
import { Supplier } from '../types';
import { useAuth } from '../context/AuthContext';

export const Suppliers: React.FC = () => {
  const { user } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSup, setEditingSup] = useState<Supplier | null>(null);
  const [selectedSupplierDetail, setSelectedSupplierDetail] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: '',
    company: '',
    phone: '',
    email: '',
    address: '',
    supplied_categories: '',
    payment_terms: 'Net 30',
    rating: 4.8
  });

  const loadSuppliers = async () => {
    try {
      const res = await suppliersApi.list();
      setSuppliers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleOpenAdd = () => {
    setEditingSup(null);
    setFormData({
      name: '',
      company: '',
      phone: '',
      email: '',
      address: '',
      supplied_categories: 'Mechanical Parts, Brake Systems',
      payment_terms: 'Net 30',
      rating: 4.8
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sup: Supplier) => {
    setEditingSup(sup);
    setFormData({
      name: sup.name,
      company: sup.company,
      phone: sup.phone,
      email: sup.email,
      address: sup.address || '',
      supplied_categories: sup.supplied_categories || '',
      payment_terms: sup.payment_terms || 'Net 30',
      rating: sup.rating || 4.8
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingSup) {
        await suppliersApi.update(editingSup.id, formData);
      } else {
        await suppliersApi.create(formData);
      }
      setIsModalOpen(false);
      loadSuppliers();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Action failed");
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("Delete supplier?")) {
      try {
        await suppliersApi.delete(id);
        loadSuppliers();
      } catch (err) {
        alert("Failed to delete supplier");
      }
    }
  };

  const viewDetails = async (id: number) => {
    try {
      const res = await suppliersApi.get(id);
      setSelectedSupplierDetail(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-navy-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-cyan-400" />
            Supplier Directory & Vendor Relations
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authorized automotive parts distributors, lead times, terms, and performance ratings
          </p>
        </div>

        {user?.role !== 'staff' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs transition-colors shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        )}
      </div>

      {/* Supplier Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {suppliers.map((s) => (
          <div key={s.id} className="card-glow p-5 rounded-xl flex flex-col justify-between group">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                    {s.company}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Contact: {s.name}</p>
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-mono font-bold shrink-0">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span>{s.rating || 4.8}</span>
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-mono text-[11px]">{s.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-[11px] truncate">{s.email}</span>
                </div>
                {s.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-[11px] text-slate-400">{s.address}</span>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-3 border-t border-navy-800 flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-mono">Terms: <strong className="text-white">{s.payment_terms || 'Net 30'}</strong></span>
                <span className="px-2 py-0.5 rounded bg-navy-950 text-cyan-400 text-[10px] font-mono border border-navy-700">
                  {s.supplied_categories ? s.supplied_categories.split(',')[0] : 'Auto Parts'}
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-navy-800 flex items-center justify-between">
              <button
                onClick={() => viewDetails(s.id)}
                className="text-xs text-cyan-400 hover:underline font-semibold flex items-center gap-1"
              >
                <span>View Purchase Stats</span>
                <ExternalLink className="w-3 h-3" />
              </button>

              {user?.role !== 'staff' && (
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(s)}
                    className="p-1.5 rounded hover:bg-navy-800 text-slate-400 hover:text-amber-400"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {user?.role === 'admin' && (
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="p-1.5 rounded hover:bg-navy-800 text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Supplier Details Modal */}
      {selectedSupplierDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base">{selectedSupplierDetail.company}</h3>
                <p className="text-xs text-slate-400">Representative: {selectedSupplierDetail.name}</p>
              </div>
              <button onClick={() => setSelectedSupplierDetail(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-navy-950 p-4 rounded-xl border border-navy-800 font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Lifetime POs:</span>
                <p className="text-base font-bold text-white">{selectedSupplierDetail.total_po_count}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Total Spend:</span>
                <p className="text-base font-bold text-emerald-400">${selectedSupplierDetail.total_spend.toLocaleString()}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Catalog Products:</span>
                <p className="text-white">{selectedSupplierDetail.products_count} parts</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Payment Terms:</span>
                <p className="text-white">{selectedSupplierDetail.payment_terms}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2 font-mono">
                Supplied Products Catalog
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {selectedSupplierDetail.products.map((p: any) => (
                  <div key={p.id} className="p-2 rounded bg-navy-950 border border-navy-800 text-xs flex justify-between">
                    <span className="text-slate-200 truncate pr-2">{p.product_name}</span>
                    <span className="font-mono text-cyan-300 font-semibold shrink-0">{p.stock} units</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-bold text-white text-sm">
                {editingSup ? 'Edit Supplier' : 'Register New Supplier'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Company Name *</label>
                <input
                  type="text"
                  required
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  placeholder="e.g. Brembo North America"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Contact Representative *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. John Henderson"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Phone *</label>
                  <input
                    type="text"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1-800-555-0199"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="orders@supplier.com"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Address / Distribution Center</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. Detroit, MI"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Payment Terms</label>
                  <input
                    type="text"
                    value={formData.payment_terms}
                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                    placeholder="Net 30"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Vendor Rating (1-5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: parseFloat(e.target.value) || 4.8 })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-navy-800">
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
                  {editingSup ? 'Save Changes' : 'Register Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
