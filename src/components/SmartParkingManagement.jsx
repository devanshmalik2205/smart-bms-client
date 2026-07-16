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

     {activeTab !== "analytics" && (
       <button
         onClick={() => {
           if (activeTab === "slots") {
             openModal();
           } else if (activeTab === "reservations") {
             openReservationModal();
           }
         }}
         className="flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
       >
         <Plus className="h-4 w-4 mr-2" />

         {activeTab === "slots"
           ? "Add Slot"
           : "Add Reservation"}
       </button>
     )}
      </div>
      <div className="flex gap-3">

        <button
          onClick={() => setActiveTab("slots")}
          className={`px-5 py-2 rounded-lg ${
            activeTab === "slots"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          Parking Slots
        </button>

        <button
          onClick={() => setActiveTab("reservations")}
          className={`px-5 py-2 rounded-lg ${
            activeTab === "reservations"
              ? "bg-blue-600 text-white"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          Reservations
        </button>

        <button
          onClick={() => setActiveTab("analytics")}
          className={`px-5 py-2 rounded-lg ${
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
      )}

      {/* Table */}
      {activeTab === "slots" && (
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
              <th className="px-6 py-4">Vehicle Category</th>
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

               <td className="px-6 py-4 capitalize">
                 {slot.vehicle_category?.replace("_", " ")}
               </td>

               <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(slot.status)}`}>
                    {slot.status}
                  </span>
                </td>

              <td className="px-6 py-4 flex gap-2">

               <button
                 onClick={() => openModal(slot)}
               >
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
      )}
        {activeTab === "reservations" && (

        <div className={`rounded-xl border overflow-hidden ${
          isDark
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-slate-200"
        }`}>

        <table className="w-full">

        <thead className={`${
          isDark
            ? "bg-slate-800 text-slate-300"
            : "bg-slate-50 text-slate-600"
        }`}>
        <tr>
          <th className="px-4 py-3">ID</th>
          <th className="px-4 py-3">Employee</th>
          <th className="px-4 py-3">Reserved For</th>
          <th className="px-4 py-3">Slot</th>
          <th className="px-4 py-3">Date</th>
          <th className="px-4 py-3">Start</th>
          <th className="px-4 py-3">End</th>
         <th className="px-4 py-3">Status</th>
         <th className="px-4 py-3">Authorization</th>
         <th className="px-4 py-3">Vehicle No.</th>
         <th className="px-4 py-3">Actions</th>
        </tr>
        </thead>

        <tbody>

        {reservations.map((r) => (

        <tr
          key={r.reservation_id}
          className={`border-t ${
            isDark
              ? "border-slate-800 text-slate-300"
              : "border-slate-100 text-slate-700"
          }`}
        >

        <td className="px-4 py-3">{r.reservation_id}</td>

        <td className="px-4 py-3">
          {employees.find(e => e.employee_id === r.employee_id)
            ? `${employees.find(e => e.employee_id === r.employee_id).first_name} ${employees.find(e => e.employee_id === r.employee_id).last_name}`
            : r.employee_id}
        </td>
        <td className="px-4 py-3">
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

        <td className="px-4 py-3">{r.slot_id}</td>

        <td className="px-4 py-3">{r.reservation_date}</td>

        <td className="px-4 py-3">{r.start_time}</td>

        <td className="px-4 py-3">{r.end_time}</td>

       <td className="px-4 py-3">
         <span
           className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBadge(r.status)}`}
         >
           {r.status}
         </span>
       </td>
       <td className="px-4 py-3">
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

       <td className="px-4 py-3">
         {r.vehicle_number || "-"}
       </td>

       <td className="px-4 py-3 flex gap-3">

         <button
           onClick={() => openReservationModal(r)}
         >
           <Edit2 className="h-4 w-4 text-blue-500" />
         </button>

         <button
           onClick={() => deleteReservation(r.reservation_id)}
         >
           <Trash2 className="h-4 w-4 text-red-500" />
         </button>

       </td>

        </tr>

        ))}

        </tbody>

        </table>

        </div>

        )}
    {activeTab === "analytics" && (
      <ParkingUtilizationAnalytics
        isDark={isDark}
      />
    )}



      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center">

          <div className="bg-white rounded-xl p-6 w-[450px]">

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
                <option value="heavy_vehicle">Heavy Vehicle</option>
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
     <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">

       <div className="bg-white rounded-xl p-6 w-[500px]">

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

          {slots
            .filter((slot) => slot.status === "available")
            .map((slot) => (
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
            value={reservationForm.reservation_date}
            onChange={(e) =>
              setReservationForm({
                ...reservationForm,
                reservation_date: e.target.value
              })
            }
            className="w-full border rounded-lg px-3 py-2"
          />

          <div className="grid grid-cols-2 gap-3">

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