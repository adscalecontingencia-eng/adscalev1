import { useTranslation } from 'react-i18next';
import { tr } from '@/i18n';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Route, Routes, Navigate, useLocation } from "react-router-dom";
import { canStaffOpen } from "@/lib/staff-permissions";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import Financial from "./pages/Financial";
import Support from "./pages/Support";
import UsersPage from "./pages/UsersPage";
import MetaConnections from "./pages/MetaConnections";
import MetaApps from "./pages/MetaApps";
import AdsDashboard from "./pages/AdsDashboard";
import SalesAdsDashboard from "./pages/SalesAdsDashboard";
import SalesStock from "./pages/SalesStock";
import AssetMap from "./pages/AssetMap";
import PagesAdmin from "./pages/Pages";
import BlockLog from "./pages/BlockLog";
import ClientDashboard from "./pages/ClientDashboard";
import DashboardLayout from "./components/DashboardLayout";
import NotFound from "./pages/NotFound";
import NotificationSettings from "./pages/NotificationSettings";
import Signup from "./pages/Signup";
import AgencySignup from "./pages/AgencySignup";
import MarketplaceSignup from "./pages/MarketplaceSignup";
import AccessLogs from "./pages/AccessLogs";
import AuditLog from "./pages/AuditLog";
import ClientsAuthAudit from "./pages/ClientsAuthAudit";
import Partners from "./pages/Partners";
import PartnerSignup from "./pages/PartnerSignup";
import PartnerDashboard from "./pages/PartnerDashboard";
import Marketplace from "./pages/Marketplace";
import MarketplaceAssets from "./pages/MarketplaceAssets";
import MarketplaceProducts from "./pages/MarketplaceProducts";
import AdminMarketplace from "./pages/AdminMarketplace";
import MyOrders from "./pages/MyOrders";
import CompleteSignup from "./pages/CompleteSignup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import CheckoutPixTest from "./pages/CheckoutPixTest";
import MyPixOrders from "./pages/MyPixOrders";
import MyWallet from "./pages/MyWallet";
import AdminPayments from "./pages/AdminPayments";
import AdminAudit from "./pages/AdminAudit";
import ManualAdjustments from "./pages/ManualAdjustments";
import WeeklyInvoices from "./pages/WeeklyInvoices";
import SupportInbox from "./pages/SupportInbox";

import TermsAudit from "./pages/TermsAudit";
import AdminWebhookLogs from "./pages/AdminWebhookLogs";
import MarketplaceProfile from "./pages/MarketplaceProfile";
import MarketplaceClients from "./pages/MarketplaceClients";
import AdminMarketplaceAssets from "./pages/AdminMarketplaceAssets";
import AdminTracking from "./pages/AdminTracking";
import AluguelDeContas from "./pages/AluguelDeContas";
import RentalAccounts from "./pages/RentalAccounts";
import EscolhaSeuModelo from "./pages/EscolhaSeuModelo";
import Obrigado from "./pages/Obrigado";
import EstruturaAds from "./pages/EstruturaAds";
import PartnerBanners from "./pages/PartnerBanners";
import ReferralStatementPage from "./pages/ReferralStatementPage";
import AgencyPanel from "./pages/AgencyPanel";
import AgencyPartners from "./pages/AgencyPartners";
import { ErrorBoundary } from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";

const queryClient = new QueryClient();

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ children, roles }) => {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground text-sm">{tr('common.loading')}</p></div>;
  if (!isAuthenticated) return <Navigate to="/login" />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/login" />;
  return <>{children}</>;
};

// Staff pages outside DashboardLayout still respect the collaborator's enabled sections.
const StaffSectionGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const location = useLocation();
  if (user?.role === 'support' && !canStaffOpen(user, location.pathname)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
};

const defaultRouteForRole = (role?: string) => {
  switch (role) {
    case 'client': return '/client-dashboard';
    case 'partner': return '/partner-dashboard';
    case 'admin':
    case 'support': return '/dashboard';
    case 'marketplace_client': return '/marketplace';
    default: return '/marketplace';
  }
};

