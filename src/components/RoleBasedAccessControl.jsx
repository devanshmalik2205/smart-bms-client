import { useState, useEffect, useMemo } from 'react';
import { Edit2, Plus, ShieldCheck, Trash2, X, Lock, Users, User, Briefcase, Banknote, AlertTriangle, ShieldOff, Search } from 'lucide-react';
import apiClient from '../services/apiClient';

import { hasWorkforceAccess, fetchWorkforcePermissions, getDefaultWorkforceAccess } from '../config/workforceConfig';

// All 12 live role codes mapped to distinct colours
const roleBadgeClasses = {
  SA:  'border-violet-300  bg-violet-50  text-violet-700  dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300',
  PA:  'border-indigo-300  bg-indigo-50  text-indigo-700  dark:border-indigo-700/60 dark:bg-indigo-950/40 dark:text-indigo-300',
  CEO: 'border-amber-300   bg-amber-50   text-amber-700   dark:border-amber-700/60  dark:bg-amber-950/40  dark:text-amber-300',
  HR:  'border-cyan-300    bg-cyan-50    text-cyan-700    dark:border-cyan-700/60   dark:bg-cyan-950/40   dark:text-cyan-300',
  BM:  'border-blue-300    bg-blue-50    text-blue-700    dark:border-blue-700/60   dark:bg-blue-950/40   dark:text-blue-300',
  DM:  'border-sky-300     bg-sky-50     text-sky-700     dark:border-sky-700/60    dark:bg-sky-950/40    dark:text-sky-300',
  IT:  'border-teal-300    bg-teal-50    text-teal-700    dark:border-teal-700/60   dark:bg-teal-950/40   dark:text-teal-300',
  MM:  'border-orange-300  bg-orange-50  text-orange-700  dark:border-orange-700/60 dark:bg-orange-950/40 dark:text-orange-300',
  MS:  'border-rose-300    bg-rose-50    text-rose-700    dark:border-rose-700/60   dark:bg-rose-950/40   dark:text-rose-300',
  SM:  'border-red-300     bg-red-50     text-red-700     dark:border-red-700/60    dark:bg-red-950/40    dark:text-red-300',
  SS:  'border-pink-300    bg-pink-50    text-pink-700    dark:border-pink-700/60   dark:bg-pink-950/40   dark:text-pink-300',
  EMP: 'border-slate-300   bg-slate-50   text-slate-700   dark:border-slate-600     dark:bg-slate-800     dark:text-slate-300',
};

const getRoleIcon = (roleName = '') => {
  const lower = String(roleName || '').toLowerCase();
  if (lower.includes('admin') || lower.includes('super') || lower.includes('platform')) return ShieldCheck;
  if (lower.includes('security')) return Lock;
  if (lower.includes('hr')) return User;
  if (lower.includes('finance') || lower.includes('pay')) return Banknote;
  if (lower.includes('manager') || lower.includes('director') || lower.includes('ceo') || lower.includes('head')) return Users;
  return Briefcase;
};

const SYSTEM_ROLES = ['SA', 'PA', 'CEO', 'HR', 'BM', 'DM', 'MM', 'SM', 'IT', 'EMP', 'SS', 'MS'];

