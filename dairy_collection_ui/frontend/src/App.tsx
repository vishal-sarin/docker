import { useEffect, useState } from 'react';
import {
  BarChart3,
  Calculator,
  Droplets,
  IndianRupee,
  LayoutDashboard,
  Settings,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { api } from './api/client';
import { translations } from './i18n/translations';
import type { CollectionEntry, DairySettings, DashboardData, Farmer, Language } from './types';
import { DashboardView } from './components/DashboardView';
import { CollectionView } from './components/CollectionView';
import { FarmersView } from './components/FarmersView';
import { RateChartView } from './components/RateChartView';
import { SalesView } from './components/SalesView';
import { BillingView } from './components/BillingView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { ReceiptModal } from './components/ReceiptModal';

type Tab =
  | 'dashboard'
  | 'collection'
  | 'farmers'
  | 'rates'
  | 'sales'
  | 'billing'
  | 'reports'
  | 'settings';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [tab, setTab] = useState<Tab>('collection');
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [settings, setSettings] = useState<DairySettings | null>(null);
  const [slipEntry, setSlipEntry] = useState<CollectionEntry | null>(null);

  const t = translations[lang];

  const loadAll = async () => {
    try {
      const [d, f, s] = await Promise.all([
        api.getDashboard(),
        api.getFarmers(),
        api.getSettings(),
      ]);
      setDashboard(d);
      setFarmers(f);
      setSettings(s);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: t.navDashboard, icon: <LayoutDashboard size={18} /> },
    { id: 'collection', label: t.navCollection, icon: <Droplets size={18} /> },
    { id: 'farmers', label: t.navFarmers, icon: <Users size={18} /> },
    { id: 'rates', label: t.navRates, icon: <Calculator size={18} /> },
    { id: 'sales', label: t.navSales, icon: <ShoppingBag size={18} /> },
    { id: 'billing', label: t.navBilling, icon: <IndianRupee size={18} /> },
    { id: 'reports', label: t.navReports, icon: <BarChart3 size={18} /> },
    { id: 'settings', label: t.navSettings, icon: <Settings size={18} /> },
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">AM</div>
          <div>
            <h1>{t.appTitle}</h1>
            <p>{t.appSubtitle}</p>
          </div>
        </div>
        <nav className="nav-list">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <div className="topbar-title">{settings?.dairy_name || t.appTitle}</div>
            <div className="topbar-sub">{settings?.address || t.appSubtitle}</div>
          </div>
          <div className="lang-switcher">
            <button
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              English
            </button>
            <button
              className={`lang-btn ${lang === 'hi' ? 'active' : ''}`}
              onClick={() => setLang('hi')}
            >
              हिंदी
            </button>
            <button
              className={`lang-btn ${lang === 'gu' ? 'active' : ''}`}
              onClick={() => setLang('gu')}
            >
              ગુજરાતી
            </button>
          </div>
        </header>

        <main className="content">
          {tab === 'dashboard' && (
            <DashboardView
              data={dashboard}
              t={t}
              onPrintSlip={(entry) => setSlipEntry(entry)}
            />
          )}
          {tab === 'collection' && (
            <CollectionView
              farmers={farmers}
              t={t}
              onSaved={(entry, printAfter) => {
                api.getDashboard().then(setDashboard);
                if (printAfter) setSlipEntry(entry);
              }}
            />
          )}
          {tab === 'farmers' && (
            <FarmersView farmers={farmers} t={t} onRefresh={loadAll} />
          )}
          {tab === 'rates' && <RateChartView t={t} />}
          {tab === 'sales' && <SalesView t={t} />}
          {tab === 'billing' && <BillingView t={t} />}
          {tab === 'reports' && <ReportsView t={t} />}
          {tab === 'settings' && (
            <SettingsView
              settings={settings}
              t={t}
              onUpdated={(s) => {
                setSettings(s);
                setLang(s.default_language);
              }}
            />
          )}
        </main>
      </div>

      <ReceiptModal
        entry={slipEntry}
        settings={settings}
        t={t}
        onClose={() => setSlipEntry(null)}
      />
    </div>
  );
}
