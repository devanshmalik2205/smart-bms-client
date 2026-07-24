import React, { useState, useEffect } from 'react';
import ParkingUtilizationAnalytics from "./ParkingUtilizationAnalytics";
import {
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Car,
  X
} from 'lucide-react';

export default function SmartParkingManagement({ onBack, isDark }) {

 const [activeTab, setActiveTab] = useState("slots");

 const [slots, setSlots] = useState([]);
 const [reservations, setReservations] = useState([]);
 const [employees, setEmployees] = useState([]);
 const [employeeFilter, setEmployeeFilter] = useState("");
 const [statusFilter, setStatusFilter] = useState("");
 const [dateFilter, setDateFilter] = useState("");



 const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [isReservationModalOpen, setIsReservationModalOpen] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);


  const [reservationForm, setReservationForm] = useState({
    employee_id: "",
    slot_id: "",
    reservation_date: "",
    start_time: "",
    end_time: "",
    reservation_type: "temporary",
    vehicle_number: ""
  });


 const [formData, setFormData] = useState({
   parking_zone_id: '',
   slot_number: '',
   slot_type: 'standard',
   vehicle_category: '4_wheeler',
   status: 'available'
 });
  const fetchSlots = async () => {
    try {
     const response = await fetch(
       "https://smart-bms-api.onrender.com/api/parking-slots"
     );

      const data = await response.json();

      setSlots(data);
    } catch (error) {
      console.error("Error fetching parking slots:", error);
    } finally {
      setLoading(false);
    }
  };
const fetchReservations = async () => {
  try {
    const response = await fetch(
     "https://smart-bms-api.onrender.com/api/parking-reservations"
    );

    const data = await response.json();

    setReservations(data);
  } catch (error) {
    console.error("Error fetching reservations:", error);
  }
};
const fetchEmployees = async () => {
  try {
    const response = await fetch(
      "https://smart-bms-api.onrender.com/api/employees"
    );

    const data = await response.json();

    setEmployees(data);

  } catch (error) {
    console.error("Error fetching employees:", error);
  }
};
const deleteSlot = async (id) => {
  try {
    const response = await fetch(
                             `https://smart-bms-api.onrender.com/api/parking-slots/${id}`,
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
const deleteReservation = async (id) => {
  try {

    const response = await fetch(
      `https://smart-bms-api.onrender.com/api/parking-reservations/${id}`,
      {
        method: "DELETE"
      }
    );

    const data = await response.json();

    console.log(data);

    fetchReservations();

  } catch (error) {
    console.error(error);
  }
};
const openModal = (slot = null) => {
  if (slot) {
    setEditingSlot(slot);

   setFormData({
     parking_zone_id: slot.parking_zone_id,
     slot_number: slot.slot_number,
     slot_type: slot.slot_type,
     vehicle_category: slot.vehicle_category,
     status: slot.status
   });
  } else {
    setEditingSlot(null);

   setFormData({
     parking_zone_id: '',
     slot_number: '',
     slot_type: 'standard',
     vehicle_category: '4_wheeler',
     status: 'available'
   });
  }

  setIsModalOpen(true);
};
const openReservationModal = (reservation = null) => {

  if (reservation) {

    setEditingReservation(reservation);

    setReservationForm({
      employee_id: reservation.employee_id,
      slot_id: reservation.slot_id,
      reservation_date: reservation.reservation_date,
      start_time: reservation.start_time,
      end_time: reservation.end_time,
      reservation_type: reservation.reservation_type,
      vehicle_number: reservation.vehicle_number
    });

  } else {

    setEditingReservation(null);

    setReservationForm({
      employee_id: "",
      slot_id: "",
      reservation_date: "",
      start_time: "",
      end_time: "",
      reservation_type: "temporary",
      vehicle_number: ""
    });

  }

  setIsReservationModalOpen(true);
};

const handleInputChange = (e) => {
  setFormData({
    ...formData,
    [e.target.name]: e.target.value
  });
};

const handleSubmit = async (e) => {
  e.preventDefault();
  console.log("HANDLE SUBMIT WORKING");

  try {
    const url = editingSlot
      ? `https://smart-bms-api.onrender.com/api/parking-slots/${editingSlot.slot_id}`
       : `https://smart-bms-api.onrender.com/api/parking-slots`;

    const method = editingSlot ? "PUT" : "POST";

    await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(formData)
    });

    setIsModalOpen(false);
    fetchSlots();

  } catch (error) {
    console.error(error);
  }
};
const handleReservationSubmit = async (e) => {
  e.preventDefault();
  if (!reservationForm.employee_id) {
    alert("Please select an employee.");
    return;
  }

  if (!reservationForm.slot_id) {
    alert("Please select a parking slot.");
    return;
  }

  if (!reservationForm.vehicle_number.trim()) {
    alert("Vehicle number is required.");
    return;
  }

  if (reservationForm.end_time <= reservationForm.start_time) {
    alert("End time must be after Start time.");
    return;
  }
const conflictingReservation = reservations.find((reservation) => {


  if (
    editingReservation &&
    reservation.reservation_id === editingReservation.reservation_id
  ) {
    return false;
  }

  return (
    Number(reservation.slot_id) === Number(reservationForm.slot_id) &&
    reservation.reservation_date.split("T")[0] === reservationForm.reservation_date &&
    reservationForm.start_time < reservation.end_time &&
    reservationForm.end_time > reservation.start_time
  );
});

if (conflictingReservation) {
  alert(
    "This parking slot is already reserved for the selected date and time."
  );
  return;
}

  try {

   const url = editingReservation
     ? `https://smart-bms-api.onrender.com/api/parking-reservations/${editingReservation.reservation_id}`
     : "https://smart-bms-api.onrender.com/api/parking-reservations";

    const method = editingReservation ? "PUT" : "POST";

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        employee_id: Number(reservationForm.employee_id),
        slot_id: Number(reservationForm.slot_id),
        reservation_date: reservationForm.reservation_date,
        start_time: reservationForm.start_time,
        end_time: reservationForm.end_time,
        reservation_type: reservationForm.reservation_type,
        vehicle_number: reservationForm.vehicle_number
      })
    });

    if (!response.ok) {
      throw new Error("Failed to save reservation");
    }

    await fetchReservations();

    setIsReservationModalOpen(false);
    setEditingReservation(null);

  } catch (error) {
    console.error(error);
    alert("Failed to save reservation");
  }
};
useEffect(() => {
  fetchSlots();
  fetchReservations();
  fetchEmployees();
}, []);



 const statusBadge = (status) => {
   switch (status) {


     case "available":
       return "bg-green-100 text-green-700";

     case "occupied":
       return "bg-red-100 text-red-700";

     case "reserved":
       return "bg-yellow-100 text-yellow-700";


     case "active":
       return "bg-green-100 text-green-700";

     case "completed":
       return "bg-yellow-100 text-yellow-700";

     case "unauthorized":
       return "bg-red-100 text-red-700";

     default:
       return "bg-gray-100 text-gray-700";
   }
 };
