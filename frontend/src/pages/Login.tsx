import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../contexts/ThemeContext';
import { Eye, EyeOff, LogIn, Activity, Shield, Server, Lock, User, Moon, Sun } from 'lucide-react';
import Logo from '../components/Logo';
import toast from 'react-hot-toast';

const Login: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast.error('Please enter both username and password');
      return;
    }
    setIsSubmitting(true);
    try {
      await login(username, password);
      toast.success(`Welcome back, ${username}!`);
      navigate('/');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Animated Background */}
      <div className={`absolute inset-0 transition-colors duration-500 ${
        isDark 
          ? 'bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950' 
          : 'bg-gradient-to-br from-primary-900 via-primary-800 to-primary-900'
      }`}>
        <div className={`absolute inset-0 opacity-20 ${isDark ? 'opacity-10' : ''}`}>
          <div className={`absolute top-10 left-10 w-72 h-72 rounded-full mix-blend-multiply filter blur-3xl animate-pulse ${
            isDark ? 'bg-primary-600' : 'bg-primary-400'
          }`}></div>
          <div className={`absolute top-40 right-20 w-96 h-96 rounded-full mix-blend-multiply filter blur-3xl animate-pulse ${
            isDark ? 'bg-blue-600' : 'bg-blue-400'
          }`} style={{ animationDelay: '1s' }}></div>
          <div className={`absolute bottom-20 left-1/3 w-80 h-80 rounded-full mix-blend-multiply filter blur-3xl animate-pulse ${
            isDark ? 'bg-indigo-600' : 'bg-indigo-400'
          }`} style={{ animationDelay: '2s' }}></div>
        </div>
        {/* Grid Pattern */}
        <div className="absolute inset-0 opacity-5" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      </div>

      {/* Floating Icons */}
      <div className="absolute inset-0 pointer-events-none">
        <Server className={`absolute top-20 left-[15%] animate-float ${isDark ? 'text-white/5' : 'text-white/5'}`} size={48} />
        <Shield className={`absolute bottom-20 right-[15%] animate-float ${isDark ? 'text-white/5' : 'text-white/5'}`} style={{ animationDelay: '2s' }} size={48} />
        <Activity className={`absolute top-1/3 right-[20%] animate-float ${isDark ? 'text-white/5' : 'text-white/5'}`} style={{ animationDelay: '4s' }} size={36} />
      </div>

      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        className={`absolute top-6 right-6 p-2.5 rounded-xl transition-all duration-300 z-10 ${
          isDark 
            ? 'bg-dark-800 border border-dark-700 text-dark-300 hover:bg-dark-700' 
            : 'bg-white/10 backdrop-blur-sm border border-white/20 text-white/70 hover:bg-white/20'
        }`}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      >
        {isDark ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      {/* Login Card */}
      <div className="relative w-full max-w-md mx-4 animate-fade-in">
        <div className={`rounded-3xl shadow-2xl p-8 md:p-10 border transition-colors duration-300 ${
          isDark 
            ? 'bg-dark-800/95 backdrop-blur-xl border-dark-700/50' 
            : 'bg-white/95 backdrop-blur-xl border-white/20'
        }`}>
          {/* Logo & Title */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-primary-500 to-primary-700 rounded-3xl shadow-lg mb-5 group hover:scale-105 transition-transform duration-300">
              <Logo size={52} />
            </div>
            <h1 className={`text-2xl font-bold ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>NetMonitor</h1>
            <p className={`mt-2 text-sm ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Sign in to access the dashboard</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <User size={18} className={isDark ? 'text-dark-400' : 'text-gray-400'} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={`input-field pl-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100 placeholder-dark-500' : ''}`}
                  placeholder="Enter your username"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock size={18} className={isDark ? 'text-dark-400' : 'text-gray-400'} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`input-field pl-10 pr-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100 placeholder-dark-500' : ''}`}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute inset-y-0 right-0 pr-3.5 flex items-center transition-colors ${
                    isDark ? 'text-dark-400 hover:text-dark-200' : 'text-gray-400 hover:text-gray-600'
                  }`}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-base font-semibold disabled:opacity-70"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Sign In
                </>
              )}
            </button>
          </form>

          {/* Footer */}
          <div className={`mt-8 pt-6 border-t ${isDark ? 'border-dark-700' : 'border-gray-100'}`}>
            <div className="flex items-center justify-center gap-2 text-xs">
              <Shield size={12} className={isDark ? 'text-dark-500' : 'text-gray-400'} />
              <span className={isDark ? 'text-dark-500' : 'text-gray-400'}>Secure login • NetMonitor v2.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
