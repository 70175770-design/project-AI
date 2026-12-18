import React, { useState, useEffect } from 'react';
import { Users, Plus, Phone, Mail, MapPin, Receipt, Edit2, X, ExternalLink } from 'lucide-react';
import { customersApi } from '../services/api';
import { Customer } from '../types';

export const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerDetails, setCustomerDetails] = useState<any>(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    outstanding_balance: 0
  });

  const loadCustomers = async () => {
    try {
      const res = await customersApi.list();
      setCustomers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleOpenAdd = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      outstanding_balance: 0
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: Customer) => {
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      address: c.address || '',
      outstanding_balance: c.outstanding_balance || 0
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await customersApi.update(editingCustomer.id, formData);
      } else {
        await customersApi.create(formData);
      }
      setIsModalOpen(false);
      loadCustomers();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Customer save failed");
    }
  };

  const handleViewCustomer = async (id: number) => {
    try {
      const res = await customersApi.get(id);
      setCustomerDetails(res.data);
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
            <Users className="w-6 h-6 text-cyan-400" />
            Customer Directory & Accounts
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Registered vehicle owners, garages, credit balance tracking, and purchase transaction history
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs transition-colors shadow-lg shadow-cyan-500/20"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Customer</span>
        </button>
      </div>

      {/* Customer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {customers.map((c) => (
          <div key={c.id} className="card-glow p-5 rounded-xl flex flex-col justify-between group">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">
                    {c.name}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    Member since {new Date(c.created_at).toLocaleDateString()}
                  </p>
                </div>
                <button
                  onClick={() => handleOpenEdit(c)}
                  className="p-1 rounded text-slate-400 hover:text-amber-400"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="font-mono text-[11px]">{c.phone}</span>
                </div>
                {c.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-[11px] truncate">{c.email}</span>
                  </div>
                )}
                {c.address && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <span className="text-[11px] text-slate-400">{c.address}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-navy-800 text-[11px] font-mono">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase">Total Spent:</span>
                  <p className="text-xs font-bold text-emerald-400">${(c.total_spent || 0).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <span className="text-slate-400 text-[10px] uppercase">Balance Due:</span>
                  <p className={`text-xs font-bold ${c.outstanding_balance > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
                    ${c.outstanding_balance.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => handleViewCustomer(c.id)}
              className="mt-4 pt-3 border-t border-navy-800 text-xs text-cyan-400 hover:underline font-semibold flex items-center justify-between"
            >
              <span>View Invoices & Orders ({c.total_orders || 0})</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Customer Purchase History Modal */}
      {customerDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <div>
                <h3 className="font-bold text-white text-base">{customerDetails.name}</h3>
                <p className="text-xs text-slate-400 font-mono">{customerDetails.phone} • {customerDetails.email || 'No email'}</p>
              </div>
              <button onClick={() => setCustomerDetails(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-navy-950 p-4 rounded-xl border border-navy-800 font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Lifetime Orders:</span>
                <p className="text-base font-bold text-white">{customerDetails.total_orders}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Total Spent:</span>
                <p className="text-base font-bold text-emerald-400">${customerDetails.total_spent.toLocaleString()}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2 font-mono flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-cyan-400" /> Sales Invoice History
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {customerDetails.sales.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">No recorded sales for this customer.</p>
                ) : (
                  customerDetails.sales.map((s: any) => (
                    <div key={s.id} className="p-2.5 rounded-lg bg-navy-950 border border-navy-800 text-xs flex justify-between items-center font-mono">
                      <div>
                        <p className="text-cyan-300 font-bold">{s.invoice_number}</p>
                        <p className="text-[10px] text-slate-400">{new Date(s.created_at).toLocaleDateString()} • {s.payment_method}</p>
                      </div>
                      <span className="text-sm font-bold text-white">${s.total_amount.toFixed(2)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-navy-800 pb-3">
              <h3 className="font-bold text-white text-sm">
                {editingCustomer ? 'Edit Customer' : 'Register New Customer'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Michael Vance"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Phone Number *</label>
                <input
                  type="text"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="e.g. +1-555-0199"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="e.g. client@domain.com"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Address / Workshop</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="e.g. 500 Industrial Pkwy"
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-semibold">Outstanding Balance ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.outstanding_balance}
                  onChange={(e) => setFormData({ ...formData, outstanding_balance: parseFloat(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                />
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
                  {editingCustomer ? 'Save Changes' : 'Register Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
