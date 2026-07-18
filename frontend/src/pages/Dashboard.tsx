import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  MapPin,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  MoreHorizontal,
  Wifi,
  Server,
  Shield,
  Zap,
  Users,
  Download,
  Calendar,
  Eye,
  ExternalLink,
} from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { useNavigate } from 'react-router-dom';

const Dashboard: React.FC = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState('24h');

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await api.get('/dashboard/stats');
      return response.data;
    },
  });

  const { data: recentFailures, isLoading: failuresLoading, refetch: refetchFailures } = useQuery({
    queryKey: ['recent-failures'],
    queryFn: async () => {
      const response = await api.get('/failures?limit=5&sort=desc&sort_field=created_on');
      return response.data;
    },
  });

  const { data: slaData } = useQuery({
    queryKey: ['sla-summary'],
    queryFn: async () => {
      const response = await api.get('/analytics?period=weekly');
      return response.data;
    },
  });

  interface StatCardProps {
    title: string;
    value: string | number;
    icon: React.ComponentType<{ size?: number | string; className?: string }>;
    trend?: number;
    trendValue?: string | number;
    color: string;
    subtitle?: string;
  }
  const StatCard = ({ title, value, icon: Icon, trend, trendValue, color, subtitle }: StatCardProps) => (
    <div className={`relative overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 group ${
      isDark 
        ? 'bg-dark-800/90 border border-dark-700/50' 
        : 'bg-white/95 border border-white/20 shadow-xl'
    }`}>
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className={`text-sm font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{title}</p>
          <p className={`text-3xl font-bold tracking-tight ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>
            {value}
          </p>
          {subtitle && (
            <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>{subtitle}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${color} shadow-lg`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
      {trend !== undefined && (
        <div className={`mt-4 flex items-center gap-1.5 text-sm ${
          trend >= 0 ? 'text-green-500' : 'text-red-500'
        }`}>
          {trend >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
          <span className="font-semibold">{Math.abs(trend)}%</span>
          <span className={isDark ? 'text-dark-500' : 'text-gray-400'}>vs last period</span>
        </div>
      )}
      {/* Decorative gradient */}
      <div className={`absolute -top-12 -right-12 w-32 h-32 rounded-full opacity-5 group-hover:opacity-10 transition-opacity ${
        color.replace('bg-', 'bg-').replace('shadow-lg', '')
      }`}></div>
    </div>
  );

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      border: `1px solid ${isDark ? '#334155' : '#e5e7eb'}`,
      borderRadius: '12px',
      padding: '12px',
      boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    },
    labelStyle: { color: isDark ? '#94a3b8' : '#6b7280', fontWeight: 600 },
    itemStyle: { color: isDark ? '#e2e8f0' : '#374151' },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Dashboard</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>
            Network monitoring overview and real-time status
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 xl:w-auto xl:justify-end">
          <div className={`flex rounded-xl p-1 ${
            isDark ? 'bg-dark-800 border border-dark-700' : 'bg-white/20 backdrop-blur-sm border border-white/20'
          }`}>
            {['24h', '7d', '30d'].map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-all ${
                  timeRange === range
                    ? 'bg-primary-600 text-white shadow-md'
                    : isDark ? 'text-dark-400 hover:text-dark-200' : 'text-white/70 hover:text-white'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
          <button
            onClick={() => { refetchFailures(); }}
            aria-label="Refresh data"
            className={`p-2 rounded-xl transition-colors ${
              isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'
            }`}
          >
            <RefreshCw size={18} />
          </button>
          <button
            onClick={() => navigate('/analysis')}
            className="btn-primary text-sm px-4 py-2 hidden sm:flex items-center gap-2"
          >
            <BarChart3 size={16} />
            Failure Analysis
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Sites"
          value={stats?.total_sites || 0}
          icon={MapPin}
          color="bg-gradient-to-br from-blue-500 to-cyan-600"
          trend={12}
          subtitle="Active monitoring locations"
        />
        <StatCard
          title="SLA Breaches"
          value={stats?.breached_count || 0}
          icon={AlertTriangle}
          color="bg-gradient-to-br from-rose-500 to-pink-600"
          subtitle={`${stats?.recent_breaches_7d || 0} in last 7 days`}
        />
        <StatCard
          title="SLA Compliance"
          value={`${stats?.sla_compliance || 0}%`}
          icon={CheckCircle}
          color="bg-gradient-to-br from-emerald-500 to-teal-600"
          subtitle={`${stats?.within_sla || 0} within SLA`}
        />
        <StatCard
          title="Avg MTTR"
          value={stats?.avg_mttr_hours ? `${stats.avg_mttr_hours}h` : 'N/A'}
          icon={Zap}
          color="bg-gradient-to-br from-violet-500 to-purple-600"
          subtitle="Mean time to repair"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SLA Trend Chart */}
        <div className={`rounded-2xl p-6 transition-colors duration-300 ${
          isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-md">
                <Activity size={18} className="text-white" />
              </div>
              <div>
                <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>SLA Compliance Trend</h3>
                <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Last 7 periods</p>
              </div>
            </div>
            <button className={`text-xs flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
              isDark ? 'text-primary-400 hover:bg-dark-700' : 'text-primary-600 hover:bg-primary-50'
            }`}>
              <ExternalLink size={14} />
              Details
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={slaData?.sla_trend || []}>
              <defs>
                <linearGradient id="slaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
              <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
              <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
              <Tooltip {...tooltipStyle} />
              <Area type="monotone" dataKey="compliance_rate" stroke="#0ea5e9" fill="url(#slaGradient)" strokeWidth={2} name="SLA Compliance (%)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* MTTR Trend */}
        <div className={`rounded-2xl p-6 transition-colors duration-300 ${
          isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl shadow-md">
                <Clock size={18} className="text-white" />
              </div>
              <div>
                <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>MTTR Trend</h3>
                <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Mean Time To Repair</p>
              </div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={slaData?.mttr_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
              <XAxis dataKey="period" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} />
              <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 12 }} label={{ value: 'Hours', angle: -90, position: 'insideLeft', style: { fill: isDark ? '#64748b' : '#9ca3af' } }} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="avg_mttr_hours" fill="#10b981" radius={[6, 6, 0, 0]} name="Avg MTTR (Hours)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Failures */}
        <div className={`lg:col-span-2 rounded-2xl p-6 transition-colors duration-300 ${
          isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
        }`}>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-rose-500 to-pink-600 rounded-xl shadow-md">
                <AlertTriangle size={18} className="text-white" />
              </div>
              <div>
                <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Recent Failures</h3>
                <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>Latest network incidents</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/failures')}
              className={`text-sm flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors ${
                isDark ? 'text-primary-400 hover:bg-dark-700' : 'text-primary-600 hover:bg-primary-50'
              }`}
            >
              View All
              <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {failuresLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={`h-16 rounded-xl animate-pulse ${isDark ? 'bg-dark-700' : 'bg-gray-100'}`} />
              ))
            ) : recentFailures?.data?.length > 0 ? (
              recentFailures.data.map((failure: {
                id?: number; ticket_id?: string; location?: string; location_id?: string;
                gap?: string; oss_duration?: string; sla_status?: string; created_on?: string;
              }, index: number) => (
                <div
                  key={failure.id || index}
                  className={`flex items-center justify-between p-4 rounded-xl transition-all duration-200 cursor-pointer group ${
                    failure.sla_status === 'breached'
                      ? isDark ? 'bg-red-900/15 hover:bg-red-900/25 border border-red-900/30' : 'bg-red-50 hover:bg-red-100 border border-red-100'
                      : isDark ? 'hover:bg-dark-700/70 bg-dark-850/50' : 'hover:bg-gray-50 bg-gray-50/50'
                  }`}
                  onClick={() => navigate('/failures')}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-2 h-2 rounded-full ${
                      failure.sla_status === 'breached' ? 'bg-red-500 animate-pulse' : 'bg-green-500'
                    }`}></div>
                    <div>
                      <p className={`text-sm font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>
                        {failure.location || failure.location_id || failure.ticket_id || 'Unknown'}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                        {failure.ticket_id} • {failure.gap || 'No gap'} • {failure.oss_duration ? `${failure.oss_duration}h` : 'N/A'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                      failure.sla_status === 'breached'
                        ? isDark ? 'bg-red-900/30 text-red-300' : 'bg-red-100 text-red-700'
                        : isDark ? 'bg-green-900/30 text-green-300' : 'bg-green-100 text-green-700'
                    }`}>
                      {failure.sla_status || 'unknown'}
                    </span>
                    <span className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>
                      {failure.created_on ? new Date(failure.created_on).toLocaleDateString() : ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className={`text-center py-8 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                <CheckCircle size={40} className="mx-auto mb-3 text-green-500" />
                <p className="font-medium">No recent failures</p>
                <p className="text-sm mt-1">All systems are operating normally</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Stats & Info */}
        <div className={`rounded-2xl p-6 transition-colors duration-300 ${
          isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
        }`}>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl shadow-md">
              <BarChart3 size={18} className="text-white" />
            </div>
            <div>
              <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Quick Overview</h3>
              <p className={`text-xs ${isDark ? 'text-dark-500' : 'text-gray-400'}`}>System at a glance</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850/50' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>SLA Compliance</span>
                <span className="text-sm font-semibold text-green-500">{stats?.sla_compliance || 0}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill bg-gradient-to-r from-green-500 to-emerald-500" style={{ width: `${Math.min(stats?.sla_compliance || 0, 100)}%` }}></div>
              </div>
            </div>

            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850/50' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>Within SLA</span>
                <span className="text-sm font-semibold text-emerald-500">{stats?.within_sla || 0}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill bg-gradient-to-r from-emerald-500 to-teal-500" style={{
                  width: `${stats?.total_failures ? Math.round((stats.within_sla / stats.total_failures) * 100) : 0}%`
                }}></div>
              </div>
            </div>

            <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850/50' : 'bg-gray-50'}`}>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>SLA Breaches</span>
                <span className="text-sm font-semibold text-rose-500">{stats?.breached_count || 0}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill bg-gradient-to-r from-rose-500 to-pink-500" style={{
                  width: `${stats?.total_failures ? Math.round((stats.breached_count / stats.total_failures) * 100) : 0}%`
                }}></div>
              </div>
            </div>

            <button
              onClick={() => navigate('/analysis')}
              className={`w-full p-4 rounded-xl text-left transition-colors ${
                isDark ? 'bg-primary-500/10 hover:bg-primary-500/20 border border-primary-500/20' : 'bg-primary-50 hover:bg-primary-100 border border-primary-100'
              }`}
            >
              <p className={`text-sm font-semibold ${isDark ? 'text-primary-300' : 'text-primary-700'}`}>Open Failure Analysis</p>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Breaches, gaps, and recommendations</p>
            </button>
          </div>

          <div className={`mt-6 p-4 rounded-xl border ${
            isDark ? 'bg-dark-850/50 border-dark-700' : 'bg-gray-50 border-gray-100'
          }`}>
            <div className="flex items-center gap-3">
              <Server size={16} className={isDark ? 'text-dark-400' : 'text-gray-400'} />
              <div className="flex-1">
                <p className={`text-xs ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Last updated</p>
                <p className={`text-sm font-medium ${isDark ? 'text-dark-100' : 'text-gray-700'}`}>
                  {new Date().toLocaleTimeString()}
                </p>
              </div>
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
