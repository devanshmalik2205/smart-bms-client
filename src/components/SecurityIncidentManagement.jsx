import { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert, Plus, X, Search, AlertTriangle, Flame, TriangleAlert,
  CircleDot, Eye, CheckCircle2, Lock, Filter
} from 'lucide-react';
import apiClient from '../services/apiClient';

const SEVERITY_STYLES = {
  critical: 'border-red-300 bg-red-50 text-red-700 dark:border-red-700/60 dark:bg-red-950/40 dark:text-red-300',
  high:     'border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-700/60 dark:bg-orange-950/40 dark:text-orange-300',
  medium:   'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300',
  low:      'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

const STATUS_FLOW = ['open', 'investigating', 'resolved', 'closed'];

const STATUS_STYLES = {
  open:          { icon: CircleDot, cls: 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-700/60 dark:bg-rose-950/40 dark:text-rose-300' },
  investigating: { icon: Eye,       cls: 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700/60 dark:bg-blue-950/40 dark:text-blue-300' },
  resolved:      { icon: CheckCircle2, cls: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-950/40 dark:text-emerald-300' },
  closed:        { icon: Lock,      cls: 'border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300' },
};

export default function SecurityIncidentManagement({ isDark, user }) {
  const canWrite = ['SA', 'PA', 'SM', 'SS'].includes(user?.roleCode);

  const [incidents, setIncidents] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selected, setSelected] = useState(null);

  const [form, setForm] = useState({ room_id: '', description: '', severity: 'medium' });

  const fetchAll = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [incRes, roomRes] = await Promise.all([
        apiClient.get('/api/security-incidents'),
        apiClient.get('/api/rooms'),
      ]);
      setIncidents(Array.isArray(incRes.data) ? incRes.data : []);
      setRooms(Array.isArray(roomRes.data) ? roomRes.data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch security incidents');
    } finally {
      setIsLoading(false);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => { fetchAll(); }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const visibleIncidents = useMemo(() => {
    let list = incidents;
    if (statusFilter !== 'all') list = list.filter(i => i.status === statusFilter);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((i) =>
        (i.description || '').toLowerCase().includes(q) ||
        (i.room_name || '').toLowerCase().includes(q) ||
        `${i.first_name || ''} ${i.last_name || ''}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [incidents, search, statusFilter]);

  const kpiStats = useMemo(() => {
    const total = incidents.length;
    const openCount = incidents.filter(i => i.status === 'open' || i.status === 'investigating').length;
    const critical = incidents.filter(i => i.severity === 'critical').length;
    const resolved = incidents.filter(i => i.status === 'resolved' || i.status === 'closed').length;
    return { total, openCount, critical, resolved };
  }, [incidents]);

  const handleReport = () => {
    setError(null);
    setForm({ room_id: '', description: '', severity: 'medium' });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await apiClient.post('/api/security-incidents', {
        reported_by: user?.id,
        room_id: form.room_id || null,
        description: form.description,
        severity: form.severity,
      });
      await fetchAll();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.message || 'Failed to report incident');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (incidentId, status) => {
    if (!canWrite) return;
    setIsLoading(true);
    try {
      await apiClient.patch(`/api/security-incidents/${incidentId}/status`, { status });
      await fetchAll();
      setSelected((prev) => (prev && prev.incident_id === incidentId ? { ...prev, status } : prev));
    } catch (err) {
      setError(err.message || 'Failed to update status');
    } finally {
      setIsLoading(false);
    }
  };

  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-red-400 focus:ring-2 focus:ring-red-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-red-500 focus:ring-2 focus:ring-red-500/20 font-medium text-sm';

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-red-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Incidents</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-red-50 border-red-200/60 text-red-600'}`}><ShieldAlert className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.total}</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-rose-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open / Investigating</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200/60 text-rose-600'}`}><TriangleAlert className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.openCount}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>Need attention</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-orange-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Critical Severity</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' : 'bg-orange-50 border-orange-200/60 text-orange-600'}`}><Flame className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.critical}</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Resolved / Closed</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><CheckCircle2 className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.resolved}</span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`}>
        {/* Header */}
        <div className="px-6 pt-6 pb-5 sm:px-8 relative z-10 border-b border-slate-700/30 dark:border-slate-800/60">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl shrink-0 border shadow-md ${isDark ? 'bg-gradient-to-br from-red-500/25 via-rose-600/15 to-transparent border-red-500/30 text-red-400' : 'bg-gradient-to-br from-red-100 via-rose-50 to-white border-red-200 text-red-600'}`}>
                <ShieldAlert className="h-6 w-6 stroke-[2.5]" />
              </div>
              <div>
                <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Security Incident Management</h1>
                <p className={`mt-0.5 text-xs sm:text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Report, track, and resolve security incidents across all facilities.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0 flex-wrap">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search incidents…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all w-56 ${glassInput}`}
                />
              </div>
              <div className="relative">
                <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                  className={`pl-10 pr-8 py-2.5 rounded-xl border text-sm outline-none transition-all appearance-none cursor-pointer ${glassInput}`}>
                  <option value="all">All Statuses</option>
                  {STATUS_FLOW.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                </select>
              </div>
              <button
                onClick={handleReport}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 active:scale-95 text-white px-5 py-2.5 text-sm font-bold shadow-[0_4px_14px_rgba(239,68,68,0.35)] transition-all shrink-0"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" /> Report Incident
              </button>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="relative z-10 p-5 space-y-3">
          {error && (
            <div className={`rounded-xl p-3.5 text-sm font-medium flex items-center gap-3 ${isDark ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-rose-50/80 text-rose-600 border border-rose-200/60'}`}>
              <AlertTriangle className="h-5 w-5 shrink-0" /><span>{error}</span>
            </div>
          )}
          {isLoading ? (
            <div className={`px-6 py-12 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading incidents...</div>
          ) : visibleIncidents.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto max-w-sm flex flex-col items-center">
                <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><ShieldAlert className="h-6 w-6 text-slate-400" /></div>
                <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  {search || statusFilter !== 'all' ? 'No incidents match your filters.' : 'No security incidents reported. That\'s a good thing.'}
                </p>
              </div>
            </div>
          ) : (
            visibleIncidents.map((inc) => {
              const StatusIcon = STATUS_STYLES[inc.status]?.icon || CircleDot;
              const nextStatus = STATUS_FLOW[STATUS_FLOW.indexOf(inc.status) + 1];
              return (
                <div key={inc.incident_id}
                  className={`rounded-2xl border p-5 transition-all duration-200 ${isDark ? 'bg-slate-900/60 border-slate-800 hover:bg-slate-900' : 'bg-white border-slate-200 hover:shadow-md'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${SEVERITY_STYLES[inc.severity] || SEVERITY_STYLES.low}`}>
                          <Flame className="h-3 w-3" /> {inc.severity}
                        </span>
                        <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${STATUS_STYLES[inc.status]?.cls || STATUS_STYLES.open.cls}`}>
                          <StatusIcon className="h-3 w-3" /> {inc.status}
                        </span>
                        {inc.room_name && (
                          <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{inc.room_name}</span>
                        )}
                      </div>
                      <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>{inc.description}</p>
                      <p className={`text-xs mt-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        Reported by {inc.first_name} {inc.last_name} · {new Date(inc.reported_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    {canWrite && nextStatus && (
                      <button
                        onClick={() => handleStatusChange(inc.incident_id, nextStatus)}
                        className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all hover:scale-105 ${isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                        Move to {nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Report Incident Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 backdrop-blur-md">
          <div className={`w-full max-w-lg rounded-3xl border shadow-2xl ${isDark ? 'bg-slate-900/90 border-slate-700/50' : 'bg-white/95 border-white/60'}`}>
            <div className={`flex items-center justify-between border-b px-6 py-5 ${isDark ? 'border-slate-700/50' : 'border-slate-200/60'}`}>
              <div>
                <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Report Security Incident</h2>
                <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Describe what happened so it can be triaged.</p>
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
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Room (optional)</label>
                <select value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`}>
                  <option value="">-- No specific room --</option>
                  {rooms.map((r) => (
                    <option key={r.room_id} value={r.room_id}>{r.room_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Severity *</label>
                <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none ${glassInput}`}>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div>
                <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Description *</label>
                <textarea required rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What happened, when, and who was involved..."
                  className={`w-full rounded-xl border px-4 py-2.5 text-sm outline-none resize-none ${glassInput}`} />
              </div>

              <div className={`flex items-center justify-end gap-3 pt-4 ${isDark ? 'border-t border-slate-700/50' : 'border-t border-slate-200/60'}`}>
                <button type="button" onClick={() => { setError(null); setIsModalOpen(false); }}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-semibold transition-all ${isDark ? 'border-slate-700/50 text-slate-300 hover:bg-slate-800/60' : 'border-slate-200/80 text-slate-700 hover:bg-slate-50/80'}`}>
                  Cancel
                </button>
                <button type="submit" disabled={isLoading}
                  className="rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 disabled:opacity-50 text-white px-6 py-2.5 text-sm font-semibold shadow-lg transition-all">
                  {isLoading ? 'Reporting...' : 'Report Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
