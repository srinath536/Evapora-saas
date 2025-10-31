"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import "leaflet-control-geocoder/dist/Control.Geocoder.css";

interface Props {
  radius: number | "" | null;
  setLat: (lat: number) => void;
  setLon: (lon: number) => void;
  lat: number | null;
  lon: number | null;
}

export default function LeafletMapWithSearch({ radius, setLat, setLon, lat, lon }: Props) {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const circleRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      const L = await import("leaflet");
      await import("leaflet-control-geocoder");

      if (!mapRef.current) {
        // Create map
        const map = L.map("map").setView([20.5937, 78.9629], 5);
        mapRef.current = map;

        // Add base layer
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
        }).addTo(map);

        // Custom marker icon
        const customIcon = L.icon({
          iconUrl: "https://cdn-icons-png.flaticon.com/512/684/684908.png", // location pin icon
          iconSize: [35, 35],
          iconAnchor: [17, 34],
        });

        // Add geocoder (search bar)
        // @ts-ignore
        const geocoder = L.Control.geocoder({
          defaultMarkGeocode: false,
        })
          .on("markgeocode", (e: any) => {
            const center = e.geocode.center;
            setLat(center.lat);
            setLon(center.lng);

            if (markerRef.current) markerRef.current.remove();
            if (circleRef.current) circleRef.current.remove();

            markerRef.current = L.marker(center, { icon: customIcon }).addTo(map);
            if (radius) {
              circleRef.current = L.circle(center, {
                radius: Number(radius) * 1000,
                color: "#00BFFF",
                fillColor: "#00BFFF",
                fillOpacity: 0.2,
              }).addTo(map);
            }

            map.setView(center, 13);
          })
          .addTo(map);

        // Change geocoder input text color
        const geocoderInput = document.querySelector(".leaflet-control-geocoder-form input");
        if (geocoderInput) {
          (geocoderInput as HTMLInputElement).style.color = "#00BFFF";
          (geocoderInput as HTMLInputElement).style.fontWeight = "bold";
          (geocoderInput as HTMLInputElement).style.background = "#111";
          (geocoderInput as HTMLInputElement).style.border = "1px solid #444";
        }

        // Allow user to click manually
        map.on("click", (e: any) => {
          const { lat, lng } = e.latlng;
          setLat(lat);
          setLon(lng);

          if (markerRef.current) markerRef.current.remove();
          if (circleRef.current) circleRef.current.remove();

          markerRef.current = L.marker([lat, lng], { icon: customIcon }).addTo(map);
          if (radius) {
            circleRef.current = L.circle([lat, lng], {
              radius: Number(radius) * 1000,
              color: "#00BFFF",
              fillColor: "#00BFFF",
              fillOpacity: 0.2,
            }).addTo(map);
          }
        });
      }
    })();
  }, [radius, setLat, setLon]);

  // ✅ Re-render circle when radius changes dynamically
  useEffect(() => {
    (async () => {
      if (!mapRef.current || !lat || !lon) return;
      const L = await import("leaflet");

      if (circleRef.current) circleRef.current.remove();
      circleRef.current = L.circle([lat, lon], {
        radius: Number(radius) * 1000,
        color: "#00BFFF",
        fillColor: "#00BFFF",
        fillOpacity: 0.2,
      }).addTo(mapRef.current);
    })();
  }, [radius, lat, lon]);

  return (
    <div
      id="map"
      style={{
        height: "300px",
        width: "100%",
        borderRadius: "10px",
        overflow: "hidden",
      }}
    ></div>
  );
}
