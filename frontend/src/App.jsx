import { useEffect, useState } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import Home from './pages/Home';
import HealthTopics from './pages/HealthTopics';
import ConditionDetail from './pages/ConditionDetail';
import Symptoms from './pages/Symptoms';
import HealthcareServices from './pages/HealthcareServices';
import SearchPage from './pages/SearchPage';
import HealthFacts from './pages/HealthFacts';
import MythFacts from './pages/MythFacts';
import AdminLogin from './pages/AdminLogin';
import AdminHealthFacts from './pages/AdminHealthFacts';
import AdminMythFacts from './pages/AdminMythFacts';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import Contact from './pages/Contact';
import ProjectBot from './components/ProjectBot';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('mencare_token');

  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function AdminLayout() {
  return (
    <ProtectedRoute>
      <div className="admin-page-shell">
        <aside className="admin-sidebar">
          <div className="admin-sidebar-header">
            <Link to="/admin/health-facts" className="brand-link">
              MenCare Admin
            </Link>
          </div>

          <nav className="admin-sidebar-nav" aria-label="Admin navigation">
            <NavLink
              to="/admin/health-facts"
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              Health Facts
            </NavLink>
            <NavLink
              to="/admin/myth-facts"
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
            >
              Myth vs Fact
            </NavLink>
          </nav>

          <button
            type="button"
            className="primary-btn admin-logout"
            onClick={() => {
              localStorage.removeItem('mencare_token');
              localStorage.removeItem('mencare_user');
              window.location.href = '/admin/login';
            }}
          >
            Logout
          </button>
        </aside>

        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </ProtectedRoute>
  );
}

const mainNavLinks = [
  { to: '/', label: 'Home', end: true },
  { to: '/health-topics', label: 'Health Topics' },
  { to: '/symptoms', label: 'Symptoms' },
  { to: '/services', label: 'Healthcare Services' },
  { to: '/health-facts', label: 'Health Facts' },
  { to: '/myth-facts', label: 'Myth vs Fact' },
  { to: '/search', label: 'Search' },
];

function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('mencare-theme') || 'light');
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('mencare-theme', theme);
  }, [theme]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container nav-wrap">
          <div className="brand-block">
            <Link to="/" className="brand-link">
              MenCare Health Hub
            </Link>
          </div>

          <nav className="nav-links" aria-label="Main navigation">
            {mainNavLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => (isActive ? 'active' : undefined)}
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/admin/login"
              className={({ isActive }) => (isActive ? 'active' : undefined)}
            >
              Admin Login
            </NavLink>
          </nav>

          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((current) => (current === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      <ScrollToTop />

      <main className={`page-layout${pathname === '/' ? ' page-layout-home' : ''}`}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/health-topics" element={<HealthTopics />} />
          <Route path="/health-topics/:slug" element={<ConditionDetail />} />
          <Route path="/symptoms" element={<Symptoms />} />
          <Route path="/services" element={<HealthcareServices />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/health-facts" element={<HealthFacts />} />
          <Route path="/myth-facts" element={<MythFacts />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/health-facts" replace />} />
            <Route path="health-facts" element={<AdminHealthFacts />} />
            <Route path="myth-facts" element={<AdminMythFacts />} />
          </Route>

          <Route
            path="*"
            element={
              <div className="empty-state">
                <p className="empty-state-title">Page not found.</p>
                <p>
                  <Link to="/">Go to the homepage</Link>
                </p>
              </div>
            }
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-content">
          <div className="footer-links" aria-label="Footer links">
            <Link to="/privacy" className="footer-link">
              Privacy Policy
            </Link>
            <Link to="/terms" className="footer-link">
              Terms and Conditions
            </Link>
            <span className="footer-link">Copyright 2026</span>
            <Link to="/contact" className="footer-link">
              Contact Us
            </Link>
          </div>
        </div>
      </footer>

      <ProjectBot />
    </div>
  );
}

export default App;
