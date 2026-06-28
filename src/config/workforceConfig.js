/**
 * ═══════════════════════════════════════════════════════════
 *  Workforce Management — Central Configuration
 * ═══════════════════════════════════════════════════════════
 *
 *  CHANGING THE OFFICE LOCATION
 *  ─────────────────────────────
 *  1. Open Google Maps → right-click your office building
 *  2. Click "What's here?" to see coordinates
 *  3. Update OFFICE_GPS.latitude and OFFICE_GPS.longitude below
 *  4. Adjust radiusMeters to suit your building size
 *     (100m = tight, 200m = normal, 300m = large campus)
 */

export const OFFICE_GPS = {
  latitude:     28.198169,    // ← Change to your office latitude
  longitude:    76.637184,    // ← Change to your office longitude
  radiusMeters: 1000,          // ← Max allowed distance from office (meters)
  label:        'Company Office',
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
