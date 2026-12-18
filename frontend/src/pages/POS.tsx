import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Search,
  Barcode,
  Trash2,
  Plus,
  Minus,
  CreditCard,
  Banknote,
  Building,
  CheckCircle,
  Car,
  User,
  Percent,
  Receipt,
  X
} from 'lucide-react';
import { productsApi, customersApi, salesApi } from '../services/api';
import { Product, Customer, Sale } from '../types';
import { InvoiceModal } from '../components/InvoiceModal';

interface CartItem {
  product: Product;
  quantity: number;
  unit_price: number;
}

export const POS: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<number | undefined>();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [notes, setNotes] = useState<string>('');

  // Checkout Success / Invoice
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, cRes] = await Promise.all([
          productsApi.list(),
          customersApi.list()
        ]);
        setProducts(pRes.data);
        setCustomers(cRes.data);
      } catch (err) {
        console.error("Failed to load POS data:", err);
      }
    };
    load();
  }, []);

  const addToCart = (product: Product) => {
    if (product.available_quantity <= 0) {
      alert("This item is currently out of stock.");
      return;
    }

    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.available_quantity) {
          alert(`Cannot add more than ${product.available_quantity} available units.`);
          return prev;
        }
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1, unit_price: product.selling_price }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.product.id === productId) {
            const newQty = item.quantity + delta;
            if (newQty > item.product.available_quantity) {
              alert(`Maximum available stock is ${item.product.available_quantity} units.`);
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: number) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  // Barcode enter scanner simulation
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = products.find(
      p => (p.barcode && p.barcode.toLowerCase() === barcodeInput.toLowerCase().trim()) ||
           p.part_number.toLowerCase() === barcodeInput.toLowerCase().trim()
    );

    if (matched) {
      addToCart(matched);
      setBarcodeInput('');
    } else {
      alert(`No product found with barcode or part # "${barcodeInput}"`);
    }
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.quantity * item.unit_price, 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100; // 5% configurable tax
  const total = Math.max(0, subtotal - discount + tax);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert("Cart is empty.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customer_id: selectedCustomer,
        items: cart.map(item => ({
          product_id: item.product.id,
          quantity: item.quantity,
          unit_price: item.unit_price
        })),
        discount_amount: discount,
        tax_amount: tax,
        payment_method: paymentMethod,
        notes: notes || "POS counter transaction"
      };

      const res = await salesApi.create(payload);
      setCompletedSale(res.data);
      setIsInvoiceOpen(true);

      // Clear cart
      setCart([]);
      setDiscount(0);
      setNotes('');

      // Refresh product list stock
      const pRes = await productsApi.list();
      setProducts(pRes.data);
    } catch (err: any) {
      alert(err.response?.data?.detail || "Checkout failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredProducts = products.filter(p => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.product_name.toLowerCase().includes(q) ||
      p.part_number.toLowerCase().includes(q) ||
      (p.oem_number && p.oem_number.toLowerCase().includes(q))
    );
  });

  return (
    <div className="p-6 max-w-7xl mx-auto h-[calc(100vh-4rem)] flex flex-col space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-navy-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <ShoppingCart className="w-6 h-6 text-emerald-400" />
          <h1 className="text-xl font-black text-white">Point of Sale (POS) Terminal</h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            RAPID CHECKOUT
          </span>
        </div>

        {/* Barcode Quick Scanner Form */}
        <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-2">
          <div className="relative w-64">
            <Barcode className="w-4 h-4 text-cyan-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan Barcode / Enter Part #..."
              className="w-full pl-9 pr-3 py-1.5 bg-navy-950 border border-navy-700 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 font-mono"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-navy-800 hover:bg-navy-700 text-cyan-300 text-xs font-semibold border border-navy-700"
          >
            Scan Item
          </button>
        </form>
      </div>

      {/* Main Split Layout: Products Grid (Left) + Cart & Checkout (Right) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        {/* Left Side: Product Selector (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-3 min-h-0">
          <div className="relative shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search catalog by name, category, or part number..."
              className="w-full pl-9 pr-4 py-2 bg-navy-900 border border-navy-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 font-sans"
            />
          </div>

          {/* Product Items Grid */}
          <div className="flex-1 overflow-y-auto pr-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredProducts.map((p) => {
              const inCart = cart.find(i => i.product.id === p.id);
              const isOut = p.available_quantity <= 0;

              return (
                <div
                  key={p.id}
                  onClick={() => !isOut && addToCart(p)}
                  className={`card-glow p-3 rounded-xl flex flex-col justify-between cursor-pointer transition-all select-none ${
                    isOut ? 'opacity-40 cursor-not-allowed' : 'hover:border-cyan-400/50 hover:scale-[1.01]'
                  } ${inCart ? 'ring-1 ring-cyan-500/40 bg-navy-800/80' : ''}`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1 mb-2">
                      <span className="text-[10px] font-mono text-cyan-400 truncate font-semibold">
                        {p.part_number}
                      </span>
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.2 rounded ${
                        isOut ? 'bg-red-500/20 text-red-300' : 'bg-emerald-500/10 text-emerald-300'
                      }`}>
                        {isOut ? 'OUT' : `${p.available_quantity} left`}
                      </span>
                    </div>

                    <h4 className="font-bold text-xs text-white line-clamp-2 leading-tight">
                      {p.product_name}
                    </h4>
                  </div>

                  <div className="mt-3 pt-2 border-t border-navy-800 flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-emerald-400">
                      ${p.selling_price.toFixed(2)}
                    </span>
                    {inCart ? (
                      <span className="px-2 py-0.5 rounded-full bg-cyan-500 text-navy-950 font-bold text-[10px]">
                        x{inCart.quantity}
                      </span>
                    ) : (
                      <span className="p-1 rounded-md bg-navy-800 text-slate-300 hover:text-white">
                        <Plus className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Cart Summary & Payment Drawer (5 cols) */}
        <div className="lg:col-span-5 card-glow rounded-2xl flex flex-col h-full overflow-hidden p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-navy-800 pb-3 shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-sm text-white">Current Order Cart</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                {cart.reduce((a, b) => a + b.quantity, 0)} ITEMS
              </span>
            </div>
            {cart.length > 0 && (
              <button
                onClick={() => setCart([])}
                className="text-xs text-red-400 hover:underline flex items-center gap-1 font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear
              </button>
            )}
          </div>

          {/* Customer Selection */}
          <div className="shrink-0">
            <label className="block text-[11px] font-mono text-slate-400 mb-1 flex items-center gap-1">
              <User className="w-3 h-3 text-cyan-400" /> Customer Account (Optional)
            </label>
            <select
              value={selectedCustomer || ''}
              onChange={(e) => setSelectedCustomer(e.target.value ? Number(e.target.value) : undefined)}
              className="w-full px-3 py-2 bg-navy-950 border border-navy-700 rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
            >
              <option value="">Walk-in Customer (Guest)</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
              ))}
            </select>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <ShoppingCart className="w-8 h-8 text-slate-600 mb-2" />
                <span>Cart is empty. Click parts on the left to add.</span>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="p-2.5 rounded-xl bg-navy-950/70 border border-navy-800 flex items-center justify-between text-xs"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <p className="font-bold text-white truncate">{item.product.product_name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      ${item.unit_price.toFixed(2)} each • {item.product.part_number}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 bg-navy-900 border border-navy-700 rounded-lg p-0.5">
                      <button
                        onClick={() => updateQuantity(item.product.id, -1)}
                        className="p-1 rounded text-slate-400 hover:text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-mono font-bold text-white text-xs">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.product.id, 1)}
                        className="p-1 rounded text-slate-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="w-14 text-right font-mono font-bold text-emerald-400">
                      ${(item.quantity * item.unit_price).toFixed(2)}
                    </span>

                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="p-1 text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment Method Selector */}
          <div className="shrink-0 space-y-1.5 pt-2 border-t border-navy-800">
            <span className="text-[10px] font-mono text-slate-400 uppercase">Payment Method</span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'Cash', label: 'Cash', icon: Banknote },
                { id: 'Card', label: 'Card / POS', icon: CreditCard },
                { id: 'Bank Transfer', label: 'Bank', icon: Building },
              ].map((m) => {
                const Icon = m.icon;
                const isSelected = paymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPaymentMethod(m.id)}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-all ${
                      isSelected
                        ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 font-bold'
                        : 'bg-navy-950 border-navy-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary Financial Breakdown */}
          <div className="shrink-0 space-y-1.5 text-xs bg-navy-950/80 p-3 rounded-xl border border-navy-800 font-mono">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal:</span>
              <span className="text-white">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-slate-400">
              <span className="flex items-center gap-1">Discount ($):</span>
              <input
                type="number"
                min="0"
                step="0.5"
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-20 px-2 py-0.5 bg-navy-900 border border-navy-700 rounded text-right text-emerald-400 text-xs font-mono"
              />
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tax (5%):</span>
              <span className="text-white">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-cyan-400 border-t border-navy-800 pt-2">
              <span>Grand Total:</span>
              <span>${total.toFixed(2)}</span>
            </div>
          </div>

          {/* Complete Checkout Button */}
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isSubmitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-navy-950 font-black text-sm tracking-wide shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <Receipt className="w-4 h-4" />
            <span>{isSubmitting ? "Processing..." : `Complete Sale • $${total.toFixed(2)}`}</span>
          </button>
        </div>
      </div>

      {/* Invoice Receipt Modal */}
      <InvoiceModal
        sale={completedSale}
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
      />
    </div>
  );
};
