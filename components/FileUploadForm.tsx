"use client";

import { useState } from "react";
import "../styles/upload.css";
import { createGeoFence } from "../lib/geoUtils"

export default function FileUploadForm() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [expiry, setExpiry] = useState("");
  const [maxViews, setMaxViews] = useState(1);
  const [radius, setRadius] = useState(1);
  const [link, setLink] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert("Please select a file");

    setUploading(true);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("password", password);
    formData.append("expiry", expiry);
    formData.append("maxViews", maxViews.toString());
    formData.append("radius", radius.toString());

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();
    setLink(data.link);
    setUploading(false);
  };

  return (
    <div className="upload-form-container">
      <form className="upload-form" onSubmit={handleUpload}>
        <h3>Generate Expiring Link</h3>

        <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <input
          type="password"
          placeholder="Set a password (optional)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <input
          type="datetime-local"
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
        <input
          type="number"
          placeholder="Max views"
          value={maxViews}
          onChange={(e) => setMaxViews(Number(e.target.value))}
        />
        <input
          type="number"
          placeholder="Geo-fence radius (km)"
          value={radius}
          onChange={(e) => setRadius(Number(e.target.value))}
        />

        <button type="submit" disabled={uploading}>
          {uploading ? "Uploading..." : "Generate Link"}
        </button>
      </form>

      {link && (
        <div className="link-box">
          <p>Your link:</p>
          <a href={link} target="_blank" rel="noopener noreferrer">{link}</a>
        </div>
      )}
    </div>
  );
}
