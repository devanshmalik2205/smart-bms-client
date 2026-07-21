import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ScrollText, CheckCircle2, XCircle, LogOut, Search, AlertTriangle,
  Filter, Clock, RefreshCw
} from 'lucide-react';
import apiClient from '../services/apiClient';

export default function AccessLogging({ isDark, user }) {
  const [logs, setLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const pollRef = useRef(null);

  const fetchLogs = useCallback(async () => {
    setError(null);
    try {
      const params = {};
      if (statusFilter !== 'all') params.access_status = statusFilter;
      const res = await apiClient.get('/api/access-logs', { params });
      setLogs(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(err.message || 'Failed to fetch access logs');
    }
  }, [statusFilter]);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setIsLoading(true);
    fetchLogs().finally(() => setIsLoading(false));
    pollRef.current = setInterval(fetchLogs, 5000);
    return () => clearInterval(pollRef.current);
  }, [fetchLogs]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const visibleLogs = useMemo(() => {
    if (!search.trim()) return logs;
    const q = search.trim().toLowerCase();
    return logs.filter((l) =>
      `${l.first_name || ''} ${l.last_name || ''}`.toLowerCase().includes(q) ||
      (l.room_name || '').toLowerCase().includes(q)
    );
  }, [logs, search]);

  const kpiStats = useMemo(() => {
    const total = logs.length;
    const granted = logs.filter(l => l.access_status === 'granted').length;
    const denied = logs.filter(l => l.access_status === 'denied').length;
    const openSessions = logs.filter(l => l.access_status === 'granted' && !l.exit_time).length;
    return { total, granted, denied, openSessions };
  }, [logs]);

  const handleExit = async (logId) => {
    setIsLoading(true);
    try {
      await apiClient.patch(`/api/access-logs/${logId}/exit`);
      await fetchLogs();
    } catch (err) {
      setError(err.message || 'Failed to record exit');
    } finally {
      setIsLoading(false);
    }
  };

  const formatTime = (ts) => ts ? new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '—';

  const glassCard = isDark
    ? 'bg-gradient-to-b from-slate-900/90 via-slate-900/80 to-slate-950/90 border border-slate-700/60 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.12)]'
    : 'bg-gradient-to-b from-white/95 via-white/85 to-slate-50/90 border border-slate-200/90 shadow-[0_12px_30px_-10px_rgba(148,163,184,0.25),inset_0_1px_1px_rgba(255,255,255,1)]';

  const glassInput = isDark
    ? 'bg-slate-950/90 border border-slate-700/80 text-white placeholder-slate-500 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] focus:border-teal-400 focus:ring-2 focus:ring-teal-400/20 font-medium text-sm'
    : 'bg-slate-100/90 border border-slate-300/90 text-slate-900 placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.06)] focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 font-medium text-sm';

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-teal-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Events</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-teal-500/10 border-teal-500/20 text-teal-400' : 'bg-teal-50 border-teal-200/60 text-teal-600'}`}><ScrollText className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.total}</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-emerald-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Granted</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200/60 text-emerald-600'}`}><CheckCircle2 className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.granted}</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-rose-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Denied</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200/60 text-rose-600'}`}><XCircle className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.denied}</span>
          </div>
        </div>
        <div className={`p-5 rounded-2xl border transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl border-l-[5px] border-l-amber-500 ${glassCard}`}>
          <div className="flex items-center justify-between">
            <span className={`text-[11px] font-mono font-bold uppercase tracking-[0.15em] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Open Sessions</span>
            <div className={`p-2.5 rounded-xl shadow-inner border ${isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/60 text-amber-600'}`}><Clock className="h-4 w-4 stroke-[2.5]" /></div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className={`text-3xl sm:text-4xl font-black tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>{kpiStats.openSessions}</span>
            <span className={`text-xs font-semibold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>No exit recorded</span>
          </div>
        </div>
      </div>

      <div className={`rounded-2xl border overflow-hidden relative ${glassCard}`}>
        {/* Header */}
        <div className="px-6 pt-6 pb-5 sm:px-8 relative z-10 border-b border-slate-700/30 dark:border-slate-800/60">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-2xl shrink-0 border shadow-md ${isDark ? 'bg-gradient-to-br from-teal-500/25 via-cyan-600/15 to-transparent border-teal-500/30 text-teal-400' : 'bg-gradient-to-br from-teal-100 via-cyan-50 to-white border-teal-200 text-teal-600'}`}>
                <ScrollText className="h-6 w-6 stroke-[2.5]" />
              </div>
              <div>
                <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Access Logging</h1>
                <p className={`mt-0.5 text-xs sm:text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Live entry and exit events across all rooms. Refreshes automatically.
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
                  className={`pl-10 pr-4 py-2.5 rounded-xl border text-sm outline-none transition-all w-56 ${glassInput}`}
                />
              </div>
              <div className="relative">
                <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                  className={`pl-10 pr-8 py-2.5 rounded-xl border text-sm outline-none transition-all appearance-none cursor-pointer ${glassInput}`}>
                  <option value="all">All Statuses</option>
                  <option value="granted">Granted</option>
                  <option value="denied">Denied</option>
                </select>
              </div>
              <button onClick={fetchLogs} title="Refresh now"
                className={`p-2.5 rounded-xl border transition-all ${isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800/60' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                <RefreshCw className="h-4 w-4" />
              </button>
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
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Entry Time</th>
                  <th className="px-6 py-4">Exit Time</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-800/80 text-slate-100' : 'divide-slate-200/80 text-slate-900'}`}>
                {isLoading ? (
                  <tr><td colSpan={6} className={`px-6 py-12 text-center ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Loading logs...</td></tr>
                ) : visibleLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <div className="mx-auto max-w-sm flex flex-col items-center">
                        <div className={`rounded-full p-3 mb-3 ${isDark ? 'bg-slate-800/60' : 'bg-slate-100/80'}`}><ScrollText className="h-6 w-6 text-slate-400" /></div>
                        <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {search ? 'No log entries match your search.' : 'No access events recorded yet.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  visibleLogs.map((log) => (
                    <tr key={log.log_id} className={`transition-all duration-200 ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-white/40'}`}>
                      <td className="px-6 py-3.5 font-semibold">{log.first_name} {log.last_name}</td>
                      <td className={`px-6 py-3.5 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{log.room_name || '—'}</td>
                      <td className="px-6 py-3.5">
                        {log.access_status === 'granted' ? (
                          <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${isDark ? 'bg-emerald-900/30 border-emerald-700/60 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                            <CheckCircle2 className="h-3 w-3" /> Granted
                          </span>
                        ) : (
                          <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${isDark ? 'bg-rose-900/30 border-rose-700/60 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                            <XCircle className="h-3 w-3" /> Denied
                          </span>
                        )}
                      </td>
                      <td className={`px-6 py-3.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatTime(log.entry_time)}</td>
                      <td className={`px-6 py-3.5 text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{formatTime(log.exit_time)}</td>
                      <td className="px-6 py-4">
                        {log.access_status === 'granted' && !log.exit_time && (
                          <button onClick={() => handleExit(log.log_id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all hover:scale-105 ${isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800/60' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                            <LogOut className="h-3.5 w-3.5" /> Record Exit
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
