import React, { useState, useEffect } from 'react';
import {
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Car,
  X
} from 'lucide-react';

export default function SmartParkingManagement({ onBack, isDark }) {

  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const fetchSlots = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/parking-slots"
      );

      const data = await response.json();

      setSlots(data);
    } catch (error) {
      console.error("Error fetching parking slots:", error);
    } finally {
      setLoading(false);
    }
  };
const deleteSlot = async (id) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/parking-slots/${id}`,
      {
        method: "DELETE"
      }
    );

    const data = await response.json();

    console.log("Delete response:", data);

    fetchSlots();
  } catch (error) {
    console.error("Error deleting slot:", error);
  }
};
useEffect(() => {
  fetchSlots();
}, []);



  const statusBadge = (status) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-700';
      case 'occupied':
        return 'bg-red-100 text-red-700';
      case 'reserved':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">

        <div>
          <button
            onClick={onBack}
            className={`text-sm flex items-center mb-2 ${
              isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ChevronRight className="h-4 w-4 mr-1 rotate-180" />
            Back to Modules
          </button>

          <h2 className={`text-2xl font-bold ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Smart Parking Management
          </h2>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Slot
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="bg-green-500 text-white rounded-xl p-5">
          <h4 className="text-sm">Available Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'available').length}
          </p>
        </div>

        <div className="bg-red-500 text-white rounded-xl p-5">
          <h4 className="text-sm">Occupied Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'occupied').length}
          </p>
        </div>

        <div className="bg-yellow-500 text-white rounded-xl p-5">
          <h4 className="text-sm">Reserved Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'reserved').length}
          </p>
        </div>

      </div>

      {/* Table */}
      <div className={`rounded-xl border overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-200'
      }`}>

        <table className="w-full text-left">

          <thead className={`${
            isDark
              ? 'bg-slate-800 text-slate-300'
              : 'bg-slate-50 text-slate-600'
          }`}>
            <tr>
              <th className="px-6 py-4">Slot ID</th>
              <th className="px-6 py-4">Slot Number</th>
              <th className="px-6 py-4">Zone</th>
              <th className="px-6 py-4">Type</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>

          <tbody>

            {slots.map((slot) => (
              <tr
                key={slot.slot_id}
                className={`border-t ${
                  isDark
                    ? 'border-slate-800 text-slate-300'
                    : 'border-slate-100 text-slate-700'
                }`}
              >
                <td className="px-6 py-4">
                  #{slot.slot_id}
                </td>

                <td className="px-6 py-4 font-semibold">
                  {slot.slot_number}
                </td>

                <td className="px-6 py-4">
                  Zone {slot.parking_zone_id}
                </td>

                <td className="px-6 py-4 capitalize">
                  {slot.slot_type}
                </td>

                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(slot.status)}`}>
                    {slot.status}
                  </span>
                </td>

              <td className="px-6 py-4 flex gap-2">

                <button>
                  <Edit2 className="h-4 w-4 text-blue-500" />
                </button>

                <button
                  onClick={() => {
                    console.log("Delete clicked", slot.slot_id);
                    deleteSlot(slot.slot_id);
                  }}
                >
                  <Trash2 className="h-4 w-4 text-red-500 cursor-pointer" />
                </button>

              </td>

              </tr>
            ))}

          </tbody>

        </table>
      </div>

      {/* Placeholder Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">

          <div className="bg-white rounded-xl p-6 w-[400px]">

            <div className="flex justify-between items-center mb-4">

              <h3 className="font-bold text-lg">
                Add Parking Slot
              </h3>

              <button onClick={() => setIsModalOpen(false)}>
                <X />
              </button>

            </div>

            <p className="text-gray-500">
              Form integration will be added with backend APIs.
            </p>

          </div>

        </div>
      )}

    </div>
  );
}