const RoleHome: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground text-sm">{tr('common.loading')}</p></div>;
  return <Navigate to={defaultRouteForRole(user?.role)} replace />;
};

const MarketplaceGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><p className="text-muted-foreground text-sm">{tr('common.loading')}</p></div>;
  if (user && (user.role === 'client' || user.role === 'partner')) {
    return <Navigate to={defaultRouteForRole(user.role)} replace />;
  }
  return <>{children}</>;
};

const AdminRoutes = () => (
  <ProtectedRoute roles={['admin', 'support']}>
    <DashboardLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/financial" element={<Financial />} />
        <Route path="/support" element={<Support />} />
        <Route path="/users" element={<UsersPage />} />
      </Routes>
    </DashboardLayout>
  </ProtectedRoute>
);

// Subscribes to the UI language so switching languages re-renders every screen.
const AppRoutes = () => {
  useTranslation();
  return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/cadastro-agencia" element={<AgencySignup />} />
        <Route path="/cadastro" element={<AgencySignup />} />
        <Route path="/agency-signup" element={<AgencySignup />} />
        <Route path="/completar-cadastro" element={<CompleteSignup />} />
        <Route path="/marketplace-signup" element={<MarketplaceSignup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/marketplace" element={<MarketplaceGate><Marketplace /></MarketplaceGate>} />
        <Route path="/aluguel-de-contas" element={<AluguelDeContas />} />
        <Route path="/rental-accounts" element={<RentalAccounts />} />
        <Route path="/account-rental" element={<Navigate to="/rental-accounts" replace />} />
        <Route path="/inicio" element={<EscolhaSeuModelo />} />
        <Route path="/escolha-seu-modelo" element={<Navigate to="/inicio" replace />} />
        <Route path="/obrigado" element={<Obrigado />} />
        <Route path="/estrutura-ads" element={<EstruturaAds />} />
        <Route path="/marketplace/ativos" element={<MarketplaceGate><MarketplaceAssets /></MarketplaceGate>} />
        <Route path="/marketplace/produtos" element={<MarketplaceGate><MarketplaceProducts /></MarketplaceGate>} />
        <Route path="/checkout-pix-test" element={<CheckoutPixTest />} />
        <Route path="/minhas-compras-pix" element={<ProtectedRoute roles={['marketplace_client','admin','support']}><MyPixOrders /></ProtectedRoute>} />
        <Route path="/minha-carteira" element={<Navigate to="/perfil" replace />} />
        <Route path="/perfil" element={<ProtectedRoute roles={['marketplace_client','admin','support']}><MarketplaceProfile /></ProtectedRoute>} />
        <Route path="/meus-pedidos-marketplace" element={<ProtectedRoute roles={['marketplace_client','admin','support']}><MyPixOrders /></ProtectedRoute>} />
        <Route path="/admin-payments" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AdminPayments /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin-webhook-logs" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AdminWebhookLogs /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin-audit" element={<ProtectedRoute roles={['admin']}><DashboardLayout><AdminAudit /></DashboardLayout></ProtectedRoute>} />
        <Route path="/meus-pedidos" element={<ProtectedRoute roles={['marketplace_client','admin','support']}><MyOrders /></ProtectedRoute>} />
        <Route path="/admin-marketplace" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AdminMarketplace /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/marketplace-assets" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AdminMarketplaceAssets /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin-tracking" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AdminTracking /></DashboardLayout></ProtectedRoute>} />
        <Route path="/marketplace-clients" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><MarketplaceClients /></DashboardLayout></ProtectedRoute>} />
        <Route path="/partner-signup" element={<PartnerSignup />} />
        <Route path="/partner-dashboard" element={<ProtectedRoute roles={['partner']}><PartnerDashboard /></ProtectedRoute>} />
        <Route path="/partners" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><Partners /></DashboardLayout></ProtectedRoute>} />
        <Route path="/" element={<RoleHome />} />
        <Route path="/access-logs" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><AccessLogs /></DashboardLayout></ProtectedRoute>} />
        <Route path="/audit-log" element={<ProtectedRoute roles={['admin']}><DashboardLayout><AuditLog /></DashboardLayout></ProtectedRoute>} />
        <Route path="/terms-audit" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><TermsAudit /></DashboardLayout></ProtectedRoute>} />
        <Route path="/manual-adjustments" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><ManualAdjustments /></DashboardLayout></ProtectedRoute>} />
        <Route path="/faturas-semanais" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><WeeklyInvoices /></DashboardLayout></ProtectedRoute>} />
        <Route path="/central-suporte" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><SupportInbox /></DashboardLayout></ProtectedRoute>} />

        <Route path="/partner-banners" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><PartnerBanners /></DashboardLayout></ProtectedRoute>} />

        <Route path="/clients-auth-audit" element={<ProtectedRoute roles={['admin']}><DashboardLayout><ClientsAuthAudit /></DashboardLayout></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><Dashboard /></DashboardLayout></ProtectedRoute>} />
        <Route path="/clients" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><Clients /></DashboardLayout></ProtectedRoute>} />
        <Route path="/financial" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><Financial /></DashboardLayout></ProtectedRoute>} />
        <Route path="/support" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><Support /></DashboardLayout></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute roles={['admin']}><DashboardLayout><UsersPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/meta-connections" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><MetaConnections /></DashboardLayout></ProtectedRoute>} />
        <Route path="/meta-apps" element={<ProtectedRoute roles={['admin']}><DashboardLayout><MetaApps /></DashboardLayout></ProtectedRoute>} />
        <Route path="/ads-dashboard" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><AdsDashboard /></DashboardLayout></ProtectedRoute>} />
        <Route path="/vendas-ads" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><SalesAdsDashboard /></DashboardLayout></ProtectedRoute>} />
        <Route path="/estoque-vendas" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><SalesStock /></DashboardLayout></ProtectedRoute>} />

        <Route path="/asset-map" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><AssetMap /></DashboardLayout></ProtectedRoute>} />
        <Route path="/pages" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><PagesAdmin /></DashboardLayout></ProtectedRoute>} />
        <Route path="/block-log" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><BlockLog /></DashboardLayout></ProtectedRoute>} />
        <Route path="/notification-settings" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><NotificationSettings /></DashboardLayout></ProtectedRoute>} />
        <Route path="/agencia" element={<ProtectedRoute roles={['client']}><AgencyPanel /></ProtectedRoute>} />
        <Route path="/agencia/cliente/:clientId" element={<ProtectedRoute roles={['client']}><ClientDashboard agencyView /></ProtectedRoute>} />
        <Route path="/agencias-parceiras" element={<ProtectedRoute roles={['admin','support']}><DashboardLayout><AgencyPartners /></DashboardLayout></ProtectedRoute>} />
        <Route path="/client-dashboard" element={<ProtectedRoute roles={['client']}><ClientDashboard /></ProtectedRoute>} />
        <Route path="/dashboard-cliente" element={<Navigate to="/client-dashboard" replace />} />
        <Route path="/painel" element={<Navigate to="/client-dashboard" replace />} />
        <Route path="/painel-cliente" element={<Navigate to="/client-dashboard" replace />} />
        <Route path="/cliente" element={<Navigate to="/client-dashboard" replace />} />

        <Route path="/client-view/:clientId" element={<ProtectedRoute roles={['admin', 'support']}><StaffSectionGuard><ClientDashboard /></StaffSectionGuard></ProtectedRoute>} />
        <Route path="/referral-statement" element={<ProtectedRoute roles={['client']}><ReferralStatementPage /></ProtectedRoute>} />
        <Route path="/extrato-indicacao" element={<Navigate to="/referral-statement" replace />} />
        <Route path="/admin/referral-statement" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><ReferralStatementPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="/admin/referral-statement/:clientId" element={<ProtectedRoute roles={['admin', 'support']}><DashboardLayout><ReferralStatementPage /></DashboardLayout></ProtectedRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <ErrorBoundary>
        <AuthProvider>
          <LanguageProvider>
          <HashRouter>
            <ScrollToTop />
            <AppRoutes />
          </HashRouter>
          </LanguageProvider>
        </AuthProvider>
      </ErrorBoundary>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
