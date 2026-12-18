import React, { useState, useEffect } from 'react';
import {
  Car,
  Search,
  ShoppingCart,
  CheckCircle,
  Clock,
  Filter,
  Package,
  Wrench,
  Sparkles,
  ShieldCheck,
  Truck,
  ArrowRight,
  Eye,
  Plus,
  Minus,
  Trash2,
  X,
  CreditCard,
  Banknote,
  Check
} from 'lucide-react';
import { productsApi, vehiclesApi, categoriesApi, salesApi } from '../../services/api';
import { Product, Category, Vehicle } from '../../types';

interface CartItem {
  product: Product;
  quantity: number;
}

interface CustomerStorefrontProps {
  onNavigateToTracking?: (invoiceNumber?: string) => void;
  onOpenAIAdvisor?: () => void;
}

export const CustomerStorefront: React.FC<CustomerStorefrontProps> = ({
  onNavigateToTracking,
  onOpenAIAdvisor
}) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Vehicle Finder State
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [selectedYear, setSelectedYear] = useState<number | ''>('');
  const [isVehicleFiltered, setIsVehicleFiltered] = useState(false);

  // Search & Category Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');

  // Shopping Cart & Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // Checkout Modal State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery' | 'Card'>('Cash on Delivery');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderConfirmed, setOrderConfirmed] = useState<any | null>(null);

  // Load initial data
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      try {
        const [pRes, cRes, bRes] = await Promise.all([
          productsApi.list(),
          categoriesApi.list(),
          vehiclesApi.getBrands()
        ]);
        setProducts(pRes.data);
        setCategories(cRes.data);
        setBrands(bRes.data);
      } catch (err) {
        console.error("Failed to load storefront data:", err);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  // Handle Vehicle Cascade
  const handleBrandChange = async (brand: string) => {
    setSelectedBrand(brand);
    setSelectedModel('');
    setSelectedYear('');
    setIsVehicleFiltered(false);
    if (!brand) {
      setModels([]);
      setYears([]);
      return;
    }
    try {
      const res = await vehiclesApi.getModels(brand);
      setModels(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleModelChange = async (model: string) => {
    setSelectedModel(model);
    setSelectedYear('');
    setIsVehicleFiltered(false);
    if (!model) {
      setYears([]);
      return;
    }
    try {
      const res = await vehiclesApi.getYears(selectedBrand, model);
      setYears(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const applyVehicleFilter = async () => {
    if (!selectedBrand || !selectedModel) return;
    setIsLoading(true);
    try {
      const res = await vehiclesApi.findCompatibleProducts(
        selectedBrand,
        selectedModel,
        selectedYear ? Number(selectedYear) : undefined
      );
      setProducts(res.data);
      setIsVehicleFiltered(true);
    } catch (err) {
      console.error("Failed to filter vehicle compatibility:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const resetVehicleFilter = async () => {
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedYear('');
    setIsVehicleFiltered(false);
    setIsLoading(true);
    try {
      const res = await productsApi.list();
      setProducts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // Cart operations
  const addToCart = (product: Product, qty: number = 1) => {
    if (product.available_quantity <= 0) return;
    setCart(prev => {
      const exists = prev.find(item => item.product.id === product.id);
      if (exists) {
        const newQty = Math.min(product.available_quantity, exists.quantity + qty);
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    setIsCartOpen(true);
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.product.id === productId) {
            const next = item.quantity + delta;
            if (next > item.product.available_quantity) return item;
            return next > 0 ? { ...item, quantity: next } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + item.product.selling_price * item.quantity, 0);
  const cartTax = cartSubtotal * 0.05; // 5% standard sales tax
  const cartTotal = cartSubtotal + cartTax;

  // Checkout submission
  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone || !customerAddress) {
      alert("Please fill in your name, phone number, and delivery address.");
      return;
    }
    setIsSubmittingOrder(true);
    try {
      const payload = {
        items: cart.map(i => ({
          product_id: i.product.id,
          quantity: i.quantity,
          unit_price: i.product.selling_price
        })),
        discount_amount: 0,
        tax_amount: cartTax,
        payment_method: paymentMethod,
        notes: `ONLINE_ORDER | Status: PENDING | Customer: ${customerName} | Phone: ${customerPhone} | Address: ${customerAddress}`
      };

      const res = await salesApi.create(payload);
      setOrderConfirmed({
        invoice_number: res.data.invoice_number,
        total_amount: res.data.total_amount,
        items_count: cart.reduce((sum, i) => sum + i.quantity, 0),
        payment_method: paymentMethod,
        customerName,
        customerAddress
      });
      setCart([]);
      setIsCheckoutOpen(false);
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to submit order. Please try again.");
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  // Filtered Products
  const displayedProducts = products.filter(p => {
    if (selectedCategory !== 'all' && p.category_id !== selectedCategory) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const match =
        p.product_name.toLowerCase().includes(q) ||
        p.part_number.toLowerCase().includes(q) ||
        (p.oem_number && p.oem_number.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-cw-bg text-cw-primary">
      {/* Top Banner / Storefront Announcement */}
      <div className="bg-cw-surface border-b border-cw-border/60 py-2 px-6 flex items-center justify-between text-xs text-cw-secondary">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-cw-accent font-semibold">
            <ShieldCheck className="w-4 h-4" /> 100% Genuine Certified OEM & Aftermarket Auto Parts
          </span>
          <span className="hidden md:inline">•</span>
          <span className="hidden md:flex items-center gap-1">
            <Truck className="w-3.5 h-3.5" /> Rapid Dispatch & Cash on Delivery Available
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateToTracking && onNavigateToTracking()}
            className="hover:text-cw-accent text-cw-secondary flex items-center gap-1 transition-colors"
          >
            <Clock className="w-3.5 h-3.5" /> Track Your Order
          </button>
        </div>
      </div>

      {/* Hero Section with Interactive Vehicle Selector */}
      <section className="relative overflow-hidden bg-gradient-to-b from-cw-surface via-cw-bg to-cw-bg border-b border-cw-border/40 py-12 px-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cw-accent/15 border border-cw-accent/30 text-cw-accent text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Smart Vehicle Compatibility Engine</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-cw-primary">
              Find Precision Parts for Your Car
            </h1>
            <p className="text-sm md:text-base text-cw-secondary leading-relaxed">
              Select your vehicle make, model, and year to instantly reveal guaranteed compatible parts,
              mechanical components, and accessories.
            </p>
          </div>

          {/* 4-Step Vehicle Selector Card */}
          <div className="cw-card-elevated p-6 max-w-4xl mx-auto border border-cw-border/80 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-cw-border/50 pb-3">
              <span className="text-xs font-bold text-cw-primary flex items-center gap-2">
                <Car className="w-4 h-4 text-cw-accent" /> Select Your Vehicle
              </span>
              {isVehicleFiltered && (
                <button
                  onClick={resetVehicleFilter}
                  className="text-xs text-cw-accent hover:underline flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Clear Filter
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Make / Brand */}
              <div>
                <label className="block text-[11px] font-medium text-cw-muted mb-1">1. Car Make</label>
                <select
                  value={selectedBrand}
                  onChange={(e) => handleBrandChange(e.target.value)}
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-xs text-cw-primary focus:outline-none focus:border-cw-accent"
                >
                  <option value="">Select Brand...</option>
                  {brands.map(b => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {/* Model */}
              <div>
                <label className="block text-[11px] font-medium text-cw-muted mb-1">2. Model</label>
                <select
                  value={selectedModel}
                  disabled={!selectedBrand}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-xs text-cw-primary focus:outline-none focus:border-cw-accent disabled:opacity-40"
                >
                  <option value="">Select Model...</option>
                  {models.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Year */}
              <div>
                <label className="block text-[11px] font-medium text-cw-muted mb-1">3. Year</label>
                <select
                  value={selectedYear}
                  disabled={!selectedModel}
                  onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-xs text-cw-primary focus:outline-none focus:border-cw-accent disabled:opacity-40"
                >
                  <option value="">Any Year...</option>
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={applyVehicleFilter}
                disabled={!selectedBrand || !selectedModel}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-cw-accent hover:bg-cw-accent-hover disabled:opacity-40 text-cw-bg font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
              >
                <Search className="w-4 h-4" />
                <span>Show Verified Compatible Parts</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Section */}
      <section className="max-w-7xl mx-auto py-8 px-6 space-y-6">
        {/* Search & Category Filter Chips */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === 'all'
                  ? 'bg-cw-accent text-cw-bg shadow-sm'
                  : 'bg-cw-surface text-cw-secondary hover:text-cw-primary border border-cw-border/60'
              }`}
            >
              All Categories
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-cw-accent text-cw-bg shadow-sm'
                    : 'bg-cw-surface text-cw-secondary hover:text-cw-primary border border-cw-border/60'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Keyword Search */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-cw-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by part name or number..."
              className="w-full pl-9 pr-3 py-2 bg-cw-surface border border-cw-border rounded-xl text-xs text-cw-primary placeholder-cw-muted focus:outline-none focus:border-cw-accent"
            />
          </div>
        </div>

        {/* Product Grid */}
        {isLoading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-cw-accent border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-mono text-cw-muted">SCANNING AUTO PARTS CATALOG...</p>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="cw-card p-12 text-center space-y-3">
            <Package className="w-12 h-12 text-cw-muted mx-auto" />
            <h3 className="text-base font-bold text-cw-primary">No Matching Auto Parts Found</h3>
            <p className="text-xs text-cw-secondary max-w-md mx-auto">
              We couldn't find parts matching your vehicle or search filter. Try clearing filters or consult our AI Shopping Assistant.
            </p>
            <button
              onClick={resetVehicleFilter}
              className="px-4 py-2 bg-cw-surface border border-cw-border hover:border-cw-accent text-xs rounded-xl font-semibold text-cw-primary"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {displayedProducts.map(prod => {
              const inStock = prod.available_quantity > 0;
              return (
                <div
                  key={prod.id}
                  className="cw-card p-4 flex flex-col justify-between hover:border-cw-accent/40 transition-all group"
                >
                  <div className="space-y-3">
                    {/* Header: Part Number & Stock Badge */}
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono text-cw-accent font-semibold">
                        {prod.part_number}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          inStock
                            ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                            : 'bg-red-500/10 text-red-300 border border-red-500/20'
                        }`}
                      >
                        {inStock ? `${prod.available_quantity} In Stock` : 'Out of Stock'}
                      </span>
                    </div>

                    {/* Product Name & Brand */}
                    <div>
                      <h4 className="text-sm font-bold text-cw-primary line-clamp-2 group-hover:text-cw-accent transition-colors">
                        {prod.product_name}
                      </h4>
                      <p className="text-[11px] text-cw-secondary mt-1">
                        {prod.brand_name || "Genuine"} • {prod.category_name || "Auto Part"}
                      </p>
                    </div>

                    {/* Condition & Location Specs */}
                    <div className="p-2 rounded-lg bg-cw-bg/50 border border-cw-border/40 text-[10px] font-mono text-cw-muted flex items-center justify-between">
                      <span>Condition: {prod.product_condition}</span>
                      <span>Warranty: {prod.warranty || "Standard"}</span>
                    </div>
                  </div>

                  {/* Pricing & Actions */}
                  <div className="pt-4 border-t border-cw-border/50 flex items-center justify-between mt-3">
                    <div>
                      <span className="text-[10px] text-cw-muted block">Price</span>
                      <span className="text-lg font-bold font-mono text-cw-primary">
                        ${prod.selling_price.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSelectedProduct(prod)}
                        title="View Details"
                        className="p-2 rounded-xl bg-cw-surface hover:bg-cw-elevated border border-cw-border text-cw-secondary hover:text-cw-primary transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => addToCart(prod, 1)}
                        disabled={!inStock}
                        className="px-3 py-2 rounded-xl bg-cw-accent hover:bg-cw-accent-hover disabled:opacity-30 text-cw-bg font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Floating Cart Button (when items exist) */}
      {cart.length > 0 && !isCartOpen && (
        <button
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-6 left-6 z-40 flex items-center gap-3 px-5 py-3.5 bg-cw-surface border border-cw-accent text-cw-primary rounded-full shadow-2xl hover:scale-105 transition-all font-mono font-bold text-xs"
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5 text-cw-accent" />
            <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-cw-accent text-cw-bg text-[10px] flex items-center justify-center font-bold">
              {cart.reduce((sum, i) => sum + i.quantity, 0)}
            </span>
          </div>
          <span>Cart: ${cartTotal.toFixed(2)}</span>
        </button>
      )}

      {/* Shopping Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-cw-surface border-l border-cw-border h-full flex flex-col shadow-2xl">
            {/* Cart Header */}
            <div className="p-4 bg-cw-elevated border-b border-cw-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-cw-accent" />
                <h3 className="font-bold text-sm text-cw-primary">Your Shopping Cart</h3>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-cw-surface text-cw-secondary border border-cw-border">
                  {cart.length} items
                </span>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-1 rounded-lg text-cw-muted hover:text-cw-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3">
              {cart.length === 0 ? (
                <div className="py-20 text-center space-y-2">
                  <ShoppingCart className="w-10 h-10 text-cw-muted mx-auto" />
                  <p className="text-xs text-cw-secondary">Your shopping cart is currently empty.</p>
                </div>
              ) : (
                cart.map(item => (
                  <div
                    key={item.product.id}
                    className="p-3 rounded-xl bg-cw-elevated border border-cw-border/60 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-cw-primary truncate">
                        {item.product.product_name}
                      </p>
                      <p className="text-[10px] font-mono text-cw-muted mt-0.5">
                        {item.product.part_number} • ${item.product.selling_price.toFixed(2)} each
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-cw-border rounded-lg bg-cw-surface">
                        <button
                          onClick={() => updateCartQty(item.product.id, -1)}
                          className="p-1 text-cw-secondary hover:text-cw-primary"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2 text-xs font-mono font-bold text-cw-primary">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateCartQty(item.product.id, 1)}
                          className="p-1 text-cw-secondary hover:text-cw-primary"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(item.product.id)}
                        className="p-1.5 rounded-lg text-cw-muted hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart Footer / Checkout Trigger */}
            {cart.length > 0 && (
              <div className="p-4 bg-cw-elevated border-t border-cw-border space-y-3">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between text-cw-secondary">
                    <span>Subtotal:</span>
                    <span className="font-mono">${cartSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-cw-secondary">
                    <span>Estimated Sales Tax (5%):</span>
                    <span className="font-mono">${cartTax.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-cw-primary pt-1 border-t border-cw-border/50">
                    <span>Total Amount:</span>
                    <span className="font-mono text-cw-accent">${cartTotal.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    setIsCheckoutOpen(true);
                  }}
                  className="w-full py-3 rounded-xl bg-cw-accent hover:bg-cw-accent-hover text-cw-bg font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg cw-card-elevated p-6 border border-cw-border rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-cw-border pb-3">
              <h3 className="font-bold text-base text-cw-primary flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-cw-accent" /> Checkout & Order Placement
              </h3>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-cw-muted hover:text-cw-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-cw-secondary mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-cw-primary focus:outline-none focus:border-cw-accent"
                />
              </div>

              <div>
                <label className="block text-cw-secondary mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="e.g. +1 (555) 234-5678"
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-cw-primary focus:outline-none focus:border-cw-accent"
                />
              </div>

              <div>
                <label className="block text-cw-secondary mb-1">Delivery Address *</label>
                <textarea
                  required
                  rows={2}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Street, City, Zip Code"
                  className="w-full bg-cw-surface border border-cw-border rounded-xl px-3 py-2 text-cw-primary focus:outline-none focus:border-cw-accent"
                />
              </div>

              <div>
                <label className="block text-cw-secondary mb-1.5">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Cash on Delivery')}
                    className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-all ${
                      paymentMethod === 'Cash on Delivery'
                        ? 'border-cw-accent bg-cw-accent/15 text-cw-accent'
                        : 'border-cw-border bg-cw-surface text-cw-secondary'
                    }`}
                  >
                    <Banknote className="w-4 h-4" />
                    <span>Cash on Delivery</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Card')}
                    className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-all ${
                      paymentMethod === 'Card'
                        ? 'border-cw-accent bg-cw-accent/15 text-cw-accent'
                        : 'border-cw-border bg-cw-surface text-cw-secondary'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Credit / Debit Card</span>
                  </button>
                </div>
              </div>

              {/* Order Summary box */}
              <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60 flex items-center justify-between text-xs font-mono">
                <span className="text-cw-secondary">Total ({cart.length} unique parts):</span>
                <span className="text-base font-bold text-cw-accent">${cartTotal.toFixed(2)}</span>
              </div>

              <button
                type="submit"
                disabled={isSubmittingOrder}
                className="w-full py-3 rounded-xl bg-cw-accent hover:bg-cw-accent-hover text-cw-bg font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                {isSubmittingOrder ? (
                  <span>Processing Order...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Place Order</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Order Confirmation Modal */}
      {orderConfirmed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md cw-card-elevated p-6 border border-cw-accent/50 rounded-2xl shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-cw-accent/20 border border-cw-accent text-cw-accent flex items-center justify-center mx-auto">
              <CheckCircle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="text-xl font-bold text-cw-primary">Order Placed Successfully!</h3>
              <p className="text-xs text-cw-secondary">
                Thank you for your order, {orderConfirmed.customerName}. Your auto parts are being processed.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-cw-surface border border-cw-border/80 text-left space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-cw-muted">Order ID:</span>
                <span className="font-bold text-cw-accent">{orderConfirmed.invoice_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cw-muted">Payment:</span>
                <span className="text-cw-primary">{orderConfirmed.payment_method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-cw-muted">Total:</span>
                <span className="font-bold text-cw-primary">${Number(orderConfirmed.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  const inv = orderConfirmed.invoice_number;
                  setOrderConfirmed(null);
                  if (onNavigateToTracking) {
                    onNavigateToTracking(inv);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-cw-accent hover:bg-cw-accent-hover text-cw-bg font-bold text-xs flex items-center justify-center gap-1.5 shadow"
              >
                <Clock className="w-4 h-4" />
                <span>Track This Order</span>
              </button>

              <button
                onClick={() => setOrderConfirmed(null)}
                className="px-4 py-2.5 rounded-xl bg-cw-surface border border-cw-border text-cw-secondary hover:text-cw-primary text-xs font-semibold"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Details Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl cw-card-elevated p-6 border border-cw-border rounded-2xl shadow-2xl space-y-4">
            <div className="flex items-start justify-between border-b border-cw-border pb-3">
              <div>
                <span className="text-[11px] font-mono text-cw-accent font-semibold">
                  Part #{selectedProduct.part_number}
                </span>
                <h3 className="text-lg font-bold text-cw-primary">{selectedProduct.product_name}</h3>
              </div>
              <button
                onClick={() => setSelectedProduct(null)}
                className="text-cw-muted hover:text-cw-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60">
                <span className="text-cw-muted block text-[10px]">OEM NUMBER</span>
                <span className="font-mono font-semibold text-cw-primary">
                  {selectedProduct.oem_number || "Universal Spec"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60">
                <span className="text-cw-muted block text-[10px]">CATEGORY LEVEL</span>
                <span className="font-semibold text-cw-primary">
                  {selectedProduct.category_name || "Auto Parts"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60">
                <span className="text-cw-muted block text-[10px]">CONDITION</span>
                <span className="font-semibold text-cw-primary">{selectedProduct.product_condition}</span>
              </div>
              <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60">
                <span className="text-cw-muted block text-[10px]">WARRANTY</span>
                <span className="font-semibold text-cw-primary">
                  {selectedProduct.warranty || "Standard Manufacturer Warranty"}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cw-surface border border-cw-border/60 text-xs">
              <span className="text-cw-muted block text-[10px] mb-1">SPECIFICATIONS & FITMENT</span>
              <p className="text-cw-secondary leading-relaxed">
                Precision-engineered automotive grade replacement part. Meets or exceeds OEM standards for durability, thermal tolerance, and high-performance safety.
              </p>
            </div>

            <div className="pt-3 border-t border-cw-border flex items-center justify-between">
              <div>
                <span className="text-[10px] text-cw-muted block">Direct Price</span>
                <span className="text-2xl font-bold font-mono text-cw-accent">
                  ${selectedProduct.selling_price.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    addToCart(selectedProduct, 1);
                    setSelectedProduct(null);
                  }}
                  disabled={selectedProduct.available_quantity <= 0}
                  className="px-5 py-2.5 rounded-xl bg-cw-accent hover:bg-cw-accent-hover disabled:opacity-40 text-cw-bg font-bold text-xs flex items-center gap-1.5 shadow"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Shopping Cart</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
