/**
 * ═══════════════════════════════════════════════════════════
 *  Workforce Management — Dynamic Configuration
 * ═══════════════════════════════════════════════════════════
 */
import apiClient from '../services/apiClient';

/**
 * Fetch dynamic branch list for geofencing & attendance hours from the backend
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
 * Fetch dynamic workforce permissions from backend
 */
let cachedPermissions = null;
export const fetchWorkforcePermissions = async (forceRefresh = false) => {
  if (cachedPermissions && !forceRefresh) return cachedPermissions;
  try {
    const res = await apiClient.get('/api/roles/permissions');
    cachedPermissions = Array.isArray(res.data) ? res.data : [];
    return cachedPermissions;
  } catch (err) {
    console.error('Failed to fetch workforce permissions:', err);
    return cachedPermissions || [];
  }
};

/**
 * Check permission helper
 */
export const hasWorkforceAccess = (permissions, roleCode, featureName, requiredAction = 'read') => {
  if (!permissions || !Array.isArray(permissions)) return false;
  // Platform Admins and Super Admins always have access
  if (roleCode === 'PA' || roleCode === 'SA') return true;
  const p = permissions.find(item => item.role_code === roleCode && item.feature_name === featureName);
  if (!p) return false;
  return requiredAction === 'write' ? !!p.can_write : !!p.can_read;
};

/**
 * Fetch dynamic leave types from backend
 */
let cachedLeaveTypes = null;
export const fetchLeaveTypes = async (forceRefresh = false) => {
  if (cachedLeaveTypes && !forceRefresh) return cachedLeaveTypes;
  try {
    const res = await apiClient.get('/api/leaves/types');
    cachedLeaveTypes = Array.isArray(res.data) && res.data.length > 0 ? res.data : [
      'Annual Leave', 'Sick Leave', 'Casual Leave', 'Half Day', 'Maternity Leave', 'Paternity Leave', 'Work From Home', 'Unpaid Leave'
    ];
    return cachedLeaveTypes;
  } catch (err) {
    console.error('Failed to fetch leave types:', err);
    return cachedLeaveTypes || [
      'Annual Leave', 'Sick Leave', 'Casual Leave', 'Half Day', 'Maternity Leave', 'Paternity Leave', 'Work From Home', 'Unpaid Leave'
    ];
  }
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
