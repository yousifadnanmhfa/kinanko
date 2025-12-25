import React, { useState, useEffect } from 'react';
import Header from './Header';
import ItemsSection from './sections/ItemsSection';
import CustomersSection from './sections/CustomersSection';
import InstallmentsSection from './sections/InstallmentsSection';
import AccountStatement from './sections/AccountStatement';
import StatisticsSection from './sections/StatisticsSection';
import SettingsSection from './sections/SettingsSection';
import {
  Package,
  Users,
  CreditCard,
  FileText,
  BarChart3,
  Settings,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabaseService } from '@/services/supabaseService';

type Section = 'dashboard' | 'items' | 'customers' | 'installments' | 'statement' | 'statistics' | 'settings';

export default function Dashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [pendingInstallments, setPendingInstallments] = useState(0);

  useEffect(() => {
    if (user) {
      loadPendingInstallments();
    }
  }, [user]);

  const loadPendingInstallments = async () => {
    // Only load if user is logged in
    if (!user) {
      setPendingInstallments(0);
      return;
    }
    
    try {
      const installments = await supabaseService.getInstallments();
      const pending = installments.filter(i => i.status === 'pending').length;
      setPendingInstallments(pending);

      // Browser notification if supported
      if (pending > 0 && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('كنانكو - إشعار الأقساط', {
          body: `لديك ${pending} قسط معلق`,
          icon: '/vite.svg',
        });
      }
    } catch {
      // Silently handle errors - network issues or auth errors
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  const navigationButtons = [
    { id: 'items', label: 'الأصناف', icon: Package, color: 'bg-blue-500' },
    { id: 'customers', label: 'العملاء', icon: Users, color: 'bg-purple-500' },
    { id: 'installments', label: 'الأقساط', icon: CreditCard, color: 'bg-pink-500', badge: pendingInstallments },
    { id: 'statement', label: 'كشف الحساب', icon: FileText, color: 'bg-cyan-500' },
    { id: 'statistics', label: 'الإحصائيات', icon: BarChart3, color: 'bg-yellow-500' },
    { id: 'settings', label: 'الإعدادات', icon: Settings, color: 'bg-red-500' },
  ];

  const handleNavigation = (section: Section) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen">
      <div className="container max-w-6xl mx-auto p-4 sm:p-6">
        <Header />

        {activeSection === 'dashboard' && (
          <div className="animate-fadeIn">
            {/* Welcome Card */}
            <div className="card-neo mb-6 bg-gradient-to-r from-[#4361ee] to-[#7209b7] text-white">
              <h2 className="text-2xl font-black mb-2">مرحباً بك، {user?.username}!</h2>
              <p className="text-white text-opacity-90">
                اختر القسم الذي تريد العمل عليه من الأزرار أدناه
              </p>
            </div>

            {/* Navigation Buttons */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {navigationButtons.map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => handleNavigation(btn.id as Section)}
                  className="card-neo hover:shadow-xl hover:-translate-y-1 transition-all duration-300 p-6 relative"
                >
                  <div className={`${btn.color} w-12 h-12 rounded-lg flex items-center justify-center mb-3 mx-auto`}>
                    <btn.icon className="text-white" size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-center">{btn.label}</h3>
                  {btn.badge !== undefined && btn.badge > 0 && (
                    <span className="absolute top-2 left-2 w-6 h-6 bg-[#f44336] text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {btn.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeSection === 'items' && (
          <ItemsSection onBack={() => handleNavigation('dashboard')} />
        )}

        {activeSection === 'customers' && (
          <CustomersSection onBack={() => handleNavigation('dashboard')} />
        )}

        {activeSection === 'installments' && (
          <InstallmentsSection
            onBack={() => handleNavigation('dashboard')}
            onUpdate={loadPendingInstallments}
          />
        )}

        {activeSection === 'statement' && (
          <AccountStatement onBack={() => handleNavigation('dashboard')} />
        )}

        {activeSection === 'statistics' && (
          <StatisticsSection onBack={() => handleNavigation('dashboard')} />
        )}

        {activeSection === 'settings' && (
          <SettingsSection onBack={() => handleNavigation('dashboard')} />
        )}
      </div>
    </div>
  );
}
