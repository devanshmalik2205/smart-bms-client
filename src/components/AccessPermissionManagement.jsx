import { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck, Plus, X, Trash2, RotateCcw, Search, AlertTriangle,
  KeyRound, Lock, Unlock, Clock
} from 'lucide-react';
import apiClient from '../services/apiClient';

const LEVEL_STYLES = {
  write: { badge: 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700/60 dark:bg-blue-950/40 dark:text-blue-300', icon: Unlock },
  admin: { badge: 'border-violet-300 bg-violet-50 text-violet-700 dark:border-violet-700/60 dark:bg-violet-950/40 dark:text-violet-300', icon: KeyRound },
  read:  { badge: 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300', icon: Lock },
};

export default function AccessPermissionManagement({ isDark, user }) {
  const canWrite = ['SA', 'PA', 'SM'].includes(user?.roleCode);

  const [permissions, setPermissions] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [form, setForm] = useState({ employee_id: '', room_id: '', access_level: 'write', valid_to: '' });

  const fetchAll = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [permRes, empRes, roomRes] = await Promise.all([
        apiClient.get('/api/access-permissions'),
        apiClient.get('/api/employees'),
        apiClient.get('/api/rooms'),
      ]);
      setPermissions(Array.isArray(permRes.data) ? permRes.data : []);
      setEmployees(Array.isArray(empRes.data) ? empRes.data : []);
      setRooms(Array.isArray(roomRes.data) ? roomRes.data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch access permissions');
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { fetchAll(); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const isActive = (p) => {
    const now = new Date();
    const from = p.valid_from ? new Date(p.valid_from) : null;
    const to = p.valid_to ? new Date(p.valid_to) : null;
    if (from && from > now) return false;
    if (to && to < now) return false;
    return true;
  };

  const visiblePermissions = useMemo(() => {
    if (!search.trim()) return permissions;
    const q = search.trim().toLowerCase();
    return permissions.filter((p) =>
      `${p.first_name || ''} ${p.last_name || ''}`.toLowerCase().includes(q) ||
      (p.room_name || '').toLowerCase().includes(q) ||
      (p.access_level || '').toLowerCase().includes(q)
    );
  }, [permissions, search]);

  const kpiStats = useMemo(() => {
    const total = permissions.length;
    const active = permissions.filter(isActive).length;
    const admin = permissions.filter(p => p.access_level === 'admin').length;
    return { total, active, admin };
  }, [permissions]);

  const handleAdd = () => {
    if (!canWrite) return;
    setError(null);
    setForm({ employee_id: '', room_id: '', access_level: 'write', valid_to: '' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canWrite) return;
    setError(null);
    setIsLoading(true);
    try {
      await apiClient.post('/api/access-permissions', {
        employee_id: form.employee_id,
        room_id: form.room_id,
        access_level: form.access_level,
        valid_to: form.valid_to || null,
      });
      await fetchAll();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to grant access');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevoke = async (id) => {
    if (!canWrite) return;
    if (!window.confirm('Revoke this access permission immediately?')) return;
    setIsLoading(true);
    try {
      await apiClient.patch(`/api/access-permissions/${id}/revoke`);
      await fetchAll();
    } catch (err) {
      setError(err.message || 'Failed to revoke permission');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!canWrite) return;
    if (!window.confirm('Permanently delete this permission record?')) return;
    setIsLoading(true);
    try {
      await apiClient.delete(`/api/access-permissions/${id}`);
      setPermissions((prev) => prev.filter((p) => p.permission_id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete permission');
    } finally {
      setIsLoading(false);
    }
  };

  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 font-medium text-sm';

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-blue-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Grants</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200/60 text-blue-600'}`}><ShieldCheck className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.total}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Permission records</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Currently Active</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><Unlock className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.active}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Within valid window</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-violet-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Admin-Level</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-violet-500/10 border-violet-500/20 text-violet-400' : 'bg-violet-50 border-violet-200/60 text-violet-600'}`}><KeyRound className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.admin}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Elevated access grants</span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`}>
        {/* Header */}
        <div className="px-6 pt-6 pb-5 sm:px-8 relative z-10 border-b border-slate-700/30 dark:border-slate-800/60">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl shrink-0 border shadow-md ${isDark ? 'bg-gradient-to-br from-blue-500/25 via-indigo-600/15 to-transparent border-blue-500/30 text-blue-400' : 'bg-gradient-to-br from-blue-100 via-indigo-50 to-white border-blue-200 text-blue-600'}`}>
                <ShieldCheck className="h-6 w-6 stroke-[2.5]" />
              </div>
              <div>
                <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Access Permission Management</h1>
                <p className={`mt-0.5 text-xs sm:text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {canWrite ? 'Grant, revoke, and audit room-level access for employees.' : 'View room access permissions. Contact an admin to make changes.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search employee or room…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all w-64 ${glassInput}`}
                />
              </div>
              {canWrite && (
                <button
                  onClick={handleAdd}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 active:scale-95 text-white px-5 py-2.5 text-sm font-bold shadow-[0_4px_14px_rgba(59,130,246,0.35)] transition-all shrink-0"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" /> Grant Access
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="relative z-10">
          {error && (
            <div className={`m-5 rounded-xl p-3.5 text-sm font-medium flex items-center gap-3 ${isDark ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'}`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y text-left text-sm">
              <thead className={`border-b text-[11px] font-mono font-bold uppercase tracking-widest ${isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-100/80 border-slate-200 text-slate-600'}`}>
                <tr>
                  <th className="px-6 py-4">Employee</th>
                  <th className="px-6 py-4">Room</th>
                  <th className="px-6 py-4">Level</th>
                  <th className="px-6 py-4">Valid Window</th>
                  <th className="px-6 py-4">Status</th>
                  {canWrite && <th className="px-6 py-4">Actions</th>}
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/80 text-slate-100' : 'divide-slate-200/80 text-slate-900'}`}>
                {isLoading ? (
                  <tr><td colSpan={canWrite ? 6 : 5} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading permissions...</td></tr>
                ) : visiblePermissions.length === 0 ? (
                  <tr>
                    <td colSpan={canWrite ? 6 : 5} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><ShieldCheck className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {search ? 'No permissions match your search.' : 'No access permissions granted yet.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visiblePermissions.map((p) => {
                    const active = isActive(p);
                    const levelStyle = LEVEL_STYLES[p.access_level] || LEVEL_STYLES.read;
                    const LevelIcon = levelStyle.icon;
                    return (
                      <tr key={p.permission_id} className={`transition-all duration-200 ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-white/40'}`}>
                        <td className="px-6 py-3.5 font-semibold">{p.first_name} {p.last_name}</td>
                        <td className={`px-6 py-3.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{p.room_name}</td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${levelStyle.badge}`}>
                            <LevelIcon className="h-3 w-3" /> {p.access_level}
                          </span>
                        </td>
                        <td className={`px-6 py-3.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" />
                            {p.valid_from ? new Date(p.valid_from).toLocaleDateString() : '—'}
                            {' → '}
                            {p.valid_to ? new Date(p.valid_to).toLocaleDateString() : 'No expiry'}
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold border ${active ? (isDark ? 'bg-emerald-900/30 border-emerald-700/60 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700') : (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500')}`}>
                            {active ? 'Active' : 'Expired/Revoked'}
                          </span>
                        </td>
                        {canWrite && (
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              {active && (
                                <button onClick={() => handleRevoke(p.permission_id)}
                                  className={`p-1.5 rounded-lg transition-all duration-200 hover:scale-110 ${isDark ? 'text-slate-400 hover:text-amber-400 hover:bg-amber-500/10' : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'}`} title="Revoke">
                                  <RotateCcw className="h-4 w-4" />
                                </button>
                              )}
                              <button onClick={() => handleDelete(p.permission_id)}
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

      {/* Grant Access Modal */}
      {isModalOpen && canWrite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-lg rounded-3xl border shadow-2xl ${isDark ? 'bg-slate-900/90 border-slate-700/50' : 'bg-white/95 border-white/60'}`}>
            <div className={`flex items-center justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Grant Access</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Give an employee access to a room.</p>
              </div>
              <button onClick={() => { setError(null); setIsModalOpen(false); }} className={`rounded-full p-2 transition-all hover:scale-110 ${isDark ? 'text-slate-400 hover:bg-slate-800/60' : 'text-slate-500 hover:bg-slate-100/80'}`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className={`mx-6 mt-4 rounded-xl p-3 text-sm font-medium flex items-center gap-3 ${isDark ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'}`}>
                <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="grid gap-4 px-6 py-6">
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Employee *</label>
                <select required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`}>
                  <option value="">-- Select employee --</option>
                  {employees.map((e) => (
                    <option key={e.employee_id} value={e.employee_id}>{e.first_name} {e.last_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Room *</label>
                <select required value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`}>
                  <option value="">-- Select room --</option>
                  {rooms.map((r) => (
                    <option key={r.room_id} value={r.room_id}>{r.room_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Access Level *</label>
                <select value={form.access_level} onChange={(e) => setForm({ ...form, access_level: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`}>
                  <option value="write">Write (enter room)</option>
                  <option value="admin">Admin (manage room access)</option>
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Expires On (optional)</label>
                <input type="date" value={form.valid_to} onChange={(e) => setForm({ ...form, valid_to: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`} />
              </div>

              <div className={`flex items-center justify-end gap-3 pt-4 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all ${isDark ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60' : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'}`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-lg transition-all">
                  {isLoading ? 'Saving...' : 'Grant Access'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