export default function RoleBasedAccessControl({ isDark, user, permissions }) {
  const roleCode = user?.roleCode || '';
  const canWrite = hasWorkforceAccess(permissions, roleCode, 'Role-Based Access Control (RBAC)', 'write');

  const [rules, setRules] = useState([]);
  const [permMatrix, setPermMatrix] = useState([]);
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [search, setSearch] = useState('');

  const fetchPermissionsMatrix = async () => {
    setMatrixLoading(true);
    try {
      const res = await apiClient.get('/api/roles/permissions');
      setPermMatrix(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load permissions matrix:", e);
    } finally {
      setMatrixLoading(false);
    }
  };

  const handlePermissionToggle = async (roleCode, featureName, field, currentValue) => {
    if (!canWrite) return;
    if (SYSTEM_ROLES.includes(String(roleCode || '').toUpperCase())) {
      setError("Modifying permissions for core system roles is disabled. Please contact the DB engineers.");
      return;
    }
    setError(null);
    const existing = permMatrix.find(p => p.role_code === roleCode && p.feature_name === featureName) || {
      role_code: roleCode,
      feature_name: featureName,
      can_read: getDefaultWorkforceAccess(roleCode, featureName, 'read'),
      can_write: getDefaultWorkforceAccess(roleCode, featureName, 'write')
    };

    const updated = {
      ...existing,
      [field]: !currentValue
    };
    if (field === 'can_write' && !currentValue) {
      updated.can_read = true;
    }
    if (field === 'can_read' && currentValue) {
      updated.can_write = false;
    }

    try {
      const res = await apiClient.put('/api/roles/permissions', updated);
      setPermMatrix(prev => {
        const filtered = prev.filter(p => !(p.role_code === roleCode && p.feature_name === featureName));
        return [...filtered, res.data || updated];
      });
      await fetchWorkforcePermissions(true);
    } catch (err) {
      setError("Failed to update permission: " + (err.message || "Unknown error"));
      fetchPermissionsMatrix();
    }
  };

  const fetchRules = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/api/roles');
      const data = response.data;
      setRules(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch roles');
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { 
    fetchRules(); 
    fetchPermissionsMatrix();
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Filter roles by search
  const visibleRules = useMemo(() => {
    const base = Array.isArray(rules) ? rules : [];
    if (!search.trim()) return base;
    const q = search.trim().toLowerCase();
    return base.filter(
      (r) =>
        (r.role_name || '').toLowerCase().includes(q) ||
        (r.role_code || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [rules, search]);

  const kpiStats = useMemo(() => {
    const list = Array.isArray(rules) ? rules : [];
    const total = list.length;
    const system = list.filter(r => SYSTEM_ROLES.includes(String(r.role_code || '').toUpperCase())).length;
    const custom = total - system;
    return { total, system, custom };
  }, [rules]);

  const handleDelete = async (id) => {
    if (!canWrite) return;
    const targetRole = rules.find((item) => item.role_id === id);
    if (targetRole && SYSTEM_ROLES.includes(String(targetRole.role_code || '').toUpperCase())) {
      setError("Deleting protected roles is disabled from here. Please contact the DB engineers.");
      return;
    }
    if (!window.confirm('Delete this role? This may affect users assigned to it.')) return;
    setIsLoading(true);
    setError(null);
    try {
      await apiClient.delete(`/api/roles/${id}`);
      setRules((prev) => prev.filter((item) => item.role_id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete role');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (item) => {
    if (!canWrite) return;
    setError(null);
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const handleAdd = () => {
    if (!canWrite) return;
    setError(null);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canWrite) return;
    setError(null);
    setIsLoading(true);
    try {
      const formData = new FormData(e.target);
      const payload = {
        role_name: formData.get('role_name'),
        role_code: formData.get('role_code'),
        description: formData.get('description'),
      };

      if (editingItem) {
        await apiClient.put(`/api/roles/${editingItem.role_id}`, payload);
      } else {
        await apiClient.post('/api/roles', payload);
      }

      await fetchRules();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to save role');
    } finally {
      setIsLoading(false);
    }
  };

  // Glassmorphism shared classes
  const glassCard = isDark
    ? 'bg-slate-900/60 border-slate-800 shadow-xl'
    : 'bg-white/70 border-slate-200/80 shadow-sm';

  const glassInput = isDark
    ? 'bg-slate-800/60 border-slate-600/50 text-white placeholder-slate-500 focus:border-violet-400 focus:ring-1 focus:ring-violet-400/20'
    : 'bg-white/70 border-slate-200/80 text-slate-900 placeholder-slate-400 focus:border-violet-500 focus:ring-1 focus:ring-violet-500/20';

  return (
    <div className="space-y-6">
      {/* ── Bento KPI Dashboard — Glassmorphism ───────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Roles Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Roles</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-violet-500/10 text-violet-400' : 'bg-violet-50 text-violet-600'}`}><ShieldCheck className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.total}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Configured roles</span>
          </div>
        </div>

        {/* System Roles Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>System & Core</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-purple-500/10 text-purple-400' : 'bg-purple-50 text-purple-600'}`}><Lock className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.system}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>Protected privileges</span>
          </div>
        </div>

        {/* Custom Roles Card */}
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 ${glassCard}`} style={{ backdropFilter: 'blur(20px)' }}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Operational Roles</span>
            <div className={`p-2 rounded-xl ${isDark ? 'bg-fuchsia-500/10 text-fuchsia-400' : 'bg-fuchsia-50 text-fuchsia-600'}`}><Users className="h-4 w-4" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.custom}</span>
            <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Departmental roles</span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        {/* Header */}
        <div className="px-6 pt-5 pb-4 sm:px-8 relative z-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <div className={`p-2.5 rounded-xl shrink-0 transition-transform duration-300 hover:scale-110 ${isDark
                ? 'bg-gradient-to-br from-violet-500/20 to-purple-600/10 border border-violet-500/20 shadow-lg shadow-violet-500/10'
                : 'bg-gradient-to-br from-violet-100/80 to-purple-100/50 border border-violet-200/50 shadow-lg shadow-violet-200/30'
              }`}>
                <ShieldCheck className="h-5 w-5 text-violet-500" />
              </div>
              <div>
                <h1 className={`text-xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Role-Based Access Control</h1>
                <p className={`mt-0.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {canWrite ? 'Define and manage system roles and their permissions.' : 'View system roles. Only SA/PA can modify.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              {/* Search filter — frosted */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search roles…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`pl-9 pr-4 py-2 rounded-xl border text-sm outline-none transition-all w-48 backdrop-blur-sm ${glassInput}`}
                />
              </div>
              {canWrite && (
                <button
                  onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-700 hover:to-purple-800 text-white px-4 py-2 text-sm font-semibold shadow-lg shadow-violet-500/25 transition-all hover:shadow-violet-500/40 hover:scale-[1.02] active:scale-95 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Create Role
                </button>
              )}
            </div>
          </div>

          {!canWrite && (
            <div className={`mt-4 flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 backdrop-blur-sm ${isDark
              ? 'text-amber-400 bg-amber-900/15 border border-amber-700/30'
              : 'text-amber-600 bg-amber-50/80 border border-amber-200/60'
            }`}>
              <ShieldOff className="h-4 w-4 shrink-0" />
              <span>Read-only access. Contact Super Admin or Platform Admin to make changes.</span>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="relative z-10">
          {error && (
            <div className={`m-5 rounded-xl p-3.5 text-sm font-medium flex items-center gap-3 backdrop-blur-sm ${isDark
              ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
            }`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y text-left text-sm">
              <thead className={`border-b text-xs font-semibold uppercase tracking-wide ${
                isDark
                  ? 'bg-slate-800/30 border-slate-700/40 text-slate-400'
                  : 'bg-slate-50/50 border-slate-200/60 text-slate-500'
              }`} style={{ backdropFilter: 'blur(10px)' }}>
                <tr>
                  <th className="px-6 py-3.5">Role</th>
                  <th className="px-6 py-3.5">Code</th>
                  <th className="px-6 py-3.5">Description</th>
                  {canWrite && <th className="px-6 py-3.5">Actions</th>}
                </tr>
              </thead>
              <tbody className={`divide-y ${
                isDark ? 'divide-slate-700/30 text-slate-100' : 'divide-slate-100/60 text-slate-900'
              }`}>
                {isLoading ? (
                  <tr><td colSpan={canWrite ? 5 : 4} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading roles...</td></tr>
                ) : visibleRules.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 5 : 4} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><Users className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {search ? 'No roles match your search.' : (canWrite ? "No roles found. Create the first role." : 'No roles found.')}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleRules.map((rule) => {
                    const rName = rule.role_name || '';
                    const rCode = rule.role_code || 'SYS';
                    const rId = rule.role_id;
                    const RoleIcon = getRoleIcon(rName);
                    return (
                      <tr key={rId} className={`transition-all duration-200 ${
                        isDark ? 'hover:bg-slate-800/30' : 'hover:bg-white/40'
                      }`}>
                        <td className="px-6 py-3.5 font-semibold">
                          <span className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold tracking-wide shadow-sm transition-transform group-hover:scale-105 ${roleBadgeClasses[rCode] || 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-slate-700 dark:text-slate-300'}`}>
                            <RoleIcon className="h-3.5 w-3.5 shrink-0" />
                            {rName}
                          </span>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg border ${isDark ? 'bg-slate-800/80 border-slate-700 text-violet-300' : 'bg-slate-100 border-slate-200 text-violet-700'}`}>
                            {rCode}
                          </span>
                        </td>
                        <td className={`px-6 py-3.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          <div className="max-w-md truncate">{rule.description || '—'}</div>
                        </td>
                        {canWrite && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <button onClick={() => handleEdit(rule)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-500 hover:bg-blue-50'}`} title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button onClick={() => handleDelete(rId)}
                                className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-red-400 hover:bg-red-500/10' : 'text-slate-400 hover:text-red-500 hover:bg-red-50'}`} title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Interactive Workforce Permissions Matrix — Glassmorphism ───────── */}
      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`} style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}>
        <div className="px-6 pt-5 pb-4 sm:px-8 border-b border-slate-200/50 dark:border-slate-700/50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Workforce Permissions Matrix</h2>
              <p className={`mt-0.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                {canWrite ? 'Click R (Read) or W (Write) checkboxes to dynamically manage feature access across all roles.' : 'View feature permissions by role.'}
              </p>
            </div>
            <span className={`text-xs px-3 py-1 rounded-full font-semibold border ${isDark ? 'bg-violet-950/50 border-violet-700 text-violet-300' : 'bg-violet-50 border-violet-200 text-violet-700'}`}>
              Live RBAC Engine
            </span>
          </div>
        </div>

        <div className="overflow-x-auto p-4 sm:p-6">
          {matrixLoading ? (
            <div className={`py-12 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading permissions matrix...</div>
          ) : (
            <table className="min-w-full divide-y text-left text-sm border-collapse">
              <thead>
                <tr className={isDark ? 'border-b border-slate-700/60' : 'border-b border-slate-200/80'}>
                  <th className={`py-3 px-4 font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Feature Module</th>
                  {visibleRules.map(r => (
                    <th key={r.role_code} className={`py-3 px-3 text-center font-bold text-xs uppercase tracking-wider ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      <span className="font-mono bg-violet-500/10 text-violet-500 dark:text-violet-400 px-2 py-1 rounded border border-violet-500/20">
                        {r.role_code}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                {[
                  'Employee Management',
                  'Role-Based Access Control (RBAC)',
                  'Attendance Management',
                  'Leave Management',
                  'Payroll Management'
                ].map(feature => (
                  <tr key={feature} className={isDark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50/60'}>
                    <td className={`py-3.5 px-4 font-semibold text-sm ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                      {feature}
                    </td>
                    {visibleRules.map(r => {
                      const rCode = r.role_code;
                      const perm = permMatrix.find(p => p.role_code === rCode && p.feature_name === feature) || {
                        role_code: rCode,
                        feature_name: feature,
                        can_read: getDefaultWorkforceAccess(rCode, feature, 'read'),
                        can_write: getDefaultWorkforceAccess(rCode, feature, 'write')
                      };
                      return (
                        <td key={rCode} className="py-3.5 px-3 text-center">
                          <div className="inline-flex items-center gap-2 bg-slate-500/5 dark:bg-slate-800/40 px-2.5 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-700/50">
                            <label className="flex items-center gap-1 cursor-pointer text-xs font-medium" title="Read Access">
                              <input
                                type="checkbox"
                                disabled={!canWrite}
                                checked={!!perm.can_read}
                                onChange={() => handlePermissionToggle(rCode, feature, 'can_read', !!perm.can_read)}
                                className="rounded border-slate-300 text-violet-600 focus:ring-violet-500 w-3.5 h-3.5 cursor-pointer disabled:cursor-not-allowed"
                              />
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>R</span>
                            </label>
                            <span className="text-slate-300 dark:text-slate-600">|</span>
                            <label className="flex items-center gap-1 cursor-pointer text-xs font-medium" title="Write Access">
                              <input
                                type="checkbox"
                                disabled={!canWrite}
                                checked={!!perm.can_write}
                                onChange={() => handlePermissionToggle(rCode, feature, 'can_write', !!perm.can_write)}
                                className="rounded border-slate-300 text-violet-600 focus:ring-violet-500 w-3.5 h-3.5 cursor-pointer disabled:cursor-not-allowed"
                              />
                              <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>W</span>
                            </label>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal — Glassmorphism */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-xl rounded-3xl border shadow-2xl ${isDark
            ? 'bg-slate-900/80 border-slate-700/50 shadow-purple-950/20'
            : 'bg-white/90 border-white/60 shadow-violet-200/30'
          }`} style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}>
            <div className={`flex items-center justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{editingItem ? 'Edit Role' : 'Create Role'}</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Define role name, code, and access description.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }}
                className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm font-medium flex items-center gap-3 ${isDark
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'
              }`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Role Name *</label>
                <input required name="role_name" defaultValue={editingItem?.role_name || ''} placeholder="e.g. Auditor"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Role Code *</label>
                <input required name="role_code" defaultValue={editingItem?.role_code || ''} placeholder="e.g. AUD"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div className="sm:col-span-2">
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Description *</label>
                <input required name="description" defaultValue={editingItem?.description || ''} placeholder="e.g. Read-only access to compliance logs"
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none transition-all backdrop-blur-sm ${glassInput}`} />
              </div>
              <div className={`sm:col-span-2 flex items-center justify-end gap-3 pt-2 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all hover:scale-[1.02] ${isDark
                    ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60'
                    : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'
                  }`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-700 hover:to-purple-800 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all hover:scale-[1.02]">
                  {isLoading ? 'Saving...' : (editingItem ? 'Save Changes' : 'Create Role')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
