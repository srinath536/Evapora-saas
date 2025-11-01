import * as turf from "@turf/turf";

/**
 * ✅ Generate circular geofence polygon (GeoJSON format)
 */
export function generateGeoFencePolygon(lat: number, lon: number, radiusKm: number) {
  const circle = turf.circle([lon, lat], radiusKm, {
    steps: 36,
    units: "kilometers",
  });
  return circle;
}

/**
 * ✅ Firestore-safe flat polygon storage
 * (used when saving to database)
 */
export function createGeoFence(lat: number, lon: number, radiusKm: number) {
  const circle = turf.circle([lon, lat], radiusKm, {
    steps: 30,
    units: "kilometers",
  });

  const flatCoords = circle.geometry.coordinates[0].map(([lng, lat]: number[]) => ({
    lat,
    lng,
  }));

  return {
    center: { lat, lon },
    radiusKm,
    points: flatCoords,
  };
}

/**
 * ✅ Convert Firestore-style polygon (flat {lat, lng} points)
 * back into GeoJSON format for Turf.js
 */
export function convertFirestoreToPolygon(firestorePolygon: any) {
  if (!firestorePolygon || !firestorePolygon.points) return null;

  const coords = firestorePolygon.points.map((p: any) => [p.lng, p.lat]);
  if (coords.length > 0) coords.push(coords[0]); // close the polygon

  return turf.polygon([coords]);
}

/**
 * ✅ Check if viewer (lat/lon) is inside a polygon
 */
export function isViewerInside(
  viewerLat: number,
  viewerLon: number,
  polygon: any
) {
  const point = turf.point([viewerLon, viewerLat]);
  return turf.booleanPointInPolygon(point, polygon);
}

/**
 * ✅ Backup distance-based check
 */
export function isWithinRadius(
  viewerLat: number,
  viewerLon: number,
  centerLat: number,
  centerLon: number,
  radiusKm: number
) {
  const from = turf.point([viewerLon, viewerLat]);
  const to = turf.point([centerLon, centerLat]);
  const distance = turf.distance(from, to, { units: "kilometers" });
  return distance <= radiusKm;
}