const availableSlots = slots.filter((slot) => {

  // Ignore slots that aren't available
  if (slot.status !== "available") return false;

  // Before user selects date/time, show all available slots
  if (
    !reservationForm.reservation_date ||
    !reservationForm.start_time ||
    !reservationForm.end_time
  ) {
    return true;
  }

  // Check whether this slot already has a conflicting reservation
  const conflict = reservations.some((reservation) => {

    return (
      Number(reservation.slot_id) === Number(slot.slot_id) &&
      reservation.reservation_date.split("T")[0] === reservationForm.reservation_date &&
      reservationForm.start_time < reservation.end_time &&
      reservationForm.end_time > reservation.start_time &&
      (
        !editingReservation ||
        reservation.reservation_id !== editingReservation.reservation_id
      )
    );

  });

  return !conflict;
});
useEffect(() => {
  if (
    reservationForm.slot_id &&
    !availableSlots.some(
      (slot) => Number(slot.slot_id) === Number(reservationForm.slot_id)
    )
  ) {
    setReservationForm((prev) => ({
      ...prev,
      slot_id: "",
    }));
  }
}, [
  reservationForm.reservation_date,
  reservationForm.start_time,
  reservationForm.end_time,
  availableSlots,
  reservationForm.slot_id,
]);



  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

        <div>


          <h2 className={`text-xl sm:text-2xl font-bold ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}>
            Smart Parking Management
          </h2>
        </div>

     {activeTab !== "analytics" && (
       <button
         onClick={() => {
           if (activeTab === "slots") {
             openModal();
           } else if (activeTab === "reservations") {
             openReservationModal();
           }
         }}
         className="flex items-center justify-center px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md hover:shadow-lg transition-all w-full sm:w-auto"
       >
         <Plus className="h-4 w-4 mr-2" />

         {activeTab === "slots"
           ? "Add Slot"
           : "Add Reservation"}
       </button>
     )}
      </div>
      <div className="flex gap-2 sm:gap-3 overflow-x-auto pb-1 -mx-1 px-1">

        <button
          onClick={() => setActiveTab("slots")}
          className={`px-4 sm:px-5 py-2 rounded-lg whitespace-nowrap flex-shrink-0 ${
            activeTab === "slots"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          Parking Slots
        </button>

        <button
          onClick={() => setActiveTab("reservations")}
          className={`px-4 sm:px-5 py-2 rounded-lg whitespace-nowrap flex-shrink-0 ${
            activeTab === "reservations"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          Reservations
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-4 sm:px-5 py-2 rounded-lg whitespace-nowrap flex-shrink-0 ${
            activeTab === "analytics"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          Analytics
        </button>

      </div>

      {/* Stats */}
      {activeTab === "slots" && (

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        <div className="bg-gradient-to-r from-green-500 to-green-600 shadow-lg text-white rounded-xl p-5 transition-all duration-300 hover:scale-[1.02]">
          <h4 className="text-sm">Available Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'available').length}
          </p>
        </div>

        <div className="bg-gradient-to-r from-red-500 to-red-600 shadow-lg text-white rounded-xl p-5 transition-all duration-300 hover:scale-[1.02]">
          <h4 className="text-sm">Occupied Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'occupied').length}
          </p>
        </div>

        <div className="bg-gradient-to-r from-yellow-500 to-yellow-600 shadow-lg text-white rounded-xl p-5 transition-all duration-300 hover:scale-[1.02]">
          <h4 className="text-sm">Reserved Slots</h4>
          <p className="text-3xl font-bold">
            {slots.filter(s => s.status === 'reserved').length}
          </p>
        </div>

      </div>
      )}

      {/* Table */}
      {activeTab === "slots" && (
      <div className={`rounded-xl border overflow-hidden ${
        isDark
          ? 'bg-slate-900 border-slate-800'
          : 'bg-white border-slate-200'
      }`}>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full min-w-[640px] text-left">

          <thead className={`sticky top-0 z-10 ${
            isDark
              ? 'bg-slate-800 text-slate-300'
              : 'bg-slate-50 text-slate-600'
          }`}>
            <tr>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Slot ID</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Slot Number</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Zone</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Type</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Vehicle Category</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Status</th>
              <th className="px-3 sm:px-4 lg:px-6 py-3">Actions</th>
            </tr>
          </thead>

          <tbody>

            {slots.length === 0 && (
              <tr>
                <td colSpan={7} className="px-6 py-16">
                  <div className="flex flex-col items-center justify-center text-center gap-2">
                    <Car className={`h-10 w-10 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                    <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      No parking slots found.
                    </p>
                  </div>
                </td>
              </tr>
            )}

            {slots.map((slot) => (
              <tr
                key={slot.slot_id}
                className={`border-t transition-colors ${
                  isDark
                    ? 'border-slate-800 text-slate-300 hover:bg-slate-800'
                    : 'border-slate-100 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <td className="px-3 sm:px-4 lg:px-6 py-3">
                  #{slot.slot_id}
                </td>

                <td className="px-3 sm:px-4 lg:px-6 py-3 font-semibold">
                  {slot.slot_number}
                </td>

                <td className="px-3 sm:px-4 lg:px-6 py-3">
                  Zone {slot.parking_zone_id}
                </td>

               <td className="px-3 sm:px-4 lg:px-6 py-3 capitalize">
                 {slot.slot_type}
               </td>

               <td className="px-3 sm:px-4 lg:px-6 py-3 capitalize">
                 {slot.vehicle_category?.replace("_", " ")}
               </td>

               <td className="px-3 sm:px-4 lg:px-6 py-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(slot.status)}`}>
                    {slot.status}
                  </span>
                </td>

              <td className="px-3 sm:px-4 lg:px-6 py-3 flex gap-2">

               <button
                 onClick={() => openModal(slot)}
                 className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-blue-100'}`}
               >
                 <Edit2 className="h-4 w-4 text-blue-500" />
               </button>

                <button
                  onClick={() => {
                    console.log("Delete clicked", slot.slot_id);
                    deleteSlot(slot.slot_id);
                  }}
                  className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-red-100'}`}
                >
                  <Trash2 className="h-4 w-4 text-red-500 cursor-pointer" />
                </button>

              </td>

              </tr>
            ))}

          </tbody>

        </table>
        </div>
      </div>
      )}
        {activeTab === "reservations" && (

        <div className={`rounded-xl border overflow-hidden ${
          isDark
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-slate-200"
        }`}>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
        <table className="w-full min-w-[900px]">

        <thead className={`sticky top-0 z-10 ${
          isDark
            ? "bg-slate-800 text-slate-300"
            : "bg-slate-50 text-slate-600"
        }`}>
        <tr>
          <th className="px-3 sm:px-4 lg:px-6 py-3">ID</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">Employee</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">Reserved For</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">Slot</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">Date</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">Start</th>
          <th className="px-3 sm:px-4 lg:px-6 py-3">End</th>
         <th className="px-3 sm:px-4 lg:px-6 py-3">Status</th>
         <th className="px-3 sm:px-4 lg:px-6 py-3">Authorization</th>
         <th className="px-3 sm:px-4 lg:px-6 py-3">Vehicle No.</th>
         <th className="px-3 sm:px-4 lg:px-6 py-3">Actions</th>
        </tr>
        </thead>

        <tbody>

        {reservations.length === 0 && (
          <tr>
            <td colSpan={11} className="px-6 py-16">
              <div className="flex flex-col items-center justify-center text-center gap-2">
                <Car className={`h-10 w-10 ${isDark ? 'text-slate-600' : 'text-slate-300'}`} />
                <p className={`${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  No reservations found.
                </p>
              </div>
            </td>
          </tr>
        )}

        {reservations.map((r) => (

        <tr
          key={r.reservation_id}
          className={`border-t transition-colors ${
            isDark
              ? "border-slate-800 text-slate-300 hover:bg-slate-800"
              : "border-slate-100 text-slate-700 hover:bg-slate-100"
          }`}
        >

        <td className="px-3 sm:px-4 lg:px-6 py-3">{r.reservation_id}</td>

        <td className="px-3 sm:px-4 lg:px-6 py-3">
          {employees.find(e => e.employee_id === r.employee_id)
            ? `${employees.find(e => e.employee_id === r.employee_id).first_name} ${employees.find(e => e.employee_id === r.employee_id).last_name}`
            : r.employee_id}
        </td>
        <td className="px-3 sm:px-4 lg:px-6 py-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              r.reservation_type === "visitor"
                ? "bg-purple-100 text-purple-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {r.reservation_type === "visitor" ? "Visitor" : "Employee"}
          </span>
        </td>

        <td className="px-3 sm:px-4 lg:px-6 py-3">{r.slot_id}</td>

       <td className="px-3 sm:px-4 lg:px-6 py-3">
         {new Date(r.reservation_date).toLocaleDateString("en-GB", {
           day: "2-digit",
           month: "short",
           year: "numeric",
         })}
       </td>

        <td className="px-3 sm:px-4 lg:px-6 py-3">{r.start_time}</td>

        <td className="px-3 sm:px-4 lg:px-6 py-3">{r.end_time}</td>

       <td className="px-3 sm:px-4 lg:px-6 py-3">
         <span
           className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(r.status)}`}
         >
           {r.status}
         </span>
       </td>
       <td className="px-3 sm:px-4 lg:px-6 py-3">
         <span
           className={`px-3 py-1 rounded-full text-xs font-semibold ${
             r.is_authorized
               ? "bg-green-100 text-green-700"
               : "bg-red-100 text-red-700"
           }`}
         >
           {r.is_authorized ? "Authorized" : "Unauthorized"}
         </span>
       </td>

       <td className="px-3 sm:px-4 lg:px-6 py-3">
         {r.vehicle_number || "-"}
       </td>

       <td className="px-3 sm:px-4 lg:px-6 py-3 flex gap-2">

         <button
           onClick={() => openReservationModal(r)}
           className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-blue-100'}`}
         >
           <Edit2 className="h-4 w-4 text-blue-500" />
         </button>

         <button
           onClick={() => deleteReservation(r.reservation_id)}
           className={`p-2 rounded-lg transition ${isDark ? 'hover:bg-slate-700' : 'hover:bg-red-100'}`}
         >
           <Trash2 className="h-4 w-4 text-red-500" />
         </button>

       </td>

        </tr>

        ))}

        </tbody>

        </table>
        </div>

        </div>

        )}
    {activeTab === "analytics" && (
      <ParkingUtilizationAnalytics
        isDark={isDark}
      />
    )}



      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">

          <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">

            <div className="flex justify-between items-center mb-4">

              <h3 className="font-bold text-lg">
                {editingSlot ? "Edit Parking Slot" : "Add Parking Slot"}
              </h3>

              <button onClick={() => setIsModalOpen(false)}>
                <X />
              </button>

            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              <input
                type="number"
                name="parking_zone_id"
                placeholder="Parking Zone ID"
                value={formData.parking_zone_id}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
                required
              />

              <input
                type="text"
                name="slot_number"
                placeholder="Slot Number"
                value={formData.slot_number}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
                required
              />

              <select
                name="slot_type"
                value={formData.slot_type}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="standard">Standard</option>
                <option value="handicap">Handicap</option>
                <option value="reserved">Reserved</option>
              </select>

              <select
                name="vehicle_category"
                value={formData.vehicle_category}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="2_wheeler">2 Wheeler</option>
                <option value="4_wheeler">4 Wheeler</option>
              </select>

              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="available">Available</option>
                <option value="occupied">Occupied</option>
                <option value="reserved">Reserved</option>
              </select>

              <div className="flex justify-end gap-2 pt-2">

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border rounded-lg"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg"
                >
                  {editingSlot ? "Update Slot" : "Create Slot"}
                </button>

              </div>

            </form>

          </div>

         </div>
       )}
   {isReservationModalOpen && (
     <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">

       <div className="bg-white rounded-xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto">

         <div className="flex justify-between items-center mb-5">

          <h3 className="text-xl font-bold">
            {editingReservation ? "Edit Reservation" : "Add Reservation"}
          </h3>

          <button
            onClick={() => {
              setIsReservationModalOpen(false);
              setEditingReservation(null);
            }}
          >
             <X />
           </button>

         </div>

       <form
         onSubmit={handleReservationSubmit}
         className="space-y-4"
       >

          <select
            value={reservationForm.employee_id}
            onChange={(e) =>
              setReservationForm({
                ...reservationForm,
                employee_id: e.target.value
              })
            }
            className="w-full border rounded-lg px-3 py-2"
            required
          >
            <option value="">Select Employee</option>

            {employees.map((employee) => (
              <option
                key={employee.employee_id}
                value={employee.employee_id}
              >
                {employee.first_name} {employee.last_name} (ID: {employee.employee_id})
              </option>
            ))}
          </select>

         <select
           value={reservationForm.slot_id}
           onChange={(e) =>
             setReservationForm({
               ...reservationForm,
               slot_id: e.target.value
             })
           }
           className="w-full border rounded-lg px-3 py-2"
           required
         >
           <option value="">Select Parking Slot</option>

         {availableSlots.map((slot) => (
             <option
               key={slot.slot_id}
               value={slot.slot_id}
             >
               {slot.slot_number} ({slot.status})
             </option>
           ))}
         </select>

         <input
           type="date"
           min={new Date().toISOString().split("T")[0]}
           value={reservationForm.reservation_date}
           onChange={(e) =>
             setReservationForm({
               ...reservationForm,
               reservation_date: e.target.value
             })
           }
           className="w-full border rounded-lg px-3 py-2"
           required
         />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

            <input
              type="time"
              value={reservationForm.start_time}
              onChange={(e) =>
                setReservationForm({
                  ...reservationForm,
                  start_time: e.target.value
                })
              }
              className="border rounded-lg px-3 py-2"
            />

            <input
              type="time"
              value={reservationForm.end_time}
              onChange={(e) =>
                setReservationForm({
                  ...reservationForm,
                  end_time: e.target.value
                })
              }
              className="border rounded-lg px-3 py-2"
            />

          </div>

          <select
            value={reservationForm.reservation_type}
            onChange={(e) =>
              setReservationForm({
                ...reservationForm,
                reservation_type: e.target.value
              })
            }
            className="w-full border rounded-lg px-3 py-2"
          >
            <option value="temporary">Temporary</option>
            <option value="permanent">Permanent</option>
            <option value="visitor">Visitor</option>
          </select>

          <input
            type="text"
            placeholder="Vehicle Number"
            value={reservationForm.vehicle_number}
            onChange={(e) =>
              setReservationForm({
                ...reservationForm,
                vehicle_number: e.target.value
              })
            }
            className="w-full border rounded-lg px-3 py-2"
          />

          <div className="flex justify-end gap-3">

            <button
              type="button"
             onClick={() => {
               setIsReservationModalOpen(false);
               setEditingReservation(null);
             }}
              className="px-4 py-2 border rounded-lg"
            >
              Cancel
            </button>

           <button
             type="submit"
             className="px-4 py-2 bg-blue-600 text-white rounded-lg"
           >
             {editingReservation ? "Update Reservation" : "Create Reservation"}
           </button>

          </div>

        </form>

       </div>

     </div>
   )}
     </div>
   );
 }