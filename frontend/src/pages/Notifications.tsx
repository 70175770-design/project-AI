import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  Trash2,
  AlertTriangle,
  XCircle,
  Info,
  CheckCircle,
  Clock,
  Filter
} from 'lucide-react';
import { notificationsApi } from '../services/api';
import { NotificationItem } from '../types';

interface NotificationsProps {
  onRefreshUnread: () => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ onRefreshUnread }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await notificationsApi.list();
      setNotifications(res.data);
      onRefreshUnread();
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id: number) => {
    try {
      await notificationsApi.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      onRefreshUnread();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      onRefreshUnread();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationsApi.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      onRefreshUnread();
    } catch (err) {
      console.error(err);
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'danger':
        return <XCircle className="w-5 h-5 text-red-400 shrink-0" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />;
      case 'success':
        return <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />;
      default:
        return <Info className="w-5 h-5 text-cyan-400 shrink-0" />;
    }
  };

  const filtered = notifications.filter(n => {
    if (filterType === 'all') return true;
    if (filterType === 'unread') return !n.is_read;
    return n.type === filterType;
  });

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-steel-blue/40">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-mint-green" />
            System Notifications & Alert Center
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Real-time triggers for depleted stock, expiry dates, purchase updates, and safety restock alerts
          </p>
        </div>

        <button
          onClick={handleMarkAllRead}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-steel-blue/40 hover:bg-steel-blue text-mint-green border border-steel-blue text-xs font-semibold transition-all"
        >
          <CheckCheck className="w-4 h-4 text-mint-green" />
          <span>Mark All Read</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-medium">
        {[
          { id: 'all', label: 'All Alerts' },
          { id: 'unread', label: 'Unread Only' },
          { id: 'OUT_OF_STOCK', label: 'Out of Stock' },
          { id: 'LOW_STOCK', label: 'Low Stock' },
          { id: 'RESTOCK_RECOMMENDATION', label: 'Restock Alerts' },
          { id: 'PO_STATUS', label: 'Purchases' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg transition-all shrink-0 ${
              filterType === tab.id
                ? 'bg-teal-blue text-white shadow-md shadow-teal-blue/20 font-bold'
                : 'text-slate-300 hover:text-white bg-dark-navy border border-steel-blue/50 hover:border-teal-blue/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-12 text-center text-teal-blue">Loading alerts...</div>
        ) : filtered.length === 0 ? (
          <div className="card-glow p-12 text-center text-slate-300 rounded-xl">
            <Bell className="w-10 h-10 mx-auto text-slate-500 mb-2" />
            <p className="text-sm font-semibold">No notifications match this filter.</p>
          </div>
        ) : (
          filtered.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-xl flex items-start justify-between gap-4 transition-all border ${
                !n.is_read
                  ? 'border-teal-blue bg-steel-blue/30 shadow-md shadow-dark-navy'
                  : 'border-steel-blue/40 bg-dark-navy/80 opacity-85'
              }`}
            >
              <div className="flex items-start gap-3">
                {getSeverityIcon(n.severity)}
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-white">{n.title}</h3>
                    {!n.is_read && (
                      <span className="w-2 h-2 rounded-full bg-mint-green animate-pulse" />
                    )}
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-navy text-mint-green border border-steel-blue/50">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{n.message}</p>
                  <p className="text-[10px] text-slate-400 font-mono mt-2 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-teal-blue" />
                    <span>{new Date(n.created_at).toLocaleString()}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!n.is_read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    title="Mark read"
                    className="p-1.5 rounded-lg hover:bg-steel-blue/50 text-slate-300 hover:text-mint-green transition-colors"
                  >
                    <CheckCheck className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(n.id)}
                  title="Delete"
                  className="p-1.5 rounded-lg hover:bg-steel-blue/50 text-slate-400 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
