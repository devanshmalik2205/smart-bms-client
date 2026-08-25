import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";
import {
  ParkingSquare,
  CheckCircle2,
  Ban,
  Clock3,
  Gauge,
  Loader2,
  TrendingUp,
  PieChart as PieChartIcon,
  Users,
} from 'lucide-react';

const API = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const MetricCard = ({ title, value, icon: Icon, colorTheme, isDark }) => {
  const themes = {
    indigo: { light: 'bg-[#c8cff4] text-[#242b5c]', dark: 'bg-[#1b224d]/40 border-[#2a3473] text-[#c8cff4]', icon: 'text-[#3c4a9e]' },
    emerald: { light: 'bg-[#a3f0c2] text-[#135730]', dark: 'bg-[#0d4023]/40 border-[#156336] text-[#a3f0c2]', icon: 'text-[#1b8045]' },
    rose: { light: 'bg-[#ffc6c8] text-[#731a1e]', dark: 'bg-[#5c1619]/40 border-[#852024] text-[#ffc6c8]', icon: 'text-[#a12529]' },
    amber: { light: 'bg-[#ffe4a8] text-[#7a4a06]', dark: 'bg-[#4d3208]/40 border-[#7a4f0d] text-[#ffe4a8]', icon: 'text-[#b5790f]' },
    sky: { light: 'bg-[#c3eafb] text-[#124d6b]', dark: 'bg-[#0f3b54]/40 border-[#1a5b82] text-[#c3eafb]', icon: 'text-[#1e7ca8]' },
  };
  const theme = themes[colorTheme] || themes.sky;
  const styles = isDark ? `${theme.dark} border` : theme.light;

  return (
    <div className={`p-5 rounded-[1.5rem] flex flex-col justify-between transition-all hover:scale-[1.02] shadow-sm ${styles}`}>
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-bold tracking-tight">{title}</span>
        <Icon className={`w-5 h-5 ${isDark ? 'opacity-80' : theme.icon}`} />
      </div>
      <span className="text-4xl font-black tracking-tighter mt-4">{value}</span>
    </div>
  );
};

