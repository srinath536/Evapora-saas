"use client";

import React, { useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { createGeoFence } from "@/lib/geoUtils";
import "@/styles/upload.css";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

// Dynamically import Leaflet map client-side only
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
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  // ✅ Reset all fields
  const resetAll = () => {
    setFile(null);
    setExpiry("");
    setMaxViews("");
    setPassword("");
    setLat(null);
    setLon(null);
    setRadius("");
    setLink("");
    setMessage("");
  };

  const handleUpload = async () => {
    const user = auth.currentUser;
    if (!file || !user) return alert("Please select a file and make sure you're logged in.");

    setUploading(true);
    const fileID = `${Date.now()}_${file.name}`;
    const reader = new FileReader();

    reader.onload = async () => {
      const base64 = reader.result as string;
      localStorage.setItem(fileID, base64);

      const geoFencePolygon =
        lat && lon && radius ? createGeoFence(lat, lon, Number(radius)) : null;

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
      setUploading(false);
      setMessage("✅ Link generated successfully!");
      setTimeout(() => setMessage(""), 3000); // Message fades after 3s
    };

    reader.readAsDataURL(file);
  };

  // ✅ Copy to clipboard
  const copyToClipboard = () => {
    navigator.clipboard.writeText(link);
    setMessage("📋 Link copied to clipboard!");
    setTimeout(() => setMessage(""), 2000);
  };

  return (
    <div className="upload-page-container">
      <div className="upload-card">
        <div className="top-bar">
          <button className="reset-btn" onClick={resetAll}>
            🔄 Reset
          </button>
        </div>

        <h2 className="upload-title">🧾 Generate Secure File Link</h2>

        <div className="upload-fields">
          <label>Choose File</label>
          <div className="file-input-container">
            <input
              type="file"
              id="fileInput"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              disabled={!!file}
            />
            {file && (
              <div className="file-info">
                <span>{file.name}</span>
                <button className="remove-file-btn" onClick={() => setFile(null)}>
                  ✖
                </button>
              </div>
            )}
          </div>

          <label>Expiry Time</label>
          <input
            type="datetime-local"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
          />

          <label>Max Views (optional)</label>
          <input
            type="number"
            value={maxViews}
            onChange={(e) => setMaxViews(Number(e.target.value))}
            placeholder="e.g. 3"
          />

          <label>Password (optional)</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Set a password"
          />

          <label>Geo-fence Radius (km)</label>
          <div className="geo-container">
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
              placeholder="Radius in km"
            />
          </div>
        </div>

        <div className="upload-actions">
          {!link ? (
            <button
              onClick={handleUpload}
              className="upload-btn"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Generate Link"}
            </button>
          ) : (
            <button
              className="upload-btn"
              onClick={() => {
                copyToClipboard();
                window.open(link, "_blank");
              }}
            >
              Share It 🔗
            </button>
          )}

          <button
            className="secondary-btn"
            onClick={() => router.push("/dashboard")}
          >
            ⬅ Back to Dashboard
          </button>
        </div>

        {message && <p className="message-popup">{message}</p>}

        {link && (
          <div className="link-section">
            <p>✅ Your Link:</p>
            <div className="link-box">
              <input
                type="text"
                value={link}
                readOnly
                className="generated-link-input"
              />
              <button className="copy-btn" onClick={copyToClipboard}>
                📋 Copy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
