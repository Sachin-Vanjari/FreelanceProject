import { useMemo, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Home, Users, BookOpen, Receipt, Settings, LogOut } from 'lucide-react';
import Logo from './components/Logo';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import CustomersPage from './pages/CustomersPage';
import EnrollmentsPage from './pages/EnrollmentsPage';
import ReceiptsPage from './pages/ReceiptsPage';
import ProtectedRoute from './routes/ProtectedRoute';

function DashboardLayout({ logout }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();

  const navItems = [
    { icon: Home, label: 'Dashboard', path: '/dashboard' },
    { icon: Users, label: 'Customers', path: '/customers' },
    { icon: BookOpen, label: 'Enrollments', path: '/enrollments' },
    { icon: Receipt, label: 'Receipts', path: '/receipts' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="min-h-screen bg-dark-bg flex">
      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-40 transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-20'}`}>
        <div className="h-full bg-gradient-to-b from-slate-900 to-dark-bg border-r border-dark-border flex flex-col">
          {/* Logo */}
          <div className="px-6 py-6 flex items-center justify-between">
            <Logo compact={!sidebarOpen} />
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-primary-500/10 rounded-lg transition"
            >
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-4 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`nav-item ${active ? 'active' : ''}`}
                  title={!sidebarOpen ? item.label : ''}
                >
                  <Icon size={20} className="flex-shrink-0" />
                  {sidebarOpen && <span className="text-sm font-medium">{item.label}</span>}
                </Link>
              );
            })}
          </nav>

          {/* Bottom Menu */}
          <div className="px-4 py-4 border-t border-dark-border space-y-2">
            <button className="nav-item w-full justify-center lg:justify-start">
              <Settings size={20} />
              {sidebarOpen && <span className="text-sm font-medium">Settings</span>}
            </button>
            <button
              onClick={logout}
              className="nav-item w-full justify-center lg:justify-start hover:!text-red-400 hover:!bg-red-500/10"
            >
              <LogOut size={20} />
              {sidebarOpen && <span className="text-sm font-medium">Logout</span>}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`flex-1 transition-all duration-300 ${sidebarOpen ? 'ml-64' : 'ml-20'}`}>
        {/* Top Header */}
        <header className="bg-dark-card border-b border-dark-border px-8 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between sticky top-0 z-30">
          <div>
            <p className="text-amber-300 text-xs uppercase tracking-[0.32em]">Bernard Dance Studio</p>
            <h2 className="text-2xl font-bold text-slate-100">Studio Dashboard</h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="rounded-2xl bg-dark-bg/70 px-4 py-2 border border-dark-border text-slate-300 text-xs">Secure admin portal</div>
            <button className="p-2 hover:bg-primary-500/10 rounded-lg transition">
              <Menu size={24} className="text-slate-400" />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-8">
          <Routes>
            <Route path="/dashboard" element={<DashboardPage logout={logout} />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/enrollments" element={<EnrollmentsPage />} />
            <Route path="/receipts" element={<ReceiptsPage />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function App() {
  const initialToken = localStorage.getItem('dance_token');
  const [token, setToken] = useState(initialToken);
  const navigate = useNavigate();

  const auth = useMemo(
    () => ({
      token,
      login(data) {
        localStorage.setItem('dance_token', data.token);
        setToken(data.token);
        navigate('/dashboard');
      },
      logout() {
        localStorage.removeItem('dance_token');
        setToken(null);
        navigate('/login');
      },
    }),
    [navigate, token]
  );

  return (
    <Routes>
      <Route path="/login" element={<LoginPage onLogin={auth.login} />} />
      <Route path="/" element={<Navigate to={token ? '/dashboard' : '/login'} />} />
      <Route element={<ProtectedRoute token={token} logout={auth.logout} />}>
        <Route path="/*" element={<DashboardLayout logout={auth.logout} />} />
      </Route>
    </Routes>
  );
}

export default App;
