import { useState, useEffect, useRef } from 'react';
import { Clock, Sparkles, Check, Sun, Moon, Plus, Minus } from 'lucide-react';

export default function GlassTimePicker({
  name,
  value,
  defaultValue = '',
  onChange,
  label,
  required = false,
  className = '',
  isDark = true,
  placeholder = 'Select Time...'
}) {
  // Parse initial 24h string (e.g. "14:30") into hour (1-12), min (0-59), period ('AM'/'PM')
  const parse24 = (str) => {
    if (!str || typeof str !== 'string' || !str.includes(':')) {
      return { hour: 9, minute: 0, period: 'AM', valid: false };
    }
    const [hStr, mStr] = str.split(':');
    let h = parseInt(hStr, 10);
    const m = parseInt(mStr, 10);
    if (isNaN(h) || isNaN(m)) return { hour: 9, minute: 0, period: 'AM', valid: false };
    const period = h >= 12 ? 'PM' : 'AM';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return { hour: h, minute: m, period, valid: true };
  };

  const initial = parse24(value || defaultValue);
  const [hour, setHour] = useState(initial.hour);
  const [minute, setMinute] = useState(initial.minute);
  const [period, setPeriod] = useState(initial.period);
  const [hasSelected, setHasSelected] = useState(initial.valid || Boolean(value || defaultValue));

  // Sync when controlled value changes
  useEffect(() => {
    if (value !== undefined) {
      const p = parse24(value);
      if (p.valid) {
        setHour(p.hour);
        setMinute(p.minute);
        setPeriod(p.period);
        setHasSelected(true);
      } else if (!value) {
        setHasSelected(false);
      }
    }
  }, [value]);

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Close when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  // Convert current 12h state to 24h string (e.g. "14:30")
  const get24HourString = (h = hour, m = minute, p = period) => {
    let h24 = h;
    if (p === 'AM' && h === 12) h24 = 0;
    else if (p === 'PM' && h < 12) h24 += 12;
    return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleUpdate = (newH, newM, newP) => {
    setHour(newH);
    setMinute(newM);
    setPeriod(newP);
    setHasSelected(true);
    if (onChange) {
      onChange(get24HourString(newH, newM, newP));
    }
  };

  const handlePreset = (presetType) => {
    let h = 9, m = 0, p = 'AM';
    if (presetType === 'now') {
      const now = new Date();
      let nowH = now.getHours();
      m = now.getMinutes();
      p = nowH >= 12 ? 'PM' : 'AM';
      if (nowH === 0) h = 12;
      else if (nowH > 12) h = nowH - 12;
      else h = nowH;
    } else if (presetType === 'start') {
      h = 9; m = 0; p = 'AM';
    } else if (presetType === 'lunch') {
      h = 1; m = 0; p = 'PM';
    } else if (presetType === 'end') {
      h = 5; m = 0; p = 'PM';
    } else if (presetType === 'ot') {
      h = 6; m = 30; p = 'PM';
    }
    handleUpdate(h, m, p);
    setIsOpen(false);
  };

  const adjustMinute = (delta) => {
    let newM = minute + delta;
    let newH = hour;
    let newP = period;
    if (newM >= 60) {
      newM -= 60;
      newH += 1;
      if (newH === 12) newP = newP === 'AM' ? 'PM' : 'AM';
      if (newH > 12) newH = 1;
    } else if (newM < 0) {
      newM += 60;
      newH -= 1;
      if (newH === 11) newP = newP === 'AM' ? 'PM' : 'AM';
      if (newH < 1) newH = 12;
    }
    handleUpdate(newH, newM, newP);
  };

  const hoursList = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const commonMinutes = [0, 15, 30, 45];

  const time24 = hasSelected ? get24HourString() : '';

  return (
    <div className={`relative inline-block w-full ${className}`} ref={containerRef}>
      {label && (
        <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}>
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Hidden input for standard HTML form submissions */}
      {name && <input type="hidden" name={name} value={time24} />}

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-all duration-200 outline-none shadow-sm backdrop-blur-md ${
          isOpen
            ? 'border-violet-500 ring-2 ring-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-300'
            : isDark
            ? 'bg-slate-900/60 border-slate-700/60 text-slate-200 hover:bg-slate-800/80 hover:border-slate-600'
            : 'bg-white/80 border-slate-200 text-slate-800 hover:bg-slate-50/80 hover:border-slate-300 shadow-slate-200/50'
        }`}
      >
        <div className="flex items-center gap-2.5 truncate">
          <Clock className={`h-4 w-4 shrink-0 transition-colors ${
            hasSelected ? 'text-violet-500 dark:text-violet-400' : 'text-slate-400'
          }`} />
          <span className={hasSelected ? 'font-semibold tracking-wide font-mono' : 'text-slate-400 font-normal'}>
            {hasSelected ? `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${period}` : placeholder}
          </span>
        </div>
        {hasSelected && (
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold uppercase ${
            isDark ? 'bg-violet-950/80 text-violet-300 border border-violet-800/50' : 'bg-violet-100 text-violet-700'
          }`}>
            {time24}
          </span>
        )}
      </button>

      {/* Floating Popover Time Picker */}
      {isOpen && (
        <div
          className={`absolute z-50 mt-2 p-4 rounded-2xl border shadow-2xl transition-all duration-200 animate-in fade-in zoom-in-95 w-[310px] sm:w-[330px] ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/80 shadow-purple-950/50 text-slate-100'
              : 'bg-white/95 border-slate-200/80 shadow-xl shadow-slate-200/80 text-slate-800'
          }`}
          style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}
        >
          {/* AM / PM Toggle Bar */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/50 dark:border-slate-700/50">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Time Period</span>
            <div className="flex rounded-xl bg-slate-500/10 dark:bg-slate-800/60 p-1 border border-slate-200/40 dark:border-slate-700/50">
              <button
                type="button"
                onClick={() => handleUpdate(hour, minute, 'AM')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  period === 'AM'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/30 scale-105'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> AM
              </button>
              <button
                type="button"
                onClick={() => handleUpdate(hour, minute, 'PM')}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  period === 'PM'
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-500/30 scale-105'
                    : isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> PM
              </button>
            </div>
          </div>

          {/* Hours Grid (1 to 12) */}
          <div className="mb-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 block">Select Hour</span>
            <div className="grid grid-cols-6 gap-1.5">
              {hoursList.map(hVal => (
                <button
                  key={hVal}
                  type="button"
                  onClick={() => handleUpdate(hVal, minute, period)}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                    hour === hVal && hasSelected
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/30 scale-105'
                      : isDark ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {String(hVal).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* Minutes Selector */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Select Minutes</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => adjustMinute(-1)}
                  className={`p-1 rounded-lg text-xs font-bold transition-colors ${
                    isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                  title="Minus 1 minute"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="text-xs font-mono font-bold px-1.5 text-violet-500 dark:text-violet-400">
                  {String(minute).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => adjustMinute(1)}
                  className={`p-1 rounded-lg text-xs font-bold transition-colors ${
                    isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                  title="Plus 1 minute"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {commonMinutes.map(mVal => (
                <button
                  key={mVal}
                  type="button"
                  onClick={() => handleUpdate(hour, mVal, period)}
                  className={`py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                    minute === mVal && hasSelected
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/30 scale-105'
                      : isDark ? 'bg-slate-800/60 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                  }`}
                >
                  :{String(mVal).padStart(2, '0')}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Presets Bar */}
          <div className={`pt-3 border-t grid grid-cols-3 gap-1.5 text-[11px] font-medium ${
            isDark ? 'border-slate-700/50' : 'border-slate-200/60'
          }`}>
            <button
              type="button"
              onClick={() => handlePreset('now')}
              className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
                isDark ? 'bg-slate-800/80 hover:bg-violet-950/80 text-slate-200 hover:text-violet-300 border border-slate-700/50' : 'bg-slate-100 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200'
              }`}
            >
              <Sparkles className="h-3 w-3 text-amber-400" /> Now
            </button>
            <button
              type="button"
              onClick={() => handlePreset('start')}
              className={`py-1.5 px-2 rounded-lg transition-all truncate ${
                isDark ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
              }`}
              title="09:00 AM (Start)"
            >
              9:00 AM
            </button>
            <button
              type="button"
              onClick={() => handlePreset('end')}
              className={`py-1.5 px-2 rounded-lg transition-all truncate ${
                isDark ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
              }`}
              title="05:00 PM (End)"
            >
              5:00 PM
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
