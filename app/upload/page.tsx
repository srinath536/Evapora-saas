"use client";

import React, { useEffect, useRef, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { createGeoFence } from "@/lib/geoUtils";
import "@/styles/dashboard.css";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

// Dynamically import Leaflet only on the client
const LeafletMapWithSearch = dynamic(() => import("../../components/LeafletMapWithSearch"), {
  ssr: false,
});

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [expiry, setExpiry] = useState("");
  const [maxViews, setMaxViews] = useState<number | "">("");
  const [password, setPassword] = useState("");
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [radius, setRadius] = useState<number | "">("");
  const [link, setLink] = useState("");
  const router = useRouter();

  // ✅ Upload logic
  const handleUpload = async () => {
    const user = auth.currentUser;
    if (!file || !user) return alert("Missing file or not logged in.");

    const fileID = `${Date.now()}_${file.name}`;
    const reader = new FileReader();

    reader.onload = async () => {
      const base64 = reader.result as string;
      localStorage.setItem(fileID, base64);

      const geoFencePolygon =
        lat && lon && radius
          ? createGeoFence(lat, lon, Number(radius))
          : null;

      await setDoc(doc(db, "files", fileID), {
        fileID,
        creatorUID: user.uid,
        fileName: file.name,
        expiryTime: expiry ? new Date(expiry).toISOString() : null,
        maxViews: maxViews || null,
        viewCount: 0,
        password: password || null,
        geoFencePolygon,
        status: "active",
        createdAt: serverTimestamp(),
      });

      setLink(`${window.location.origin}/file/${fileID}`);
    };

    reader.readAsDataURL(file);
  };

  return (
    <div
      className="dashboard-container"
      style={{ color: "white", backgroundColor: "black", minHeight: "100vh" }}
    >
      <h2>🧾 Generate a Secure File Link</h2>

      <div className="upload-form">
        <input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        <input
          type="datetime-local"
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
        <input
          type="number"
          value={maxViews}
          onChange={(e) => setMaxViews(Number(e.target.value))}
          placeholder="Max views (optional)"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Optional password"
        />

        {/* 🌍 Map Section */}
        <div className="geo-section" style={{ marginTop: "20px" }}>
          <LeafletMapWithSearch
            radius={radius}
            setLat={setLat}
            setLon={setLon}
            lat={lat}
            lon={lon}
          />

          <input
            type="number"
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            placeholder="Radius in km (optional)"
            style={{ marginTop: "10px" }}
          />
        </div>

        <button onClick={handleUpload} className="white-btn">
          Generate Link
        </button>
        <button className="white-btn" onClick={() => router.push("/dashboard")}>
          ⬅ Back to Dashboard
        </button>
      </div>

      {link && (
        <p className="generated-link" style={{ marginTop: "20px" }}>
          ✅ Link generated:{" "}
          <a
            href={link}
            target="_blank"
            style={{ color: "white", textDecoration: "underline" }}
          >
            {link}
          </a>
        </p>
      )}
    </div>
  );
}
