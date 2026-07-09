import { useState, useEffect, useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Check, Sparkles, Clock } from 'lucide-react';

export default function GlassDatePicker({
  name,
  value,
  defaultValue = '',
  onChange,
  label,
  required = false,
  minDate,
  maxDate,
  className = '',
  isDark = true,
  placeholder = 'Select Date...'
}) {
  const [selectedDate, setSelectedDate] = useState(() => {
    return value || defaultValue || '';
  });

  // Sync state if prop changes
  useEffect(() => {
    if (value !== undefined && value !== selectedDate) {
      setSelectedDate(value);
    }
  }, [value]);

  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Parse selected date or fallback to today for calendar navigation
  const getInitialNavDate = () => {
    if (selectedDate) {
      const parts = selectedDate.split('-');
      if (parts.length === 3) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1);
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  };

  const [navDate, setNavDate] = useState(getInitialNavDate);
  const [showYearPicker, setShowYearPicker] = useState(false);

  // Close when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setShowYearPicker(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isOpen]);

  const handleSelectDay = (year, month, day) => {
    const formatted = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (minDate && new Date(formatted) < new Date(minDate)) return;
    if (maxDate && new Date(formatted) > new Date(maxDate)) return;
    setSelectedDate(formatted);
    setIsOpen(false);
    if (onChange) onChange(formatted);
  };

  const handlePreset = (presetType) => {
    const now = new Date();
    let target = new Date();
    if (presetType === 'yesterday') {
      target.setDate(now.getDate() - 1);
    } else if (presetType === 'tomorrow') {
      target.setDate(now.getDate() + 1);
    } else if (presetType === 'startOfMonth') {
      target = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (presetType === 'endOfMonth') {
      target = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }
    const formatted = target.toISOString().slice(0, 10);
    setSelectedDate(formatted);
    setNavDate(new Date(target.getFullYear(), target.getMonth(), 1));
    setIsOpen(false);
    if (onChange) onChange(formatted);
  };

  // Format date for display (e.g. "Oct 15, 2026")
  const getDisplayDate = () => {
    if (!selectedDate) return '';
    const parts = selectedDate.split('-');
    if (parts.length !== 3) return selectedDate;
    const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Generate calendar grid (42 cells)
  const generateGrid = () => {
    const year = navDate.getFullYear();
    const month = navDate.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const grid = [];
    // Previous month padding
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      grid.push({
        day: daysInPrevMonth - i,
        month: month - 1,
        year: month === 0 ? year - 1 : year,
        isCurrentMonth: false
      });
    }
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      grid.push({
        day: i,
        month: month,
        year: year,
        isCurrentMonth: true
      });
    }
    // Next month padding
    const remaining = 42 - grid.length;
    for (let i = 1; i <= remaining; i++) {
      grid.push({
        day: i,
        month: month + 1,
        year: month === 11 ? year + 1 : year,
        isCurrentMonth: false
      });
    }
    return grid;
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const todayStr = new Date().toISOString().slice(0, 10);

  // Generate year list for year picker (current year ± 30 years)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 61 }, (_, i) => currentYear - 40 + i).reverse();

  return (
    <div className={`relative inline-block w-full ${className}`} ref={containerRef}>
      {label && (
        <label className={`mb-1.5 block text-xs font-semibold uppercase tracking-wider ${
          isDark ? 'text-slate-300' : 'text-slate-600'
        }`}>
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}

      {/* Hidden input for HTML form submissions */}
      {name && <input type="hidden" name={name} value={selectedDate} />}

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
          <CalendarIcon className={`h-4 w-4 shrink-0 transition-colors ${
            selectedDate ? 'text-violet-500 dark:text-violet-400' : 'text-slate-400'
          }`} />
          <span className={selectedDate ? 'font-semibold tracking-wide' : 'text-slate-400 font-normal'}>
            {getDisplayDate() || placeholder}
          </span>
        </div>
        {selectedDate && (
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-bold uppercase ${
            isDark ? 'bg-violet-950/80 text-violet-300 border border-violet-800/50' : 'bg-violet-100 text-violet-700'
          }`}>
            Selected
          </span>
        )}
      </button>

      {/* Floating Popover Calendar */}
      {isOpen && (
        <div
          className={`absolute z-50 mt-2 p-4 rounded-2xl border shadow-2xl transition-all duration-200 animate-in fade-in zoom-in-95 w-[310px] sm:w-[330px] ${
            isDark
              ? 'bg-slate-900/95 border-slate-700/80 shadow-purple-950/50 text-slate-100'
              : 'bg-white/95 border-slate-200/80 shadow-xl shadow-slate-200/80 text-slate-800'
          }`}
          style={{ backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)' }}
        >
          {/* Header Nav */}
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/50 dark:border-slate-700/50">
            <button
              type="button"
              onClick={() => {
                const prev = new Date(navDate.getFullYear(), navDate.getMonth() - 1, 1);
                setNavDate(prev);
              }}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
              }`}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 font-bold text-sm">
              <button
                type="button"
                onClick={() => setShowYearPicker(!showYearPicker)}
                className={`px-2.5 py-1 rounded-lg transition-all hover:scale-105 flex items-center gap-1 ${
                  showYearPicker
                    ? 'bg-violet-600 text-white shadow-md shadow-violet-500/30'
                    : isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-100 text-slate-800'
                }`}
              >
                <span>{monthNames[navDate.getMonth()]}</span>
                <span className="text-violet-500 dark:text-violet-400 font-mono">{navDate.getFullYear()}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = new Date(navDate.getFullYear(), navDate.getMonth() + 1, 1);
                setNavDate(next);
              }}
              className={`p-1.5 rounded-lg transition-colors ${
                isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
              }`}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Year Picker Overlay or Day Grid */}
          {showYearPicker ? (
            <div className="max-h-[220px] overflow-y-auto pr-1 grid grid-cols-3 gap-1.5 py-1 custom-scrollbar">
              {years.map(y => (
                <button
                  key={y}
                  type="button"
                  onClick={() => {
                    setNavDate(new Date(y, navDate.getMonth(), 1));
                    setShowYearPicker(false);
                  }}
                  className={`py-2 rounded-xl text-xs font-mono font-bold transition-all ${
                    navDate.getFullYear() === y
                      ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-500/30 scale-105'
                      : isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          ) : (
            <>
              {/* Day of Week Headers */}
              <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                {weekDays.map(wd => (
                  <div key={wd} className={`text-[11px] font-bold uppercase tracking-wider py-1 ${
                    wd === 'Su' || wd === 'Sa' ? 'text-rose-500/80 dark:text-rose-400/80' : isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                    {wd}
                  </div>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-1">
                {generateGrid().map((cell, idx) => {
                  const cellDateStr = `${cell.year}-${String(cell.month + 1).padStart(2, '0')}-${String(cell.day).padStart(2, '0')}`;
                  const isSelected = selectedDate === cellDateStr;
                  const isToday = todayStr === cellDateStr;
                  const isWeekend = idx % 7 === 0 || idx % 7 === 6;
                  const isDisabled = (minDate && new Date(cellDateStr) < new Date(minDate)) || (maxDate && new Date(cellDateStr) > new Date(maxDate));

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectDay(cell.year, cell.month, cell.day)}
                      className={`h-9 w-9 mx-auto rounded-xl flex items-center justify-center text-xs font-semibold transition-all duration-150 relative ${
                        isDisabled
                          ? 'opacity-25 cursor-not-allowed text-slate-500'
                          : isSelected
                          ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-500/40 scale-105 font-bold z-10'
                          : !cell.isCurrentMonth
                          ? isDark ? 'text-slate-600 hover:text-slate-400 hover:bg-slate-800/40' : 'text-slate-300 hover:text-slate-500 hover:bg-slate-100/60'
                          : isToday
                          ? isDark ? 'bg-violet-500/20 text-violet-300 border border-violet-500/50 font-bold' : 'bg-violet-50 text-violet-700 border border-violet-300 font-bold'
                          : isWeekend
                          ? isDark ? 'text-rose-300/80 hover:bg-slate-800/80 hover:scale-105' : 'text-rose-600/80 hover:bg-slate-100 hover:scale-105'
                          : isDark ? 'text-slate-200 hover:bg-slate-800/80 hover:scale-105' : 'text-slate-700 hover:bg-slate-100 hover:scale-105'
                      }`}
                    >
                      {cell.day}
                      {isToday && !isSelected && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-violet-500" />
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Quick Presets Bar */}
          <div className={`mt-3 pt-3 border-t grid grid-cols-3 gap-1.5 text-[11px] font-medium ${
            isDark ? 'border-slate-700/50' : 'border-slate-200/60'
          }`}>
            <button
              type="button"
              onClick={() => handlePreset('today')}
              className={`py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
                isDark ? 'bg-slate-800/80 hover:bg-violet-950/80 text-slate-200 hover:text-violet-300 border border-slate-700/50' : 'bg-slate-100 hover:bg-violet-50 text-slate-700 hover:text-violet-700 border border-slate-200'
              }`}
            >
              <Sparkles className="h-3 w-3 text-amber-400" /> Today
            </button>
            <button
              type="button"
              onClick={() => handlePreset('yesterday')}
              className={`py-1.5 px-2 rounded-lg transition-all ${
                isDark ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => handlePreset('startOfMonth')}
              className={`py-1.5 px-2 rounded-lg transition-all truncate ${
                isDark ? 'bg-slate-800/80 hover:bg-slate-800 text-slate-300' : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
              }`}
              title="Start of Month"
            >
              1st of Mo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
