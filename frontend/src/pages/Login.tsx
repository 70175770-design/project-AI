import React, { useState } from 'react';
import { Car, Lock, User as UserIcon, AlertCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

export const Login: React.FC = () => {
  const { login, demoLogin } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'manager' | 'staff'>('staff');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isRegister) {
        await authApi.register({
          username,
          email,
          full_name: fullName,
          password,
          role
        });
        const form = new FormData();
        form.append('username', username);
        form.append('password', password);
        const res = await authApi.login(form);
        login(res.data.access_token, {
          id: 99,
          username: res.data.username,
          email,
          full_name: res.data.full_name,
          role: res.data.role as any,
          is_active: true,
          created_at: new Date().toISOString()
        });
      } else {
        const form = new FormData();
        form.append('username', username);
        form.append('password', password);
        const res = await authApi.login(form);
        login(res.data.access_token, {
          id: 1,
          username: res.data.username,
          email: `${res.data.username}@autostock.com`,
          full_name: res.data.full_name,
          role: res.data.role as any,
          is_active: true,
          created_at: new Date().toISOString()
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Authentication failed. Check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-navy flex items-center justify-center p-4 relative overflow-hidden select-none">
      {/* Background glowing gradients with theme colors */}
      <div className="absolute top-1/4 -left-48 w-96 h-96 bg-teal-blue/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-48 w-96 h-96 bg-steel-blue/25 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Brand Logo & Name */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-tr from-steel-blue via-teal-blue to-mint-green p-0.5 shadow-xl shadow-teal-blue/20 items-center justify-center">
            <div className="w-full h-full bg-dark-navy rounded-[14px] flex items-center justify-center">
              <Car className="w-7 h-7 text-teal-blue" />
            </div>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white flex items-center justify-center gap-1.5">
            AutoStock
          </h1>
          <p className="text-xs text-slate-400 font-mono tracking-wider uppercase">
            Smart Auto Parts & Accessories Inventory System
          </p>
        </div>

        {/* Auth Form Card */}
        <div className="card-glow p-8 rounded-2xl shadow-2xl space-y-5">
          <div className="flex border-b border-steel-blue/80 pb-3 justify-between items-center">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              {isRegister ? 'Create Account' : 'Authorized Sign In'}
            </h2>
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError(null);
              }}
              className="text-xs text-teal-blue hover:text-mint-green hover:underline font-semibold"
            >
              {isRegister ? 'Already have account? Sign in' : 'Need account? Register'}
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {isRegister && (
              <>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Vance"
                    className="w-full px-3.5 py-2.5 bg-dark-navy border border-steel-blue rounded-xl text-white focus:outline-none focus:border-teal-blue"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@autostock.com"
                    className="w-full px-3.5 py-2.5 bg-dark-navy border border-steel-blue rounded-xl text-white focus:outline-none focus:border-teal-blue"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1 font-semibold">System Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-dark-navy border border-steel-blue rounded-xl text-white focus:outline-none focus:border-teal-blue"
                  >
                    <option value="staff">Staff (POS & Inquiries)</option>
                    <option value="manager">Manager (Inventory, Purchases & Pricing)</option>
                    <option value="admin">Administrator (Full System Access)</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Username or Email</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or manager or staff"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-dark-navy border border-steel-blue rounded-xl text-white focus:outline-none focus:border-teal-blue font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-300 mb-1 font-semibold">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-dark-navy border border-steel-blue rounded-xl text-white focus:outline-none focus:border-teal-blue font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-teal-blue to-steel-blue hover:from-teal-blue/90 hover:to-steel-blue/90 text-mint-green font-bold text-xs shadow-lg shadow-teal-blue/20 transition-all flex items-center justify-center gap-2 border border-teal-blue/40"
            >
              <span>{loading ? "Verifying..." : isRegister ? "Complete Registration" : "Sign In to AutoStock"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Logins Box */}
          <div className="pt-4 border-t border-steel-blue/80">
            <p className="text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2.5 text-center">
              ⚡ Quick Demo One-Click Login
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => demoLogin('admin')}
                className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold transition-all text-center"
              >
                <span className="block text-[10px] opacity-70">Role</span>
                Admin
              </button>
              <button
                type="button"
                onClick={() => demoLogin('manager')}
                className="p-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-bold transition-all text-center"
              >
                <span className="block text-[10px] opacity-70">Role</span>
                Manager
              </button>
              <button
                type="button"
                onClick={() => demoLogin('staff')}
                className="p-2 rounded-xl bg-teal-blue/20 hover:bg-teal-blue/30 border border-teal-blue/40 text-mint-green text-xs font-bold transition-all text-center"
              >
                <span className="block text-[10px] opacity-70">Role</span>
                Staff
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
