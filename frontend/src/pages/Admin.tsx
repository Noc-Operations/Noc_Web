import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import { Users, Plus, Trash2, Download, Shield, Activity, Server, Database, Clock, User, Settings, RefreshCw, X, ChevronRight } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import type { AxiosError } from 'axios';

interface User {
  id: number;
  username: string;
  role: string;
  created_at: string;
}

const Admin: React.FC = () => {
  const { isDark } = useTheme();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState('viewer');
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: async () => {
      const response = await api.get('/auth/users');
      return response.data as User[];
    },
  });

  const addUserMutation = useMutation({
    mutationFn: async (userData: { username: string; password: string; role: string }) => {
      const response = await api.post('/auth/register', userData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setShowAddModal(false);
      setNewUsername('');
      setNewPassword('');
      setNewRole('viewer');
      toast.success('User added successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to add user');
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      await api.delete(`/auth/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User deleted successfully');
    },
    onError: (error: AxiosError<{ error: string }>) => {
      toast.error(error.response?.data?.error || 'Failed to delete user');
    },
  });

  const exportAllData = async () => {
    try {
      const [failuresRes, sitesRes] = await Promise.all([
        api.get('/failures', { params: { limit: 10000 } }),
        api.get('/sites', { params: { limit: 10000 } }),
      ]);
      
      const exportData = {
        failures: failuresRes.data.data,
        sites: sitesRes.data.data,
        exportDate: new Date().toISOString(),
      };
      
      const jsonStr = JSON.stringify(exportData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `network_monitoring_export_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast.success('Export successful');
    } catch (error) {
      toast.error('Export failed');
    }
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername || !newPassword) {
      toast.error('Please fill in all fields');
      return;
    }
    addUserMutation.mutate({ username: newUsername, password: newPassword, role: newRole });
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'admin': return 'badge-green';
      case 'manager': return 'badge-blue';
      default: return 'badge-yellow';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className={`text-3xl font-bold ${isDark ? 'text-dark-50' : 'text-white'}`}>Admin Panel</h1>
          <p className={`mt-1 ${isDark ? 'text-dark-400' : 'text-white/80'}`}>Manage users and system data</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
            className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-white/20 text-white/70'}`} title="Refresh">
            <RefreshCw size={18} />
          </button>
          <button onClick={exportAllData} className="btn-primary flex items-center gap-2">
            <Download size={18} />
            Export All Data
          </button>
        </div>
      </div>
      
      {/* User Management */}
      <div className={`rounded-2xl p-6 transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        <div className="flex justify-between items-center mb-6">
          <h2 className={`text-xl font-bold flex items-center gap-2 ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>
            <Users size={20} className="text-primary-500" />
            User Management
          </h2>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={18} />
            Add User
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className={`${isDark ? 'bg-dark-850/80' : 'bg-gray-50/80'}`}>
                <th className={`table-header ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>ID</th>
                <th className={`table-header ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Username</th>
                <th className={`table-header ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Role</th>
                <th className={`table-header ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Created At</th>
                <th className={`table-header ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i} className={`${isDark ? 'border-dark-700/50' : 'border-gray-100'} border-b`}>
                    <td className="p-4" colSpan={5}>
                      <div className={`h-8 rounded animate-pulse ${isDark ? 'bg-dark-700' : 'bg-gray-100'}`} />
                    </td>
                  </tr>
                ))
              ) : (
                users?.map((user) => (
                  <tr key={user.id} className={`transition-colors ${
                    isDark ? 'hover:bg-dark-700/50 border-dark-700/50' : 'hover:bg-gray-50/80 border-gray-100'
                  } border-b`}>
                    <td className={`p-4 text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>{user.id}</td>
                    <td className={`p-4 text-sm font-medium ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{user.username}</td>
                    <td className="p-4">
                      <span className={getRoleBadgeColor(user.role)}>{user.role}</span>
                    </td>
                    <td className={`p-4 text-sm ${isDark ? 'text-dark-300' : 'text-gray-600'}`}>
                      {new Date(user.created_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric', year: 'numeric',
                      })}
                    </td>
                    <td className="p-4">
                      {user.username !== currentUser?.username && (
                        <button
                          onClick={() => {
                            if (confirm('Are you sure you want to delete this user?')) {
                              deleteUserMutation.mutate(user.id);
                            }
                          }}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isDark ? 'hover:bg-dark-600 text-dark-400 hover:text-red-400' : 'hover:bg-gray-100 text-gray-400 hover:text-red-600'
                          }`}
                          title="Delete user"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
              {users?.length === 0 && !isLoading && (
                <tr>
                  <td colSpan={5} className={`text-center py-12 ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>
                    <Users size={40} className="mx-auto mb-3 opacity-50" />
                    <p className="text-lg font-medium">No users found</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
      {/* System Info */}
      <div className={`rounded-2xl p-6 transition-colors duration-300 ${
        isDark ? 'bg-dark-800/90 border border-dark-700/50' : 'bg-white/95 shadow-xl border border-white/20'
      }`}>
        <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 ${isDark ? 'text-dark-50' : 'text-gray-800'}`}>
          <Settings size={20} className="text-primary-500" />
          System Information
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Activity size={16} className="text-primary-500" />
              <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Application Version</p>
            </div>
            <p className={`text-lg font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>1.0.0</p>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Shield size={16} className="text-green-500" />
              <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Environment</p>
            </div>
            <p className={`text-lg font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>Production</p>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Database size={16} className="text-blue-500" />
              <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Database</p>
            </div>
            <p className={`text-lg font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>PostgreSQL</p>
          </div>
          <div className={`p-4 rounded-xl ${isDark ? 'bg-dark-850' : 'bg-gray-50'}`}>
            <div className="flex items-center gap-2 mb-2">
              <Clock size={16} className="text-purple-500" />
              <p className={`text-xs font-medium ${isDark ? 'text-dark-400' : 'text-gray-500'}`}>Last Export</p>
            </div>
            <p className={`text-lg font-semibold ${isDark ? 'text-dark-100' : 'text-gray-800'}`}>{new Date().toLocaleString()}</p>
          </div>
        </div>
      </div>
      
      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowAddModal(false)}>
          <div className={`w-full max-w-md rounded-2xl transition-colors duration-300 ${
            isDark ? 'bg-dark-800 border border-dark-700/50' : 'bg-white shadow-2xl'
          }`} onClick={e => e.stopPropagation()}>
            {/* Modal Header */}
            <div className={`flex items-center justify-between p-5 border-b ${isDark ? 'border-dark-700' : 'border-gray-200'}`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl ${isDark ? 'bg-primary-500/10' : 'bg-primary-50'}`}>
                  <Plus size={20} className="text-primary-500" />
                </div>
                <h3 className={`text-lg font-bold ${isDark ? 'text-dark-50' : 'text-gray-900'}`}>Add New User</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} aria-label="Close"
                className={`p-2 rounded-xl transition-colors ${isDark ? 'hover:bg-dark-700 text-dark-400' : 'hover:bg-gray-100 text-gray-400'}`}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="p-5 space-y-4">
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Username</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User size={16} className={isDark ? 'text-dark-400' : 'text-gray-400'} />
                  </div>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className={`input-field pl-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}
                    placeholder="Enter username"
                    required
                  />
                </div>
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Shield size={16} className={isDark ? 'text-dark-400' : 'text-gray-400'} />
                  </div>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className={`input-field pl-10 ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}
                    placeholder="Enter password"
                    required
                  />
                </div>
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-dark-300' : 'text-gray-700'}`}>Role</label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className={`input-field ${isDark ? 'bg-dark-850 border-dark-600 text-dark-100' : ''}`}
                >
                  <option value="viewer">Viewer</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={addUserMutation.isPending}
                  className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {addUserMutation.isPending ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <Plus size={16} />
                  )}
                  Add User
                </button>
                <button type="button" onClick={() => setShowAddModal(false)} className="btn-secondary flex-1">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Admin;
