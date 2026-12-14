import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useInventory from "./hooks/useInventory.js";
import ToastProvider from "./components/ToastProvider.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Topbar from "./components/Topbar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Products from "./pages/Products.jsx";
import Inventory from "./pages/Inventory.jsx";
import Sales from "./pages/Sales.jsx";
import Reports from "./pages/Reports.jsx";
import { NAV, PAGE_IDS } from "./config/nav.js";
import { getAlertProducts } from "./utils/format.js";
import { AuthProvider, useAuth } from "./context/auth.jsx";
import Shop from "./pages/Shop.jsx";
import AuthPage from "./pages/AuthPage.jsx";

function readHash() {
  const id = window.location.hash.replace(/^#\/?/, "");
  return PAGE_IDS.includes(id) ? id : "dashboard";
}

function App() {
  const [theme, setTheme] = useState(() => {
    try { return localStorage.getItem("smartstock-theme") || "light"; }
    catch { return "light"; }
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("smartstock-theme", theme); } catch { /* storage may be disabled */ }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => current === "dark" ? "light" : "dark");
  }, []);

  return <AuthProvider><AuthenticatedApp theme={theme} onToggleTheme={toggleTheme} /></AuthProvider>;
}

function AuthenticatedApp({ theme, onToggleTheme }) {
  const { user, loading, logout } = useAuth();
  if (loading) return <div className="auth-loading">Loading your SmartStock workspace…</div>;
  if (!user) return <AuthPage theme={theme} onToggleTheme={onToggleTheme} />;
  if (user.role !== "admin") return <Shop user={user} onLogout={logout} theme={theme} onToggleTheme={onToggleTheme} />;
  return <DashboardApp user={user} onLogout={logout} theme={theme} onToggleTheme={onToggleTheme} />;
}

function DashboardApp({ user, onLogout, theme, onToggleTheme }) {
  const data = useInventory();
  const [page, setPage] = useState(readHash);
  const [params, setParams] = useState({});
  const [navKey, setNavKey] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const pendingParams = useRef({});

  const applyRoute = useCallback((id, routeParams) => {
    setPage(id);
    setParams(routeParams);
    setNavKey((key) => key + 1);
    setMenuOpen(false);
  }, []);

  // Hash routing: #/products etc. Refresh and back/forward keep working.
  useEffect(() => {
    function onHashChange() {
      applyRoute(readHash(), pendingParams.current);
      pendingParams.current = {};
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [applyRoute]);

  const navigate = useCallback(
    (id, routeParams = {}) => {
      const target = `#/${id}`;
      if (window.location.hash === target) {
        applyRoute(id, routeParams);
      } else {
        pendingParams.current = routeParams;
        window.location.hash = target;
      }
    },
    [applyRoute],
  );

  useEffect(() => {
    const current = NAV.find((item) => item.id === page);
    document.title = `${current ? current.title : "SmartStock"} - SmartStock`;
    window.scrollTo(0, 0);
  }, [page, navKey]);

  const alerts = useMemo(() => getAlertProducts(data.products), [data.products]);
  const connected = !data.loading && !data.productsError && !data.salesError;

  return (
    <ToastProvider>
      <div className="app">
        <Sidebar
          page={page}
          onNavigate={navigate}
          open={menuOpen}
          onClose={() => setMenuOpen(false)}
          alertCount={alerts.length}
          connected={connected}
          lastSynced={data.lastSynced}
        />

        <div className="app-main">
          <Topbar
            onMenu={() => setMenuOpen(true)}
            alerts={alerts}
            onRefresh={data.refresh}
            refreshing={data.refreshing}
            onNavigate={navigate}
            user={user}
            onLogout={onLogout}
            theme={theme}
            onToggleTheme={onToggleTheme}
          />

          <main className="content" key={navKey}>
            {page === "dashboard" && (
              <Dashboard
                products={data.products}
                sales={data.sales}
                loading={data.loading}
                errors={[data.productsError, data.salesError]}
                onRetry={data.refresh}
                onNavigate={navigate}
              />
            )}

            {page === "products" && (
              <Products
                products={data.products}
                loading={data.loading}
                error={data.productsError}
                onRetry={data.refresh}
                onAdd={data.addProduct}
                onUpdate={data.updateProduct}
                onDelete={data.deleteProduct}
                initialSearch={params.search || ""}
                openAdd={Boolean(params.openAdd)}
              />
            )}

            {page === "inventory" && (
              <Inventory
                products={data.products}
                loading={data.loading}
                error={data.productsError}
                onRetry={data.refresh}
                onNavigate={navigate}
              />
            )}

            {page === "sales" && (
              <Sales
                products={data.products}
                sales={data.sales}
                loading={data.loading}
                errors={[data.productsError, data.salesError]}
                onRetry={data.refresh}
                onCreateOrder={data.createOrder}
              />
            )}

            {page === "reports" && (
              <Reports
                products={data.products}
                sales={data.sales}
                loading={data.loading}
                errors={[data.productsError, data.salesError]}
                onRetry={data.refresh}
              />
            )}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

export default App;