const ChartPanel = ({ title, icon: Icon, isDark, children }) => (
  <div className={`rounded-3xl border p-5 sm:p-7 shadow-sm ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white'}`}>
    <div className="flex items-center gap-2 mb-5">
      {Icon && <Icon className={`w-4 h-4 ${isDark ? 'text-slate-400' : 'text-slate-500'}`} />}
      <h3 className={`text-base sm:text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>{title}</h3>
    </div>
    {children}
  </div>
);

const CustomTooltip = ({ active, payload, label, isDark, suffix = '' }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className={`px-3 py-2 rounded-lg border text-xs font-bold shadow-lg ${isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
      {label && <div className={`mb-1 font-black ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color || p.fill }}>
          {p.name}: {p.value}{suffix}
        </div>
      ))}
    </div>
  );
};

// Richer tooltip for the utilization trend chart, styled with a glassy
// card, a bold day label and a colored headline stat.
const UtilizationTooltip = ({ active, payload, label, isDark }) => {
  if (!active || !payload || !payload.length) return null;
  const value = payload[0].value;
  return (
    <div
      className={`px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md min-w-[140px] ${
        isDark ? 'bg-slate-900/95 border-slate-700 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
      }`}
    >
      <div className={`text-xs font-bold mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{label}</div>
      <div className="text-sm font-black text-blue-500">Utilization: {value}%</div>
    </div>
  );
};

export default function ParkingUtilizationAnalytics({ onBack, isDark }) {
  const [reservations, setReservations] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch(`${API}/api/parking-reservations`).then((res) => res.json()),
      fetch(`${API}/api/parking-slots`).then((res) => res.json()),
    ])
      .then(([reservationData, slotData]) => {
        setReservations(reservationData);
        setSlots(slotData);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className={`w-full min-h-[400px] flex flex-col items-center justify-center ${isDark ? 'text-white' : 'text-slate-900'}`}>
        <Loader2 className="w-10 h-10 animate-spin text-blue-500 mb-4" />
        <p className="text-sm font-bold tracking-widest uppercase opacity-50">Crunching Analytics...</p>
      </div>
    );
  }

  const totalSlots = slots.length;
  const availableSlots = slots.filter((slot) => slot.status === "available").length;
  const occupiedSlots = slots.filter((slot) => slot.status === "occupied").length;
  const reservedSlots = slots.filter((slot) => slot.status === "reserved").length;

  const utilization = totalSlots > 0 ? Math.round(((occupiedSlots + reservedSlots) / totalSlots) * 100) : 0;

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeklyCounts = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };

  reservations.forEach((reservation) => {
    const date = new Date(reservation.reservation_date);
    const day = days[(date.getDay() + 6) % 7];
    weeklyCounts[day]++;
  });

  const weeklyData = days.map((day) => ({
    day,
    utilization: totalSlots > 0 ? Math.round((weeklyCounts[day] / totalSlots) * 100) : 0,
  }));

  const pieData = [
    { name: "Available", value: availableSlots },
    { name: "Occupied", value: occupiedSlots },
    { name: "Reserved", value: reservedSlots },
  ];

  const COLORS = isDark ? ["#34d399", "#fb7185", "#fbbf24"] : ["#22c55e", "#ef4444", "#facc15"];

  const employeeReservations = reservations.filter((r) => r.reservation_type === "temporary").length;
  const visitorReservations = reservations.filter((r) => r.reservation_type === "visitor").length;

  const employeeVisitorData = [
    { type: "Employee", count: employeeReservations },
    { type: "Visitor", count: visitorReservations },
  ];

  const axisColor = isDark ? '#64748b' : '#94a3b8';
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const legendStyle = { fontSize: 12, fontWeight: 600, color: isDark ? '#cbd5e1' : '#334155' };

  return (
    <div className="space-y-6">
      <div>
        <h2 className={`text-xl sm:text-2xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
          Parking Analytics
        </h2>
        <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          A live snapshot of slot utilization and reservation trends.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <MetricCard title="Total Slots" value={totalSlots} icon={ParkingSquare} colorTheme="indigo" isDark={isDark} />
        <MetricCard title="Available" value={availableSlots} icon={CheckCircle2} colorTheme="emerald" isDark={isDark} />
        <MetricCard title="Occupied" value={occupiedSlots} icon={Ban} colorTheme="rose" isDark={isDark} />
        <MetricCard title="Reserved" value={reservedSlots} icon={Clock3} colorTheme="amber" isDark={isDark} />
        <div className="col-span-2 sm:col-span-1">
          <MetricCard title="Utilization" value={`${utilization}%`} icon={Gauge} colorTheme="sky" isDark={isDark} />
        </div>
      </div>

      {/* Weekly utilization trend */}
      <ChartPanel title="Weekly Parking Utilization" icon={TrendingUp} isDark={isDark}>
        <div className="h-[260px] sm:h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyData} margin={{ top: 16, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="utilFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={isDark ? 0.45 : 0.35} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <filter id="lineGlow" x="-50%" y="-50%" width="200%" height="200%">
                  <feDropShadow dx="0" dy="3" stdDeviation="6" floodColor="#2563eb" floodOpacity={isDark ? 0.55 : 0.35} />
                </filter>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
              <XAxis dataKey="day" stroke={axisColor} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis unit="%" stroke={axisColor} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip
                content={<UtilizationTooltip isDark={isDark} />}
                cursor={{ stroke: isDark ? '#475569' : '#94a3b8', strokeDasharray: '4 4', strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey="utilization"
                name="Utilization"
                stroke="#2563eb"
                strokeWidth={3}
                fill="url(#utilFill)"
                style={{ filter: 'url(#lineGlow)' }}
                dot={{ r: 4, fill: '#2563eb', stroke: isDark ? '#0f1623' : '#ffffff', strokeWidth: 2 }}
                activeDot={{ r: 7, fill: '#2563eb', stroke: isDark ? '#0f1623' : '#ffffff', strokeWidth: 3 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartPanel>

      {/* Distribution + Employee vs Visitor side by side on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartPanel title="Slot Status Distribution" icon={PieChartIcon} isDark={isDark}>
          <div className="h-[280px] sm:h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip isDark={isDark} />} />
                <Legend wrapperStyle={legendStyle} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartPanel>

        <ChartPanel title="Employee vs Visitor Reservations" icon={Users} isDark={isDark}>
          <div className="h-[280px] sm:h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={employeeVisitorData} barSize={64}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="type" stroke={axisColor} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <YAxis stroke={axisColor} tick={{ fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip content={<CustomTooltip isDark={isDark} />} cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.15)' }} />
                <Bar dataKey="count" name="Reservations" radius={[8, 8, 0, 0]}>
                  <Cell fill="#2563eb" />
                  <Cell fill="#f59e0b" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartPanel>
      </div>
    </div>
  );
}
