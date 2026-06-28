/**
 * ═══════════════════════════════════════════════════════════
 *  Workforce Management — Central Configuration
 * ═══════════════════════════════════════════════════════════
 */
import apiClient from '../services/apiClient';

/**
 * Fetch dynamic branch list for geofencing from the backend
 */
export const fetchBranchConfig = async (orgId = 'all') => {
  try {
    const res = await apiClient.get(`/api/branches/${orgId}`);
    return Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.error('Failed to fetch branch config:', err);
    return [];
  }
};

/**
 *  ATTENDANCE TIMING
 *  ──────────────────
 *  Check-In  button unlocks at  9:15 AM
 *  Check-Out button unlocks at  5:15 PM
 *  (or earlier if a Half Day is approved by manager)
 */
export const ATTENDANCE_TIMES = {
  checkIn:  { hour: 9,  minute: 15 },   // 9:15 AM
  checkOut: { hour: 17, minute: 15 },   // 5:15 PM
};

/**
 * Haversine formula — distance in metres between two GPS points
 */
export const getDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (deg) => deg * (Math.PI / 180);
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
