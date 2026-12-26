/**
 * Offline GPS geofence verification helper (anti-remote-open check).
 * Computes Haversine distance purely on-device without external APIs or leaking coordinates.
 */

export type LocationErrorReason = "unsupported" | "denied" | "timeout" | "outside" | "error";

export interface PositionResult {
  ok: true;
  lat: number;
  lng: number;
  accuracyMeters: number;
}

export interface PositionFailure {
  ok: false;
  reason: Exclude<LocationErrorReason, "outside">;
}

export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function requestCurrentPosition(
  timeoutMs: number = 10000
): Promise<PositionResult | PositionFailure> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve({ ok: false, reason: "unsupported" });
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          ok: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyMeters: Math.round(pos.coords.accuracy || 0),
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({ ok: false, reason: "denied" });
        } else if (err.code === err.TIMEOUT) {
          resolve({ ok: false, reason: "timeout" });
        } else {
          resolve({ ok: false, reason: "error" });
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30000 }
    );
  });
}

export async function verifyWithinSafeZone(
  homeLat: number,
  homeLng: number,
  radiusMeters: number
): Promise<{ ok: true } | { ok: false; reason: LocationErrorReason }> {
  const pos = await requestCurrentPosition();
  if (!pos.ok) return pos;
  const distance = haversineDistanceMeters(pos.lat, pos.lng, homeLat, homeLng);
  if (distance <= radiusMeters) {
    return { ok: true };
  }
  return { ok: false, reason: "outside" };
}
