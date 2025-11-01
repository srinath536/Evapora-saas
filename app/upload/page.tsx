"use client";

import React, { useState, useRef } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { createGeoFence } from "@/lib/geoUtils";
import "@/styles/upload.css";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { FaEye, FaEyeSlash } from "react-icons/fa";

const LeafletMapWithSearch = dynamic(() => import("../../components/LeafletMapWithSearch"), { ssr: false });

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [expiry, setExpiry] = useState("");
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDate, setTempDate] = useState("");
  const [maxViews, setMaxViews] = useState<number | "">("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [radius, setRadius] = useState<number | "">("");
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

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
    if (fileInputRef.current) fileInputRef.current.value = "";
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

      const geoFencePolygon = lat && lon && radius ? createGeoFence(lat, lon, Number(radius)) : null;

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
      setTimeout(() => setMessage(""), 3000);
    };

    reader.readAsDataURL(file);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(link);
    setMessage("📋 Link copied to clipboard!");
    setTimeout(() => setMessage(""), 2000);
  };

  return (
    <div className="upload-page-container">
      <div className="upload-card">
        <div className="top-bar">
          <button className="reset-btn" onClick={resetAll}>🔄 Reset</button>
        </div>

        <h2 className="upload-title">🧾 Generate Secure File Link</h2>

        <div className="upload-fields">
          <label>Upload File</label>
          {!file ? (
            <label className="custom-file-upload">
              <input
                type="file"
                ref={fileInputRef}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <span>📂 Drag & Drop or</span>
              <span className="browse-text">Browse Files</span>
            </label>
          ) : (
            <div className="file-info">
              <span>{file.name}</span>
              <button
                className="remove-file-btn"
                onClick={() => {
                  setFile(null);
                  if (fileInputRef.current) fileInputRef.current.value = "";
                }}
              >
                ✖
              </button>
            </div>
          )}

          <label>Expiry Time</label>
          <button className="custom-set-btn" onClick={() => setShowDateModal(true)}>
            🕒 Set Date & Time
          </button>
          {expiry && <p className="expiry-display">⏰ {new Date(expiry).toLocaleString()}</p>}

          <label>Max Views</label>
          <select
            className="maxviews-dropdown"
            value={maxViews}
            onChange={(e) => setMaxViews(Number(e.target.value))}
          >
            <option value="">Select views</option>
            <option value="1">1 View</option>
            <option value="3">3 Views</option>
            <option value="5">5 Views</option>
            <option value="10">10 Views</option>
            <option value="9999">Unlimited</option>
          </select>

          <label>Password</label>
          <div className="password-container">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Set a password"
            />
            <span
              className="eye-icon"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <FaEyeSlash /> : <FaEye />}
            </span>
          </div>

          <label>Geo-fence Radius (km)</label>
          <div className="geo-container">
            <LeafletMapWithSearch radius={radius} setLat={setLat} setLon={setLon} lat={lat} lon={lon} />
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
            <button onClick={handleUpload} className="upload-btn" disabled={uploading}>
              {uploading ? "Uploading..." : "Generate Link"}
            </button>
          ) : (
            <button className="upload-btn" onClick={() => { copyToClipboard(); window.open(link, "_blank"); }}>
              Share It 🔗
            </button>
          )}

          <button className="secondary-btn" onClick={() => router.push("/dashboard")}>⬅ Back to Dashboard</button>
        </div>

        {message && <p className="message-popup">{message}</p>}

        {link && (
          <div className="link-section">
            <p>✅ Your Link:</p>
            <div className="link-box">
              <input type="text" value={link} readOnly className="generated-link-input" />
              <button className="copy-btn" onClick={copyToClipboard}>📋 Copy</button>
            </div>
          </div>
        )}
      </div>

      {/* ===== Date-Time Modal ===== */}
      {showDateModal && (
        <div className="modal-overlay">
          <div className="modal-card">
            <h3>🕒 Set Expiry Date & Time</h3>
            <input
              type="datetime-local"
              value={tempDate}
              onChange={(e) => setTempDate(e.target.value)}
            />
            <div className="modal-actions">
              <button onClick={() => setShowDateModal(false)} className="secondary-btn">Cancel</button>
              <button
                className="upload-btn"
                onClick={() => {
                  setExpiry(tempDate);
                  setShowDateModal(false);
                }}
              >
                Set Expiry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
