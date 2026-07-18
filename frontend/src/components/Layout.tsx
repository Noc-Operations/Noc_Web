import React, { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';
import {
  LayoutDashboard,
  AlertTriangle,
  MapPin,
  Upload,
  LogOut,
  Menu,
  X,
  ChevronDown,
  Shield,
  Search,
  BarChart3,
  Moon,
  Sun,
  BrainCircuit,
} from 'lucide-react';
import Logo from './Logo';
import toast from 'react-hot-toast';

const Layout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { user, logout } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.toLowerCase();
    const pageMap: Record<string, string> = {
      dashboard: '/', failures: '/failures', failure: '/failures', analysis: '/analysis',
      insights: '/analysis', sites: '/sites', site: '/sites',
      analytics: '/analytics', chart: '/analytics', upload: '/upload', admin: '/admin', users: '/admin',
    };
    const flatNav = navSections.flatMap((s) => s.items);
    const path = pageMap[q] || (flatNav.some(n => n.label.toLowerCase() === q) ? flatNav.find(n => n.label.toLowerCase() === q)!.path : null);
    if (path) {
      navigate(path);
      setSearchQuery('');
    } else {
      toast.error(`No page found for "${searchQuery}"`);
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const navSections = [
    {
      title: 'Overview',
      items: [
        { path: '/', label: 'Dashboard', icon: LayoutDashboard, color: 'from-cyan-500 to-blue-600' },
      ],
    },
    {
      title: 'Operations',
      items: [
        { path: '/failures', label: 'Failures', icon: AlertTriangle, color: 'from-rose-500 to-pink-600' },
        { path: '/sites', label: 'Sites', icon: MapPin, color: 'from-emerald-500 to-teal-600' },
      ],
    },
    {
      title: 'Insights',
      items: [
        { path: '/analysis', label: 'Failure Analysis', icon: BrainCircuit, color: 'from-orange-500 to-red-600' },
        { path: '/analytics', label: 'Analytics', icon: BarChart3, color: 'from-violet-500 to-purple-600' },
      ],
    },
    {
      title: 'Management',
      items: [
        { path: '/upload', label: 'Upload', icon: Upload, color: 'from-amber-500 to-orange-600' },
        { path: '/admin', label: 'Admin', icon: Shield, color: 'from-slate-500 to-slate-700' },
      ],
    },
  ];

  const getInitials = (name: string) => {
    return name?.charAt(0).toUpperCase() || 'U';
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-gradient-to-br from-dark-950 via-dark-900 to-dark-850' : 'bg-gradient-to-br from-gray-50 via-gray-100 to-gray-200'}`}>
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-72 overflow-y-auto pb-32 bg-gradient-to-b from-primary-900 via-primary-800 to-primary-900 transform transition-all duration-300 ease-in-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:fixed shadow-2xl`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl flex items-center justify-center">
              <Logo size={32} />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg leading-tight">NetMonitor</h2>
              <p className="text-white/50 text-xs">Network Monitoring System</p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-white/60 hover:text-white transition-colors"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="px-4 py-4 pb-28 space-y-5">
          {navSections.map((section) => (
            <div key={section.title}>
              <p className="px-4 mb-2 text-[10px] font-semibold uppercase tracking-wider text-white/35">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300 group relative overflow-hidden ${
                          isActive
                            ? 'bg-white/15 text-white shadow-lg shadow-black/10'
                            : 'text-white/60 hover:text-white hover:bg-white/5 hover:scale-[1.02]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-7 bg-white rounded-r-full shadow-lg shadow-white/50"></div>
                          )}
                          <div className={`p-2 rounded-lg transition-all duration-300 ${
                            isActive
                              ? `bg-gradient-to-br ${item.color} shadow-md scale-110`
                              : 'bg-white/5 group-hover:bg-white/10 group-hover:scale-110'
                          }`}>
                            <Icon size={18} className={`transition-all duration-300 ${
                              isActive ? 'text-white' : 'text-white/60 group-hover:text-white'
                            }`} />
                          </div>
                          <span className="font-medium text-sm">{item.label}</span>
                          {isActive && (
                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse shadow-lg shadow-white/50"></div>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <div className="px-4 py-3 bg-white/5 rounded-xl">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary-400 to-primary-600 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-md">
                {getInitials(user?.username || '')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{user?.username || 'User'}</p>
                <p className="text-white/40 text-xs capitalize">{user?.role || 'viewer'}</p>
              </div>
              <div className={`w-2 h-2 rounded-full ${user?.role === 'admin' ? 'bg-amber-400' : 'bg-green-400'} shadow-sm`}></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:ml-72 min-h-screen flex flex-col">
        {/* Top Navbar */}
        <header className={`sticky top-0 z-30 transition-colors duration-300 ${
          isDark 
            ? 'bg-dark-850/80 backdrop-blur-xl border-b border-dark-700/80 shadow-sm' 
            : 'bg-white/80 backdrop-blur-xl border-b border-gray-200/80 shadow-sm'
        }`}>
          <div className="flex items-center justify-between gap-3 px-4 md:px-6 py-2.5">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className={`lg:hidden p-2 rounded-xl transition-colors ${
                  isDark ? 'hover:bg-dark-700 text-dark-300' : 'hover:bg-gray-100 text-gray-600'
                }`}
                aria-label="Open sidebar"
              >
                <Menu size={22} />
              </button>
              <form onSubmit={handleSearch} className={`hidden sm:flex min-w-0 items-center gap-2 px-4 py-2 rounded-xl text-sm ${
                isDark ? 'bg-dark-800 text-dark-400' : 'bg-gray-100 text-gray-400'
              }`}>
                <Search size={16} />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search pages..."
                  className="bg-transparent border-none outline-none w-28 md:w-36 text-sm placeholder-gray-400"
                  aria-label="Search pages"
                />
                <kbd className={`hidden md:inline-flex px-1.5 py-0.5 rounded text-xs ${
                  isDark ? 'bg-dark-700 text-dark-500' : 'bg-gray-200 text-gray-500'
                }`}>Ctrl+K</kbd>
              </form>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-xl transition-colors ${
                  isDark 
                    ? 'hover:bg-dark-700 text-amber-400' 
                    : 'hover:bg-gray-100 text-gray-500'
                }`}
                title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={`flex items-center gap-3 p-1.5 pr-3 rounded-xl transition-colors ${
                    isDark ? 'hover:bg-dark-700' : 'hover:bg-gray-100'
                  }`}
                  aria-label="User menu"
                >
                  <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-primary-700 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-md">
                    {getInitials(user?.username || '')}
                  </div>
                  <div className="hidden md:block text-left">
                    <p className={`text-sm font-medium leading-tight ${isDark ? 'text-dark-100' : 'text-gray-700'}`}>
                      {user?.username || 'User'}
                    </p>
                    <p className={`text-xs capitalize ${isDark ? 'text-dark-400' : 'text-gray-400'}`}>
                      {user?.role || 'viewer'}
                    </p>
                  </div>
                  <ChevronDown size={16} className={`hidden md:block ${isDark ? 'text-dark-400' : 'text-gray-400'}`} />
                </button>

                {showUserMenu && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowUserMenu(false)} />
                    <div className={`absolute right-0 mt-2 w-56 rounded-2xl shadow-xl border z-20 py-2 animate-fade-in ${
                      isDark 
                        ? 'bg-dark-800 border-dark-700' 
                        : 'bg-white border-gray-100'
                    }`}>
                      <div className={`px-4 py-3 border-b ${isDark ? 'border-dark-700' : 'border-gray-100'}`}>
                        <p className={`text-sm font-medium ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>
                          {user?.username}
                        </p>
                        <p className={`text-xs capitalize ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                          {user?.role || 'viewer'} • Network Monitor
                        </p>
                      </div>
                      <div className="px-2 py-1">
                        <div className={`flex items-center gap-3 px-3 py-2.5 text-sm rounded-xl ${
                          isDark ? 'text-dark-300' : 'text-gray-600'
                        }`}>
                          <Shield size={16} />
                          Role: <span className="font-medium capitalize">{user?.role}</span>
                        </div>
                      </div>
                      <div className={`border-t pt-1 px-2 ${isDark ? 'border-dark-700' : 'border-gray-100'}`}>
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
                        >
                          <LogOut size={16} />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 min-h-0 flex flex-col justify-start p-4 md:p-6 lg:p-8 overflow-y-auto">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className={`px-4 md:px-6 lg:px-8 py-4 border-t transition-colors duration-300 ${
          isDark 
            ? 'border-dark-700 bg-dark-850/50' 
            : 'border-gray-200 bg-white/50'
        }`}>
          <div className={`flex flex-col sm:flex-row justify-between items-center gap-2 text-xs ${
            isDark ? 'text-dark-400' : 'text-gray-400'
          }`}>
            <p>&copy; {new Date().getFullYear()} Network Monitoring System. All rights reserved.</p>
            <div className="flex items-center gap-4">
              <span className={`cursor-pointer ${isDark ? 'hover:text-dark-200' : 'hover:text-gray-600'}`}>Privacy</span>
              <span className={`cursor-pointer ${isDark ? 'hover:text-dark-200' : 'hover:text-gray-600'}`}>Terms</span>
              <span className={`cursor-pointer ${isDark ? 'hover:text-dark-200' : 'hover:text-gray-600'}`}>Support</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Layout;
