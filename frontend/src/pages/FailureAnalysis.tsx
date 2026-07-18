import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import {
  AlertTriangle, TrendingDown, MapPin, Target, Layers, Lightbulb,
  RefreshCw, ArrowRight, CheckCircle, Clock, XCircle, ChevronRight,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell,
} from 'recharts';

const COLORS = ['#ef4444', '#f59e0b', '#0ea5e9', '#10b981', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'];

interface HighlightedFailure {
  id: number;
  ticket_id: string;
  location: string;
  region: string;
  cluster: string;
  gap: string;
  scope: string;
  sla_status: string;
  accept_deny: string;
  oss_duration: string;
  created_on: string;
  resolved_date: string | null;
}

const FailureAnalysis: React.FC = () => {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const [year, setYear] = useState(new Date().getFullYear());

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['failure-insights', year],
    queryFn: async () => {
      const res = await api.get(`/failures/insights?year=${year}`);
      return res.data;
    },
  });

  const cardClass = isDark
    ? 'bg-dark-800/90 border border-dark-700/50 rounded-2xl'
    : 'bg-white/95 shadow-xl border border-white/20 rounded-2xl';

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: isDark ? '#1e293b' : '#ffffff',
      border: `1px solid ${isDark ? '#334155' : '#e5e7eb'}`,
      borderRadius: '12px',
    },
  };

  const slaPie = [
    { name: 'Within SLA', value: Number(data?.overview?.within_sla || 0), color: '#10b981' },
    { name: 'Breached', value: Number(data?.overview?.breached || 0), color: '#ef4444' },
  ].filter((d) => d.value > 0);

  if (error) {
    return (
      <div className={`flex flex-col items-center justify-center h-64 gap-4 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
        <AlertTriangle size={48} className="text-red-500" />
        <p>Failed to load failure analysis</p>
        <button onClick={() => refetch()} className="btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Failure Analysis</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>
            Insights from highlighted breaches, gaps, and SLA violations
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}
          >
            {[year, year - 1, year - 2].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button
            onClick={() => refetch()}
            className={`p-2 rounded-xl ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`}
            aria-label="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Failures', value: data?.overview?.total ?? '—', icon: AlertTriangle, color: 'from-rose-500 to-pink-600' },
          { label: 'SLA Breached', value: data?.overview?.breached ?? '—', icon: XCircle, color: 'from-red-500 to-orange-600' },
          { label: 'Unresolved', value: data?.overview?.unresolved ?? '—', icon: Clock, color: 'from-amber-500 to-yellow-600' },
          { label: 'Compliance', value: data?.overview?.compliance_rate != null ? `${data.overview.compliance_rate}%` : '—', icon: CheckCircle, color: 'from-emerald-500 to-teal-600' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className={`${cardClass} p-5`}>
              {isLoading ? (
                <div className={`h-16 rounded animate-pulse ${isDark ? 'bg-dark-700' : 'bg-gray-100'}`} />
              ) : (
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>{kpi.label}</p>
                    <p className={`text-2xl font-bold mt-1 ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>{kpi.value}</p>
                  </div>
                  <div className={`p-2 rounded-xl bg-gradient-to-br ${kpi.color}`}>
                    <Icon size={20} className="text-white" />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Recommendations */}
      {(data?.recommendations?.length ?? 0) > 0 && (
        <div className={`${cardClass} p-5`}>
          <div className="flex items-center gap-2 mb-4">
            <Lightbulb size={20} className="text-amber-500" />
            <h2 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Actionable Recommendations</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.recommendations.map((rec: { priority: string; title: string; description: string }, i: number) => (
              <div
                key={i}
                className={`p-4 rounded-xl border-l-4 ${
                  rec.priority === 'high'
                    ? 'border-red-500 ' + (isDark ? 'bg-red-900/10' : 'bg-red-50')
                    : rec.priority === 'medium'
                    ? 'border-amber-500 ' + (isDark ? 'bg-amber-900/10' : 'bg-amber-50')
                    : 'border-blue-500 ' + (isDark ? 'bg-blue-900/10' : 'bg-blue-50')
                }`}
              >
                <p className={`font-semibold text-sm ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{rec.title}</p>
                <p className={`text-xs mt-1 ${isDark ? 'text-dark-400' : 'text-gray-600'}`}>{rec.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Breaches by region */}
        <div className={`${cardClass} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <MapPin size={18} className="text-primary-500" />
            <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Breaches by Region</h3>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={data?.breach_by_region || []} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
              <XAxis type="number" stroke={isDark ? '#64748b' : '#9ca3af'} />
              <YAxis dataKey="region" type="category" width={90} stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 11 }} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="breached" fill="#ef4444" name="Breached" radius={[0, 4, 4, 0]} />
              <Bar dataKey="total" fill="#94a3b8" name="Total" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Breaches by gap */}
        <div className={`${cardClass} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <Target size={18} className="text-amber-500" />
            <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Breaches by Scope</h3>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={(data?.breach_by_scope || data?.breach_by_gap || []).map((r: { scope?: string; gap?: string; breached: number }) => ({
              label: r.scope || r.gap,
              breached: r.breached,
            }))}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
              <XAxis dataKey="label" stroke={isDark ? '#64748b' : '#9ca3af'} tick={{ fontSize: 10 }} angle={-25} textAnchor="end" height={70} />
              <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} />
              <Tooltip {...tooltipStyle} />
              <Bar dataKey="breached" fill="#f59e0b" name="Breached" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* SLA split */}
        <div className={`${cardClass} p-6`}>
          <h3 className={`font-bold mb-4 ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>SLA Distribution</h3>
          {slaPie.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={slaPie} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {slaPie.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className={`text-center py-12 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>No data for selected year</p>
          )}
        </div>

        {/* Monthly breach trend */}
        <div className={`${cardClass} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown size={18} className="text-red-500" />
            <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Monthly Breach Trend</h3>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data?.monthly_breaches || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#e5e7eb'} />
              <XAxis dataKey="month" stroke={isDark ? '#64748b' : '#9ca3af'} />
              <YAxis stroke={isDark ? '#64748b' : '#9ca3af'} />
              <Tooltip {...tooltipStyle} />
              <Legend />
              <Line type="monotone" dataKey="breaches" stroke="#ef4444" strokeWidth={2} name="Breaches" />
              <Line type="monotone" dataKey="within_sla" stroke="#10b981" strokeWidth={2} name="Within SLA" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Cluster compliance */}
      {(data?.breach_by_cluster?.length ?? 0) > 0 && (
        <div className={`${cardClass} p-6`}>
          <div className="flex items-center gap-2 mb-4">
            <Layers size={18} className="text-violet-500" />
            <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Cluster Performance</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={isDark ? 'text-dark-400' : 'text-gray-500'}>
                  <th className="text-left py-2">Cluster</th>
                  <th className="text-right py-2">Total</th>
                  <th className="text-right py-2">Breached</th>
                  <th className="text-right py-2">Compliance</th>
                </tr>
              </thead>
              <tbody>
                {data.breach_by_cluster.map((row: { cluster: string; total: number; breached: number; compliance_rate: number }) => (
                  <tr key={row.cluster} className={`border-t ${isDark ? 'border-dark-700' : 'border-gray-100'}`}>
                    <td className={`py-2 font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{row.cluster}</td>
                    <td className={`py-2 text-right ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{row.total}</td>
                    <td className="py-2 text-right text-red-500 font-medium">{row.breached}</td>
                    <td className={`py-2 text-right font-medium ${row.compliance_rate >= 80 ? 'text-green-500' : 'text-amber-500'}`}>
                      {row.compliance_rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Highlighted failures table */}
      <div className={`${cardClass} overflow-hidden`}>
        <div className="flex items-center justify-between p-5 border-b border-inherit">
          <div className="flex items-center gap-2">
            <AlertTriangle size={20} className="text-red-500" />
            <h3 className={`font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Highlighted Failures</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">
              Breached · Unresolved · Denied
            </span>
          </div>
          <button
            onClick={() => navigate('/failures?sla_status=breached')}
            className={`text-sm flex items-center gap-1 ${isDark ? 'text-primary-400' : 'text-primary-600'}`}
          >
            View in Failures <ArrowRight size={14} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={`${isDark ? 'bg-dark-850/80 text-dark-400' : 'bg-gray-50 text-gray-500'}`}>
                <th className="text-left p-3">Ticket</th>
                <th className="text-left p-3">Location</th>
                <th className="text-left p-3">Region</th>
                <th className="text-left p-3">Scope</th>
                <th className="text-left p-3">SLA</th>
                <th className="text-left p-3">Status</th>
                <th className="p-3"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={7} className="p-3"><div className={`h-10 rounded animate-pulse ${isDark ? 'bg-dark-700' : 'bg-gray-100'}`} /></td></tr>
                ))
              ) : (data?.highlighted_failures?.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={7} className={`p-8 text-center ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    <CheckCircle size={32} className="mx-auto mb-2 text-green-500" />
                    No critical failures highlighted for {year}
                  </td>
                </tr>
              ) : (
                data.highlighted_failures.map((f: HighlightedFailure) => (
                  <tr
                    key={f.id}
                    className={`border-t cursor-pointer transition-colors ${
                      f.sla_status === 'breached'
                        ? isDark ? 'bg-red-900/10 hover:bg-red-900/20 border-dark-700' : 'bg-red-50/50 hover:bg-red-50 border-gray-100'
                        : isDark ? 'hover:bg-dark-700/50 border-dark-700' : 'hover:bg-gray-50 border-gray-100'
                    }`}
                    onClick={() => navigate('/failures')}
                  >
                    <td className={`p-3 font-mono text-xs ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{f.ticket_id}</td>
                    <td className={`p-3 ${isDark ? 'text-dark-200' : 'text-gray-700'}`}>{f.location}</td>
                    <td className={`p-3 ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{f.region}</td>
                    <td className={`p-3 ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{f.scope || f.gap || '—'}</td>
                    <td className="p-3">
                      <span className={f.sla_status === 'breached' ? 'badge-red' : 'badge-green'}>{f.sla_status}</span>
                    </td>
                    <td className="p-3">
                      {!f.resolved_date && <span className="badge-yellow mr-1">Open</span>}
                      {f.accept_deny && <span className="text-xs opacity-80">{f.accept_deny}</span>}
                    </td>
                    <td className="p-3"><ChevronRight size={16} className={isDark ? 'text-dark-500' : 'text-gray-400'} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top problem sites */}
      {(data?.top_problem_sites?.length ?? 0) > 0 && (
        <div className={`${cardClass} p-6`}>
          <h3 className={`font-bold mb-4 ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Top Problem Sites</h3>
          <div className="space-y-2">
            {data.top_problem_sites.map((site: { site_name: string; failure_count: number; breach_count: number }, i: number) => (
              <div
                key={site.site_name}
                className={`flex items-center justify-between p-3 rounded-xl ${isDark ? 'bg-dark-850/50' : 'bg-gray-50'}`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    i < 3 ? 'bg-red-500 text-white' : isDark ? 'bg-dark-700 text-dark-300' : 'bg-gray-200 text-gray-600'
                  }`}>{i + 1}</span>
                  <span className={`font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{site.site_name}</span>
                </div>
                <div className="flex gap-4 text-sm">
                  <span className={isDark ? 'text-dark-400' : 'text-gray-500'}>{site.failure_count} failures</span>
                  <span className="text-red-500 font-semibold">{site.breach_count} breaches</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default FailureAnalysis;
