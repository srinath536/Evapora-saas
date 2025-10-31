import * as turf from "@turf/turf";

// Creates a circular polygon (radius in km) for visualization or checks
export function generateGeoFencePolygon(lat: number, lon: number, radiusKm: number) {
  const circle = turf.circle([lon, lat], radiusKm, {
    steps: 36,
    units: "kilometers",
  });

  // Return full GeoJSON (used locally)
  return circle;
}

// Checks if viewer is inside polygon
export function isViewerInside(viewerLat: number, viewerLon: number, polygon: any) {
  const point = turf.point([viewerLon, viewerLat]);
  return turf.booleanPointInPolygon(point, polygon);
}

/**
 * ✅ Firestore-safe polygon creator
 * Instead of nested arrays, it flattens coordinates into {lat, lng} pairs.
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
    points: flatCoords, // Firestore-safe flat array
  };
}
