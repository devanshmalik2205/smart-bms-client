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
 * Fetch dynamic workforce permissions from backend (`Bugs #95, #96`)
 * Includes mutex locking against concurrent calls and exponential backoff retry logic.
 */
let cachedPermissions = null;
let activeFetchPromise = null;
const listeners = new Set();
let syncIntervalId = null;

export const fetchWorkforcePermissions = async (forceRefresh = false, retries = 2) => {
  if (cachedPermissions && !forceRefresh && !activeFetchPromise) return cachedPermissions;
  if (activeFetchPromise && !forceRefresh) {
    return activeFetchPromise;
  }

  activeFetchPromise = (async () => {
    let attempt = 0;
    while (attempt <= retries) {
      try {
        const res = await apiClient.get("/api/roles/permissions");
        cachedPermissions = Array.isArray(res.data) ? res.data : [];
        listeners.forEach(fn => {
          try { fn(cachedPermissions); } catch (e) { console.error("Permission listener error", e); }
        });
        activeFetchPromise = null;
        return cachedPermissions;
      } catch (err) {
        attempt++;
        if (attempt > retries) {
          console.error("Failed to fetch workforce permissions after retries:", err);
          activeFetchPromise = null;
          return cachedPermissions || [];
        }
        await new Promise(r => setTimeout(r, attempt * 500));
      }
    }
  })();

  return activeFetchPromise;
};

/**
 * Periodic background sync guarantee (`Bug #97`)
 * Registers a listener and ensures a single global sync interval without memory leaks.
 */
export const subscribeToWorkforcePermissions = (listener, intervalMs = 300000) => {
  listeners.add(listener);
  if (!syncIntervalId && typeof window !== "undefined") {
    syncIntervalId = setInterval(() => {
      fetchWorkforcePermissions(true);
    }, intervalMs);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && syncIntervalId) {
      clearInterval(syncIntervalId);
      syncIntervalId = null;
    }
  };
};

/**
 * DB-authoritative fallback (`Bug #98`): if permissions array is loading or temporarily empty,
 * allow standard fallback for core administrative roles so they are not locked out before sync completes.
 */
export const getDefaultWorkforceAccess = (roleCode, featureName, requiredAction = "read") => {
  const rc = String(roleCode || "").trim().toUpperCase();
  if (!rc) return false;
  if (rc === "SA" || rc === "PA") return true;
  if (rc === "HR") return true;
  if (rc === "CEO") return requiredAction === "read";
  if (rc === "BM" || rc === "DM" || rc === "MM" || rc === "SM") {
    if (featureName === "Attendance Management" || featureName === "Leave Management") {
      return true;
    }
  }
  if (rc === "EMP" || rc === "SS" || rc === "MS") {
    if (featureName === "Attendance Management" || featureName === "Leave Management" || featureName === "Payroll Management") {
      return requiredAction === "read";
    }
  }
  return false;
};

/**
 * Check permission helper (`Bug #98`)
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
  if (!p) {
    return getDefaultWorkforceAccess(roleCode, featureName, requiredAction);
  }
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
 * Haversine formula — distance in metres between two GPS points (`Bug #99`)
 */
export const getDistanceMeters = (lat1, lon1, lat2, lon2) => {
  const l1 = parseFloat(lat1);
  const ln1 = parseFloat(lon1);
  const l2 = parseFloat(lat2);
  const ln2 = parseFloat(lon2);
  if (isNaN(l1) || isNaN(ln1) || isNaN(l2) || isNaN(ln2)) return 0;
  const R = 6371000;
  const toRad = (deg) => deg * (Math.PI / 180);
  const dLat = toRad(l2 - l1);
  const dLon = toRad(ln2 - ln1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(l1)) * Math.cos(toRad(l2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
