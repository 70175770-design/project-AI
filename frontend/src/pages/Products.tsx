import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  XCircle,
  CheckCircle,
  Car,
  Tag,
  Warehouse,
  Shield,
  Barcode,
  Calendar,
  X
} from 'lucide-react';
import { productsApi, categoriesApi, suppliersApi, vehiclesApi } from '../services/api';
import { Product, Category, Brand, Supplier, Vehicle } from '../types';
import { useAuth } from '../context/AuthContext';

export const Products: React.FC = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [selectedBrand, setSelectedBrand] = useState<number | undefined>();
  const [stockStatus, setStockStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('id');
  const [isLoading, setIsLoading] = useState(true);

  // Modals & Drawers
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);

  // Form State
  const [formData, setFormData] = useState<any>({
    product_name: '',
    category_id: 1,
    subcategory_id: undefined,
    brand_id: undefined,
    part_number: '',
    oem_number: '',
    purchase_price: 0,
    selling_price: 0,
    available_quantity: 10,
    minimum_stock: 5,
    maximum_stock: 100,
    supplier_id: undefined,
    warehouse_location: 'A1-S1-B1',
    warranty: '12 Months',
    product_condition: 'New',
    barcode: '',
    product_image: '',
    description: '',
    compatible_vehicle_ids: [] as number[],
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [prodsRes, catsRes, brandsRes, supsRes, vehsRes] = await Promise.all([
        productsApi.list({
          search: search || undefined,
          category_id: selectedCategory,
          brand_id: selectedBrand,
          stock_status: stockStatus !== 'all' ? stockStatus : undefined,
          sort_by: sortBy
        }),
        categoriesApi.list(),
        categoriesApi.listBrands(),
        suppliersApi.list(),
        vehiclesApi.list()
      ]);
      setProducts(prodsRes.data);
      setCategories(catsRes.data);
      setBrands(brandsRes.data);
      setSuppliers(supsRes.data);
      setVehicles(vehsRes.data);
    } catch (err) {
      console.error("Failed to load products:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, selectedCategory, selectedBrand, stockStatus, sortBy]);

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormData({
      product_name: '',
      category_id: categories[0]?.id || 1,
      subcategory_id: undefined,
      brand_id: brands[0]?.id || undefined,
      part_number: '',
      oem_number: '',
      purchase_price: 0,
      selling_price: 0,
      available_quantity: 10,
      minimum_stock: 5,
      maximum_stock: 100,
      supplier_id: suppliers[0]?.id || undefined,
      warehouse_location: 'A1-S1-B1',
      warranty: '12 Months',
      product_condition: 'New',
      barcode: '',
      product_image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=400&q=80',
      description: '',
      compatible_vehicle_ids: []
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      product_name: p.product_name,
      category_id: p.category_id,
      subcategory_id: p.subcategory_id,
      brand_id: p.brand_id,
      part_number: p.part_number,
      oem_number: p.oem_number || '',
      purchase_price: p.purchase_price,
      selling_price: p.selling_price,
      available_quantity: p.available_quantity,
      minimum_stock: p.minimum_stock,
      maximum_stock: p.maximum_stock,
      supplier_id: p.supplier_id,
      warehouse_location: p.warehouse_location || 'A1-S1-B1',
      warranty: p.warranty || '12 Months',
      product_condition: p.product_condition,
      barcode: p.barcode || '',
      product_image: p.product_image || '',
      description: p.description || '',
      compatible_vehicle_ids: p.compatibilities.map(c => c.vehicle.id)
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this product? This action cannot be undone.")) {
      try {
        await productsApi.delete(id);
        loadData();
      } catch (err) {
        alert("Failed to delete product. Only Admins have delete permissions.");
      }
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await productsApi.update(editingProduct.id, formData);
      } else {
        await productsApi.create(formData);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.detail || "Operation failed");
    }
  };

  const toggleVehicleCompat = (vehId: number) => {
    const current = formData.compatible_vehicle_ids || [];
    if (current.includes(vehId)) {
      setFormData({ ...formData, compatible_vehicle_ids: current.filter((id: number) => id !== vehId) });
    } else {
      setFormData({ ...formData, compatible_vehicle_ids: [...current, vehId] });
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-navy-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Boxes className="w-6 h-6 text-cyan-400" />
            Product Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Complete automotive catalog, inventory thresholds, and vehicle fitment mapping
          </p>
        </div>

        {user?.role !== 'staff' && (
          <button
            onClick={handleOpenAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold text-xs transition-colors shadow-lg shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        )}
      </div>

      {/* Filters and Search Bar */}
      <div className="card-glow p-4 rounded-xl space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative md:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search part #, OEM, name..."
              className="w-full pl-9 pr-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={selectedCategory || ''}
              onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Categories (5 Levels)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Level {c.level}: {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Brand Filter */}
          <div>
            <select
              value={selectedBrand || ''}
              onChange={(e) => setSelectedBrand(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="">All Brands</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.country})
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="id">Sort by: Default (ID)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="stock_asc">Stock: Low to High</option>
              <option value="stock_desc">Stock: High to Low</option>
              <option value="name">Product Name (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Stock Status Tabs */}
        <div className="flex items-center gap-2 pt-2 border-t border-navy-800 text-xs">
          <span className="text-slate-400 font-mono text-[11px] mr-1">Status:</span>
          {[
            { id: 'all', label: 'All Products' },
            { id: 'in_stock', label: 'In Stock' },
            { id: 'low', label: 'Low Stock Alerts' },
            { id: 'out', label: 'Out of Stock' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStockStatus(tab.id)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                stockStatus === tab.id
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-navy-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <span className="ml-auto text-[11px] text-slate-400 font-mono">
            Showing <strong className="text-white">{products.length}</strong> items
          </span>
        </div>
      </div>

      {/* Products Table */}
      <div className="card-glow rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-navy-700/80 bg-navy-950/80 text-slate-400 font-mono text-[11px]">
                <th className="p-3.5">Product & Part #</th>
                <th className="p-3.5">Category & Brand</th>
                <th className="p-3.5 text-right">Cost</th>
                <th className="p-3.5 text-right">Selling Price</th>
                <th className="p-3.5 text-center">Stock</th>
                <th className="p-3.5">Location</th>
                <th className="p-3.5">Compatibility</th>
                <th className="p-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-800">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-cyan-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                      <span>Loading automotive catalog...</span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    No products match the selected criteria.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const isOutOfStock = p.available_quantity === 0;
                  const isLowStock = !isOutOfStock && p.available_quantity <= p.minimum_stock;

                  return (
                    <tr key={p.id} className="hover:bg-navy-800/40 transition-colors group">
                      {/* Product Name & Part # */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.product_image || 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=400&q=80'}
                            alt={p.product_name}
                            className="w-10 h-10 rounded-lg object-cover bg-navy-950 border border-navy-700 shrink-0"
                          />
                          <div>
                            <p className="font-bold text-white group-hover:text-cyan-300 transition-colors">
                              {p.product_name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 font-mono text-[10px] text-slate-400">
                              <span>Part: <strong className="text-slate-300">{p.part_number}</strong></span>
                              {p.oem_number && <span>| OEM: {p.oem_number}</span>}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category & Brand */}
                      <td className="p-3.5">
                        <p className="text-slate-200">{p.category_name}</p>
                        <p className="text-[10px] text-cyan-400 font-semibold mt-0.5">{p.brand_name || 'Generic'}</p>
                      </td>

                      {/* Cost */}
                      <td className="p-3.5 text-right font-mono text-slate-400">
                        ${p.purchase_price.toFixed(2)}
                      </td>

                      {/* Selling Price */}
                      <td className="p-3.5 text-right font-mono font-bold text-emerald-400">
                        ${p.selling_price.toFixed(2)}
                      </td>

                      {/* Available Stock */}
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
                            isOutOfStock
                              ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                              : isLowStock
                              ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {p.available_quantity} units
                        </span>
                      </td>

                      {/* Warehouse Shelf */}
                      <td className="p-3.5 font-mono text-slate-300">
                        <span className="px-2 py-0.5 rounded bg-navy-950 border border-navy-700 text-[10px]">
                          {p.warehouse_location || 'A1-S1-B1'}
                        </span>
                      </td>

                      {/* Compatibility */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-1">
                          <Car className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="text-[11px] text-slate-300 font-medium">
                            {p.compatibilities.length} vehicle(s)
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setViewProduct(p)}
                            title="View Details"
                            className="p-1.5 rounded-md hover:bg-navy-700 text-slate-400 hover:text-cyan-300 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {user?.role !== 'staff' && (
                            <button
                              onClick={() => handleOpenEdit(p)}
                              title="Edit Product"
                              className="p-1.5 rounded-md hover:bg-navy-700 text-slate-400 hover:text-amber-300 transition-colors"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {user?.role === 'admin' && (
                            <button
                              onClick={() => handleDelete(p.id)}
                              title="Delete Product"
                              className="p-1.5 rounded-md hover:bg-navy-700 text-slate-400 hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Details Drawer */}
      {viewProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg bg-navy-900 border-l border-navy-700 h-full p-6 overflow-y-auto space-y-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-navy-800 pb-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-cyan-400" />
                Product Specification
              </h2>
              <button
                onClick={() => setViewProduct(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-navy-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <img
              src={viewProduct.product_image || 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=400&q=80'}
              alt={viewProduct.product_name}
              className="w-full h-48 rounded-xl object-cover bg-navy-950 border border-navy-700"
            />

            <div>
              <h3 className="text-lg font-black text-white">{viewProduct.product_name}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">{viewProduct.description || 'No detailed description provided.'}</p>
            </div>

            {/* Spec Grid */}
            <div className="grid grid-cols-2 gap-3 text-xs bg-navy-950/60 p-4 rounded-xl border border-navy-800 font-mono">
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Part Number:</span>
                <p className="font-bold text-white">{viewProduct.part_number}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">OEM Number:</span>
                <p className="font-bold text-white">{viewProduct.oem_number || 'N/A'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Category:</span>
                <p className="text-cyan-300">{viewProduct.category_name}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Brand:</span>
                <p className="text-cyan-300">{viewProduct.brand_name || 'N/A'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Purchase Cost:</span>
                <p className="text-white">${viewProduct.purchase_price.toFixed(2)}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Selling Price:</span>
                <p className="font-bold text-emerald-400">${viewProduct.selling_price.toFixed(2)}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Stock Available:</span>
                <p className="text-white">{viewProduct.available_quantity} (Min: {viewProduct.minimum_stock})</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Shelf Location:</span>
                <p className="text-white">{viewProduct.warehouse_location || 'A1-S1-B1'}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Condition:</span>
                <p className="text-white">{viewProduct.product_condition}</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] uppercase">Warranty:</span>
                <p className="text-white">{viewProduct.warranty || '12 Months'}</p>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400 text-[10px] uppercase">Barcode:</span>
                <p className="font-bold text-cyan-400">{viewProduct.barcode || 'N/A'}</p>
              </div>
            </div>

            {/* Compatible Vehicles */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-1.5 font-mono">
                <Car className="w-3.5 h-3.5 text-cyan-400" /> Compatible Vehicles ({viewProduct.compatibilities.length})
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {viewProduct.compatibilities.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-navy-800 border border-navy-700 text-xs flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-slate-200">
                        {c.vehicle.brand} {c.vehicle.model} ({c.vehicle.manufacturing_year})
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {c.vehicle.engine_capacity} • {c.vehicle.engine_type} • {c.vehicle.transmission}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      VERIFIED
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-navy-900 border border-navy-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-navy-700 flex items-center justify-between bg-navy-950">
              <h3 className="font-bold text-white text-sm">
                {editingProduct ? 'Edit Automotive Product' : 'Add New Automotive Product'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-slate-400 mb-1 font-semibold">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    placeholder="e.g. Brembo Ceramic Front Brake Pads"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Part Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.part_number}
                    onChange={(e) => setFormData({ ...formData, part_number: e.target.value })}
                    placeholder="e.g. P83-145N"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">OEM Number</label>
                  <input
                    type="text"
                    value={formData.oem_number}
                    onChange={(e) => setFormData({ ...formData, oem_number: e.target.value })}
                    placeholder="e.g. 04465-02220"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Category *</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>Level {c.level}: {c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Brand</label>
                  <select
                    value={formData.brand_id || ''}
                    onChange={(e) => setFormData({ ...formData, brand_id: e.target.value ? Number(e.target.value) : undefined })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  >
                    <option value="">Select Brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Purchase Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.purchase_price}
                    onChange={(e) => setFormData({ ...formData, purchase_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Selling Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.selling_price}
                    onChange={(e) => setFormData({ ...formData, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Available Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    value={formData.available_quantity}
                    onChange={(e) => setFormData({ ...formData, available_quantity: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Minimum Reorder Level *</label>
                  <input
                    type="number"
                    required
                    value={formData.minimum_stock}
                    onChange={(e) => setFormData({ ...formData, minimum_stock: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Warehouse Location (Aisle-Shelf-Bin)</label>
                  <input
                    type="text"
                    value={formData.warehouse_location}
                    onChange={(e) => setFormData({ ...formData, warehouse_location: e.target.value })}
                    placeholder="e.g. A1-S2-B3"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Warranty</label>
                  <input
                    type="text"
                    value={formData.warranty}
                    onChange={(e) => setFormData({ ...formData, warranty: e.target.value })}
                    placeholder="e.g. 12 Months"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Condition</label>
                  <select
                    value={formData.product_condition}
                    onChange={(e) => setFormData({ ...formData, product_condition: e.target.value })}
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  >
                    <option value="New">New</option>
                    <option value="Refurbished">Refurbished</option>
                    <option value="Used OEM">Used OEM</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 font-semibold">Barcode</label>
                  <input
                    type="text"
                    value={formData.barcode}
                    onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
                    placeholder="Auto-generated if blank"
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-400 mb-1 font-semibold">Product Image URL</label>
                  <input
                    type="url"
                    value={formData.product_image}
                    onChange={(e) => setFormData({ ...formData, product_image: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-slate-400 mb-1 font-semibold">Description</label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Automotive application notes, material specs..."
                    className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-white"
                  />
                </div>
              </div>

              {/* Compatible Vehicles Multi-Select */}
              <div className="border-t border-navy-800 pt-4">
                <label className="block text-slate-300 font-bold mb-2">
                  Link Compatible Vehicles ({formData.compatible_vehicle_ids?.length || 0} selected)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-36 overflow-y-auto p-2 bg-navy-950 rounded-lg border border-navy-800">
                  {vehicles.map((v) => {
                    const isChecked = formData.compatible_vehicle_ids?.includes(v.id);
                    return (
                      <label
                        key={v.id}
                        className={`flex items-center gap-2 p-1.5 rounded cursor-pointer text-[11px] border ${
                          isChecked ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200' : 'bg-navy-900 border-navy-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleVehicleCompat(v.id)}
                          className="rounded border-navy-700 text-cyan-500 focus:ring-0"
                        />
                        <span className="truncate">{v.brand} {v.model} ({v.manufacturing_year})</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-navy-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-navy-800 text-slate-300 hover:bg-navy-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-navy-950 font-bold shadow-md shadow-cyan-500/20"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
