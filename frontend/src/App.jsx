import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Sidebar from './components/Sidebar';
import TopUtilityBar from './components/TopUtilityBar';
import Footer from './components/Footer';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import MarketplacePage from './pages/MarketplacePage';
import ProductDetailsPage from './pages/ProductDetailsPage';
import AddResourcePage from './pages/AddResourcePage';
import FairPriceCalculatorPage from './pages/FairPriceCalculatorPage';
import LiveBiddingPage from './pages/LiveBiddingPage';
import ExchangeZonePage from './pages/ExchangeZonePage';
import MyListingsPage from './pages/MyListingsPage';
import ImpactDashboardPage from './pages/ImpactDashboardPage';
import AcademicResourcesPage from './pages/AcademicResourcesPage';
import LabManualsPage from './pages/LabManualsPage';
import MyPurchasesPage from './pages/MyPurchasesPage';
import MyExchangesPage from './pages/MyExchangesPage';
import NotificationsPage from './pages/NotificationsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import NotFoundPage from './pages/NotFoundPage';

function AnimatedAppShell() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    return localStorage.getItem('campus_reloop_sidebar_collapsed') === 'true';
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    localStorage.setItem('campus_reloop_sidebar_collapsed', String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>
      <div
        className={`dashboard-layout${sidebarCollapsed ? ' sidebar-collapsed' : ''}${
          mobileDrawerOpen ? ' mobile-drawer-open' : ''
        }`}
      >
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileDrawerOpen}
          onToggleMobile={() => setMobileDrawerOpen((o) => !o)}
          onCloseMobile={() => setMobileDrawerOpen(false)}
        />

        <div className="main-area">
          <TopUtilityBar />
          <main id="main-content" className="main-content" tabIndex={-1}>
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <Routes location={location}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/marketplace" element={<MarketplacePage />} />
                  <Route path="/items/:id" element={<ProductDetailsPage />} />
                  <Route path="/add-resource" element={<AddResourcePage />} />
                  <Route path="/calculator" element={<FairPriceCalculatorPage />} />
                  <Route path="/bidding" element={<LiveBiddingPage />} />
                  <Route path="/exchange" element={<ExchangeZonePage />} />
                  <Route path="/academic-resources" element={<AcademicResourcesPage />} />
                  <Route path="/lab-manuals" element={<LabManualsPage />} />
                  <Route path="/my-listings" element={<MyListingsPage />} />
                  <Route path="/my-purchases" element={<MyPurchasesPage />} />
                  <Route path="/my-exchanges" element={<MyExchangesPage />} />
                  <Route path="/impact" element={<ImpactDashboardPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </main>
          <Footer />
        </div>
      </div>
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <ToastProvider>
              <AnimatedAppShell />
            </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
