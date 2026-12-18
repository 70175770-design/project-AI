import React, { useState, useEffect } from 'react';
import {
  Car,
  Search,
  CheckCircle2,
  ChevronRight,
  ShieldCheck,
  Tag,
  Boxes,
  RotateCcw,
  Plus
} from 'lucide-react';
import { vehiclesApi } from '../services/api';
import { Vehicle } from '../types';

export const VehicleCompatibility: React.FC = () => {
  const [brands, setBrands] = useState<string[]>([]);
  const [models, setModels] = useState<string[]>([]);
  const [years, setYears] = useState<number[]>([]);
  const [engines, setEngines] = useState<any[]>([]);

  // Wizard state
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number | undefined>();
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | undefined>();

  // Results
  const [compatibleProducts, setCompatibleProducts] = useState<any[]>([]);
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'finder' | 'database'>('finder');

  // Load initial vehicle brands and list
  useEffect(() => {
    const init = async () => {
      try {
        const [bRes, vRes] = await Promise.all([
          vehiclesApi.getBrands(),
          vehiclesApi.list()
        ]);
        setBrands(bRes.data);
        setAllVehicles(vRes.data);
      } catch (err) {
        console.error("Failed to load vehicle brands:", err);
      }
    };
    init();
  }, []);

  // When brand changes, load models
  useEffect(() => {
    if (selectedBrand) {
      vehiclesApi.getModels(selectedBrand).then(res => {
        setModels(res.data);
        setSelectedModel('');
        setYears([]);
        setEngines([]);
        setSelectedYear(undefined);
        setSelectedVehicleId(undefined);
        setCompatibleProducts([]);
      });
    }
  }, [selectedBrand]);

  // When model changes, load years
  useEffect(() => {
    if (selectedBrand && selectedModel) {
      vehiclesApi.getYears(selectedBrand, selectedModel).then(res => {
        setYears(res.data);
        setSelectedYear(undefined);
        setEngines([]);
        setSelectedVehicleId(undefined);
        setCompatibleProducts([]);
      });
    }
  }, [selectedModel]);

  // When year changes, load engine variants
  useEffect(() => {
    if (selectedBrand && selectedModel && selectedYear) {
      vehiclesApi.getEngines(selectedBrand, selectedModel, selectedYear).then(res => {
        setEngines(res.data);
        if (res.data.length > 0) {
          setSelectedVehicleId(res.data[0].id);
        }
      });
    }
  }, [selectedYear]);

  // Search compatible parts
  const handleSearchCompatibility = async () => {
    if (!selectedBrand || !selectedModel) return;
    setIsLoading(true);
    try {
      const res = await vehiclesApi.findCompatibleProducts(
        selectedBrand,
        selectedModel,
        selectedYear,
        selectedVehicleId
      );
      setCompatibleProducts(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const resetWizard = () => {
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedYear(undefined);
    setSelectedVehicleId(undefined);
    setCompatibleProducts([]);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-navy-800">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Car className="w-6 h-6 text-cyan-400" />
            Vehicle Compatibility & Parts Finder
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            4-step precision vehicle selector guaranteeing verified fitment without guesswork
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-navy-900 p-1 rounded-xl border border-navy-700">
          <button
            onClick={() => setActiveTab('finder')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'finder' ? 'bg-cyan-500 text-navy-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Fitment Wizard
          </button>
          <button
            onClick={() => setActiveTab('database')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'database' ? 'bg-cyan-500 text-navy-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Vehicle Database ({allVehicles.length})
          </button>
        </div>
      </div>

      {activeTab === 'finder' ? (
        <>
          {/* 4-Step Finder Wizard Box */}
          <div className="card-glow p-6 rounded-2xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-mono">
                <span className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs">1-4</span>
                Select Vehicle Specification
              </h2>
              <button
                onClick={resetWizard}
                className="text-xs text-slate-400 hover:text-cyan-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Selector</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Step 1: Brand */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-cyan-300 font-mono">
                  1. Car Make / Brand
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-medium"
                >
                  <option value="">Select Brand (e.g. Toyota)</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              {/* Step 2: Model */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-cyan-300 font-mono">
                  2. Car Model
                </label>
                <select
                  disabled={!selectedBrand}
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-medium disabled:opacity-40"
                >
                  <option value="">Select Model (e.g. Corolla)</option>
                  {models.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* Step 3: Manufacturing Year */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-cyan-300 font-mono">
                  3. Production Year
                </label>
                <select
                  disabled={!selectedModel}
                  value={selectedYear || ''}
                  onChange={(e) => setSelectedYear(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-medium disabled:opacity-40"
                >
                  <option value="">Select Year (e.g. 2020)</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Step 4: Engine Variant */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-cyan-300 font-mono">
                  4. Engine & Transmission
                </label>
                <select
                  disabled={!selectedYear || engines.length === 0}
                  value={selectedVehicleId || ''}
                  onChange={(e) => setSelectedVehicleId(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-3.5 py-2.5 bg-navy-950 border border-navy-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-500 font-medium disabled:opacity-40"
                >
                  <option value="">Any Engine Variant</option>
                  {engines.map((eng) => (
                    <option key={eng.id} value={eng.id}>{eng.display_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleSearchCompatibility}
                disabled={!selectedBrand || !selectedModel || isLoading}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-navy-950 font-extrabold text-xs shadow-lg shadow-cyan-500/20 transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Search className="w-4 h-4" />
                <span>Search Compatible Parts & Accessories</span>
              </button>
            </div>
          </div>

          {/* Compatible Parts Results */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                Verified Compatible Catalog Items ({compatibleProducts.length})
              </h3>
              {selectedBrand && selectedModel && (
                <span className="text-xs font-mono px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                  Target: {selectedBrand} {selectedModel} {selectedYear ? `(${selectedYear})` : ''}
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="p-12 text-center text-cyan-400">
                <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                <span className="text-xs font-mono">CROSS-REFERENCING COMPATIBILITY MATRIX...</span>
              </div>
            ) : compatibleProducts.length === 0 ? (
              <div className="card-glow p-12 text-center text-slate-400 rounded-xl">
                <Car className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                <p className="text-sm font-semibold text-slate-300">
                  {selectedBrand ? "No compatible products found for this specific vehicle selection." : "Select a car brand and model above to search compatible parts."}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Example: Select <strong>Toyota</strong> → <strong>Corolla</strong> → <strong>2020</strong> to see ceramic brake pads, oil filters, and Philips LED lights.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {compatibleProducts.map((p) => (
                  <div key={p.id} className="card-glow p-4 rounded-xl flex flex-col justify-between group">
                    <div className="flex gap-3">
                      <img
                        src={p.product_image || 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=400&q=80'}
                        alt={p.product_name}
                        className="w-16 h-16 rounded-lg object-cover bg-navy-950 border border-navy-700 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider">
                          {p.category_name} • {p.brand_name}
                        </span>
                        <h4 className="font-bold text-xs text-white group-hover:text-cyan-300 transition-colors line-clamp-2 mt-0.5">
                          {p.product_name}
                        </h4>
                        <div className="flex items-center gap-2 mt-1 text-[11px] font-mono text-slate-400">
                          <span>Part: <strong className="text-slate-300">{p.part_number}</strong></span>
                          {p.oem_number && <span>| OEM: {p.oem_number}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-navy-800 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-mono">Selling Price</span>
                        <p className="text-sm font-bold text-emerald-400 font-mono">${p.selling_price.toFixed(2)}</p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 uppercase font-mono">Location</span>
                        <p className="text-xs font-mono text-slate-300">{p.warehouse_location || 'A1-S1-B1'}</p>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        p.in_stock ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}>
                        {p.in_stock ? `${p.available_quantity} In Stock` : 'Out of Stock'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Vehicle Database Matrix View */
        <div className="card-glow rounded-xl overflow-hidden">
          <div className="p-4 border-b border-navy-700 bg-navy-950/60 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-sm text-white">Registered Vehicle Models</h3>
              <p className="text-xs text-slate-400">Supported automotive platforms across all Japanese, European, and American makes</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-navy-700 bg-navy-950 text-slate-400 font-mono text-[11px]">
                  <th className="p-3">Make / Brand</th>
                  <th className="p-3">Model</th>
                  <th className="p-3">Year</th>
                  <th className="p-3">Engine Displacement</th>
                  <th className="p-3">Fuel Type</th>
                  <th className="p-3">Transmission</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-800">
                {allVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-navy-800/40">
                    <td className="p-3 font-bold text-white">{v.brand}</td>
                    <td className="p-3 text-slate-200">{v.model}</td>
                    <td className="p-3 font-mono text-cyan-300">{v.manufacturing_year}</td>
                    <td className="p-3 text-slate-300">{v.engine_capacity}</td>
                    <td className="p-3 text-slate-300">{v.engine_type}</td>
                    <td className="p-3 font-mono text-slate-400">{v.transmission}</td>
                    <td className="p-3 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        ACTIVE
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
