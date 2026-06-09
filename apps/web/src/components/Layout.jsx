import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/AuthContext.jsx';
import { LayoutDashboard, ShoppingCart, CreditCard, Users, TrendingUp, Settings, LogOut, Egg, BarChart3, UserCog, Menu, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['ADMIN', 'MANAGER', 'WORKER'] },
  { to: '/sales/new', icon: ShoppingCart, label: 'New Sale', roles: ['ADMIN', 'MANAGER', 'WORKER'] },
  { to: '/payments/new', icon: CreditCard, label: 'New Payment', roles: ['ADMIN', 'MANAGER', 'WORKER'] },
  { to: '/customers', icon: Users, label: 'Customers', roles: ['ADMIN', 'MANAGER', 'WORKER'] },
  { to: '/necc-rates', icon: Egg, label: 'NECC Rates', roles: ['ADMIN', 'MANAGER'] },
  { to: '/reports', icon: BarChart3, label: 'Reports', roles: ['ADMIN', 'MANAGER'] },
  { to: '/users', icon: UserCog, label: 'Users', roles: ['ADMIN'] },
  { to: '/settings', icon: Settings, label: 'Settings', roles: ['ADMIN'] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filteredNav = navItems.filter(item => item.roles.includes(user?.role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 min-h-[44px] ${
      isActive
        ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/25'
        : 'text-surface-700/70 hover:bg-surface-100 hover:text-surface-900'
    }`;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Mobile header */}
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center">
            <Egg className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-lg text-surface-900">Muttai</span>
        </div>
        <button onClick={() => setSidebarOpen(!sidebarOpen)} className="w-10 h-10 rounded-xl hover:bg-surface-100 flex items-center justify-center">
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar overlay (mobile) */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/30 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-white border-r flex flex-col transform transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-6 py-6 hidden lg:flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/25">
            <Egg className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-surface-900 leading-tight">Muttai</h1>
            <p className="text-xs text-surface-700/50">Distribution Manager</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {filteredNav.map(item => (
            <NavLink key={item.to} to={item.to} end className={linkClass} onClick={() => setSidebarOpen(false)}>
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-6 space-y-3">
          <div className="px-4 py-3 rounded-xl bg-surface-50">
            <p className="text-sm font-semibold text-surface-800 truncate">{user?.name}</p>
            <p className="text-xs text-surface-700/50">{user?.role}</p>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 w-full transition-colors min-h-[44px]">
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-6">
          {children}
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t z-40 px-2 py-1 safe-area-pb">
        <div className="flex justify-around">
          {filteredNav.slice(0, 5).map(item => (
            <NavLink key={item.to} to={item.to} end className={({ isActive }) =>
              `flex flex-col items-center py-2 px-3 rounded-xl text-xs min-w-[56px] min-h-[44px] justify-center transition-colors ${
                isActive ? 'text-brand-500 font-semibold' : 'text-surface-700/50'
              }`
            }>
              <item.icon className="w-5 h-5 mb-0.5" />
              <span className="truncate">{item.label.split(' ').pop()}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
