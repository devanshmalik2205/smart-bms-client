import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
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
  Bar
} from "recharts";
export default function ParkingUtilizationAnalytics({ onBack, isDark }) {
    const [reservations, setReservations] = useState([]);
    const [slots, setSlots] = useState([]);
    const [loading, setLoading] = useState(true);

   useEffect(() => {
     Promise.all([
       fetch(`${import.meta.env.VITE_API_BASE_URL}/api/parking-reservations`).then(res => res.json()),
       fetch(`${import.meta.env.VITE_API_BASE_URL}/api/parking-slots`).then(res => res.json())
     ])
       .then(([reservationData, slotData]) => {
         setReservations(reservationData);
         setSlots(slotData);
         setLoading(false);
       })
       .catch(err => {
         console.error(err);
         setLoading(false);
       });
   }, []);

    if (loading) {
      return (
        <div className="flex justify-center items-center h-96">
          <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
        </div>
      );
    }
const totalSlots = slots.length;

const availableSlots = slots.filter(
  slot => slot.status === "available"
).length;

const occupiedSlots = slots.filter(
  slot => slot.status === "occupied"
).length;

const reservedSlots = slots.filter(
  slot => slot.status === "reserved"
).length;

const utilization =
  totalSlots > 0
    ? Math.round(((occupiedSlots + reservedSlots) / totalSlots) * 100)
    : 0;

    const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

    const weeklyCounts = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };

    reservations.forEach((reservation) => {
      const date = new Date(reservation.reservation_date);

      const day = days[(date.getDay() + 6) % 7];

      weeklyCounts[day]++;
    });

    const weeklyData = days.map((day) => ({
      day,
      utilization:
        totalSlots > 0
          ? Math.round((weeklyCounts[day] / totalSlots) * 100)
          : 0,
    }));

const pieData = [
  { name: "Available", value: availableSlots },
  { name: "Occupied", value: occupiedSlots },
  { name: "Reserved", value: reservedSlots }
];

const COLORS = ["#22c55e", "#ef4444", "#facc15"];
const employeeReservations = reservations.filter(
  (reservation) => reservation.reservation_type === "temporary"
).length;

const visitorReservations = reservations.filter(
  (reservation) => reservation.reservation_type === "visitor"
).length;
const employeeVisitorData = [
  {
    type: "Employee",
    count: employeeReservations,
  },
  {
    type: "Visitor",
    count: visitorReservations,
  },
];
 return (
   <div className="space-y-6">

     <div>
       <h2
         className={`text-xl sm:text-2xl font-bold ${
           isDark ? "text-white" : "text-slate-900"
         }`}
       >
         Analytics
       </h2>
     </div>

    {/* KPI Cards */}
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">

      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl p-5 shadow-lg transition-all duration-300 hover:scale-[1.02]">
        <h4 className="text-sm opacity-80">Total Slots</h4>
        <p className="text-3xl font-bold">{totalSlots}</p>
      </div>

      <div className="bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl p-5 shadow-lg transition-all duration-300 hover:scale-[1.02]">
        <h4 className="text-sm opacity-80">Available</h4>
        <p className="text-3xl font-bold">{availableSlots}</p>
      </div>

      <div className="bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl p-5 shadow-lg transition-all duration-300 hover:scale-[1.02]">
        <h4 className="text-sm opacity-80">Occupied</h4>
        <p className="text-3xl font-bold">{occupiedSlots}</p>
      </div>

      <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 text-white rounded-xl p-5 shadow-lg transition-all duration-300 hover:scale-[1.02]">
        <h4 className="text-sm opacity-80">Reserved</h4>
        <p className="text-3xl font-bold">{reservedSlots}</p>
      </div>

      <div className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl p-5 shadow-lg transition-all duration-300 hover:scale-[1.02] col-span-2 sm:col-span-1">
        <h4 className="text-sm opacity-80">Utilization</h4>
        <p className="text-3xl font-bold">{utilization}%</p>
      </div>

    </div>
    <div
      className={`rounded-xl p-4 sm:p-6 shadow ${
        isDark ? "bg-slate-900" : "bg-white"
      }`}
    >
      <h3
        className={`text-lg sm:text-xl font-semibold mb-4 ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        Weekly Parking Utilization
      </h3>

      <div className="h-[240px] sm:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={weeklyData}>
          <CartesianGrid strokeDasharray="3 3" />

          <XAxis dataKey="day" />

          <YAxis unit="%" />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="utilization"
            stroke="#2563eb"
            strokeWidth={3}
          />
        </LineChart>
      </ResponsiveContainer>
      </div>
    </div>

    <div
      className={`rounded-xl p-4 sm:p-6 shadow mt-6 ${
        isDark ? "bg-slate-900" : "bg-white"
      }`}
    >
      <h3
        className={`text-lg sm:text-xl font-semibold mb-4 ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        Slot Status Distribution
      </h3>

      <div className="h-[280px] sm:h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={pieData}
            cx="50%"
            cy="50%"
            outerRadius="80%"
            dataKey="value"
            label
          >
            {pieData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Pie>

          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
      </div>
    </div>
    <div
      className={`rounded-xl p-4 sm:p-6 shadow mt-6 ${
        isDark ? "bg-slate-900" : "bg-white"
      }`}
    >
      <h3
        className={`text-lg sm:text-xl font-semibold mb-4 ${
          isDark ? "text-white" : "text-slate-900"
        }`}
      >
        Employee vs Visitor Reservations
      </h3>

      <div className="h-[240px] sm:h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={employeeVisitorData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="type" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey="count" name="Reservations" radius={[6, 6, 0, 0]}>
            <Cell fill="#2563eb" />
            <Cell fill="#f59e0b" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      </div>
    </div>

   </div>
 );
}