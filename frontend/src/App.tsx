import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { Dashboard } from './pages/Dashboard';
import { Products } from './pages/Products';
import { VehicleCompatibility } from './pages/VehicleCompatibility';
import { Inventory } from './pages/Inventory';
import { POS } from './pages/POS';
import { Purchases } from './pages/Purchases';
import { Suppliers } from './pages/Suppliers';
import { Customers } from './pages/Customers';
import { DemandAnalytics } from './pages/DemandAnalytics';
import { Reports } from './pages/Reports';
import { Notifications } from './pages/Notifications';
import { Login } from './pages/Login';
import { notificationsApi } from './services/api';

export const App: React.FC = () => {
  const { user, token, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const fetchUnread = async () => {
    if (!token) return;
    try {
      const res = await notificationsApi.getUnreadCount();
      setUnreadCount(res.data.unread_count);
    } catch (err) {
      // ignore
    }
  };

  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000); // 30s background poll
    return () => clearInterval(interval);
  }, [token]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-dark-navy flex items-center justify-center text-teal-blue">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-teal-blue border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono tracking-widest uppercase text-mint-green">LOADING AUTOSTOCK...</span>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return <Login />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'products':
        return <Products />;
      case 'vehicles':
        return <VehicleCompatibility />;
      case 'inventory':
        return <Inventory />;
      case 'pos':
        return <POS />;
      case 'purchases':
        return <Purchases />;
      case 'suppliers':
        return <Suppliers />;
      case 'customers':
        return <Customers />;
      case 'demand-analytics':
        return <DemandAnalytics />;
      case 'reports':
        return <Reports />;
      case 'notifications':
        return <Notifications onRefreshUnread={fetchUnread} />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <div className="flex h-screen bg-dark-navy text-slate-100 overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        unreadCount={unreadCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Navbar */}
        <Navbar
          onNavigate={setCurrentPage}
          unreadCount={unreadCount}
          onRefreshNotifications={fetchUnread}
        />

        {/* Dynamic Page Container */}
        <main className="flex-1 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};
