/**
 * ═══════════════════════════════════════════════════════════
 *  Workforce Management — Dynamic Configuration
 * ═══════════════════════════════════════════════════════════
 */
import apiClient from "../services/apiClient";

/**
 * Fetch dynamic branch list for geofencing & attendance hours from the backend
 */
export const fetchBranchConfig = async (orgId = "all") => {
  try {
    const res = await apiClient.get(`/api/branches/${orgId}`);
    return Array.isArray(res.data) ? res.data : [];
  } catch (err) {
    console.error("Failed to fetch branch config:", err);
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
    const res = await apiClient.get("/api/roles/permissions");
    cachedPermissions = Array.isArray(res.data) ? res.data : [];
    return cachedPermissions;
  } catch (err) {
    console.error("Failed to fetch workforce permissions:", err);
    return cachedPermissions || [];
  }
};

/**
 * DB-authoritative fallback: if a permission row is missing, deny by default.
 */
export const getDefaultWorkforceAccess = (
  _roleCode,
  _featureName,
  _requiredAction = "read",
) => false;

/**
 * Check permission helper
 */
export const hasWorkforceAccess = (
  permissions,
  roleCode,
  featureName,
  requiredAction = "read",
) => {
  if (!permissions || !Array.isArray(permissions) || permissions.length === 0) {
    return getDefaultWorkforceAccess(roleCode, featureName, requiredAction);
  }
  const normalizedRoleCode = String(roleCode || "")
    .trim()
    .toUpperCase();
  const p = permissions.find(
    (item) =>
      String(item.role_code || "")
        .trim()
        .toUpperCase() === normalizedRoleCode &&
      item.feature_name === featureName,
  );
  if (!p)
    return getDefaultWorkforceAccess(roleCode, featureName, requiredAction);
  return requiredAction === "write" ? !!p.can_write : !!p.can_read;
};

/**
 * Fetch dynamic leave types from backend
 */
let cachedLeaveTypes = null;
export const fetchLeaveTypes = async (forceRefresh = false) => {
  if (cachedLeaveTypes && !forceRefresh) return cachedLeaveTypes;
  try {
    const res = await apiClient.get("/api/leaves/types");
    cachedLeaveTypes =
      Array.isArray(res.data) && res.data.length > 0
        ? res.data
        : [
            "Annual Leave",
            "Sick Leave",
            "Casual Leave",
            "Half Day",
            "Maternity Leave",
            "Paternity Leave",
            "Work From Home",
            "Unpaid Leave",
          ];
    return cachedLeaveTypes;
  } catch (err) {
    console.error("Failed to fetch leave types:", err);
    return (
      cachedLeaveTypes || [
        "Annual Leave",
        "Sick Leave",
        "Casual Leave",
        "Half Day",
        "Maternity Leave",
        "Paternity Leave",
        "Work From Home",
        "Unpaid Leave",
      ]
    );
  }
};

/**
 * Haversine formula — distance in metres between two GPS points
 */
export const getDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const l1 = Number(lat1) || 0;
  const ln1 = Number(lon1) || 0;
  const l2 = Number(lat2) || 0;
  const ln2 = Number(lon2) || 0;
  const R = 6371000;
  const toRad = (deg) => deg * (Math.PI / 180);
  const dLat = toRad(l2 - l1);
  const dLon = toRad(ln2 - ln1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(l1)) * Math.cos(toRad(l2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
