import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  ShoppingCart,
  CheckCheck,
  AlertTriangle,
  Info,
  XCircle,
  Car
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../services/api';
import { NotificationItem } from '../types';

interface NavbarProps {
  onNavigate: (page: string) => void;
  onSearchChange?: (term: string) => void;
  unreadCount: number;
  onRefreshNotifications: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigate,
  onSearchChange,
  unreadCount,
  onRefreshNotifications
}) => {
  const { user } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpenNotifications = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications) {
      try {
        const res = await notificationsApi.list();
        setNotifications(res.data);
      } catch (err) {
        console.error("Failed to fetch notifications:", err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      onRefreshNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'danger':
        return <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />;
      default:
        return <Info className="w-4 h-4 text-teal-blue shrink-0 mt-0.5" />;
    }
  };

  return (
    <header className="h-16 bg-dark-navy/90 backdrop-blur-md border-b border-steel-blue/60 px-6 flex items-center justify-between z-20 sticky top-0">
      {/* Global Search Bar */}
      <div className="flex items-center gap-3 w-96">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search parts by name, OEM, barcode (e.g. Brembo, H11)..."
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-dark-navy border border-steel-blue rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-teal-blue focus:ring-1 focus:ring-teal-blue transition-all font-mono"
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3">
        {/* Quick Launch POS */}
        <button
          onClick={() => onNavigate('pos')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-teal-blue/20 border border-teal-blue/40 text-mint-green hover:bg-teal-blue/30 text-xs font-semibold transition-all shadow-sm"
        >
          <ShoppingCart className="w-4 h-4 text-teal-blue" />
          <span>Quick POS</span>
        </button>

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={handleOpenNotifications}
            className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-steel-blue/40 transition-colors border border-transparent hover:border-steel-blue"
          >
            <Bell className="w-5 h-5 text-teal-blue" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white font-bold text-[10px] flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-dark-navy border border-steel-blue rounded-xl shadow-2xl overflow-hidden z-50">
              <div className="p-3.5 border-b border-steel-blue flex items-center justify-between bg-dark-navy">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-teal-blue" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">Alerts & System Events</span>
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="flex items-center gap-1 text-[11px] text-teal-blue hover:text-mint-green font-medium"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-steel-blue/40">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No active notifications
                  </div>
                ) : (
                  notifications.slice(0, 8).map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-3 text-xs transition-colors hover:bg-steel-blue/30 flex gap-2.5 ${
                        !notif.is_read ? 'bg-steel-blue/20 border-l-2 border-teal-blue' : ''
                      }`}
                    >
                      {getSeverityIcon(notif.severity)}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-slate-200 truncate">{notif.title}</p>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[11px] mt-0.5 line-clamp-2 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-2 border-t border-steel-blue bg-dark-navy text-center">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs text-teal-blue hover:text-mint-green hover:underline font-medium"
                >
                  View all notification history →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Pill */}
        <div className="pl-2 border-l border-steel-blue flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-steel-blue to-teal-blue flex items-center justify-center font-bold text-xs text-mint-green shadow-sm">
            {user?.full_name ? user.full_name[0] : 'U'}
          </div>
        </div>
      </div>
    </header>
  );
};
