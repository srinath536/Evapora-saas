"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebaseClient";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import "../../../styles/viewer.css"

interface FileData {
  fileID: string;
  fileName: string;
  fileUrl: string;
  expiryTime?: string | null;
  maxViews?: number | null;
  viewCount?: number;
  password?: string | null;
  status?: string;
  geoFencePolygon?: { points: { lat: number; lng: number }[] } | null;
}

export default function FileViewerClient({
  fileID,
  pass,
}: {
  fileID: string;
  pass?: string;
}) {
  const [meta, setMeta] = useState<FileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [enteredPassword, setEnteredPassword] = useState(pass || "");
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const decodedID = decodeURIComponent(fileID);
        const snap = await getDoc(doc(db, "files", decodedID));
        if (!snap.exists()) throw new Error("File not found");

        const data = snap.data() as FileData;

        let status = "active";
        if (data.expiryTime && new Date(data.expiryTime) < new Date()) {
          status = "expired";
        }
        if (status !== data.status) {
          await updateDoc(doc(db, "files", decodedID), { status });
        }

        setMeta({ ...data, status });
      } catch (e) {
        console.error("Error fetching metadata:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchMeta();
  }, [fileID]);

  const isPointInPolygon = (
    lat: number,
    lon: number,
    polygon: { lat: number; lng: number }[]
  ) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].lat,
        yi = polygon[i].lng;
      const xj = polygon[j].lat,
        yj = polygon[j].lng;
      const intersect =
        (yi > lon) !== (yj > lon) &&
        lat < ((xj - xi) * (lon - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  const handleAccess = async () => {
    if (!meta) return;

    if (meta.password && enteredPassword !== meta.password) {
      alert("❌ Incorrect password");
      return;
    }

    if (meta.geoFencePolygon?.points) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const inside = isPointInPolygon(
              latitude,
              longitude,
              meta.geoFencePolygon!.points
            );
            if (!inside) {
              alert("❌ You are outside the allowed location");
              return;
            } else {
              proceedDownload();
            }
          },
          () => alert("❌ Unable to access your location")
        );
        return;
      } else {
        alert("❌ Geolocation not supported in your browser");
        return;
      }
    }

    proceedDownload();
  };

  const proceedDownload = async () => {
    if (!meta) return;
    const newViews = (meta.viewCount ?? 0) + 1;
    await updateDoc(doc(db, "files", fileID), { viewCount: newViews });
    setMeta({ ...meta, viewCount: newViews });
    setAuthorized(true);

    const res = await fetch("/api/getSignedUrl", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileID }),
    });

    const data = await res.json();
    if (res.ok && data.signedUrl) {
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = meta.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      alert("❌ Failed to get download link");
    }
  };

  useEffect(() => {
    if (meta && pass && !authorized) handleAccess();
  }, [meta, pass]);

  if (loading)
    return <p className="viewer-wrapper">Loading file data...</p>;
  if (!meta)
    return <p className="viewer-wrapper alert">❌ File not found.</p>;
  if (meta.status === "expired")
    return <p className="viewer-wrapper alert">❌ File has expired.</p>;
  if (meta.maxViews && (meta.viewCount ?? 0) >= meta.maxViews)
    return (
      <p className="viewer-wrapper alert">
        ⚠️ Maximum view limit reached.
      </p>
    );

  return (
    <div className="viewer-wrapper">
      <h2>📄 {meta.fileName}</h2>
      <p>Status: {meta.status}</p>
      <p>Views: {meta.viewCount ?? 0}</p>
      {meta.expiryTime && (
        <p>Expires: {new Date(meta.expiryTime).toLocaleString()}</p>
      )}

      {!authorized && (
        <div>
          {meta.password && !pass && (
            <input
              type="password"
              placeholder="Enter password"
              value={enteredPassword}
              onChange={(e) => setEnteredPassword(e.target.value)}
              className="input-password"
            />
          )}
          {!pass && (
            <button onClick={handleAccess} className="download-btn">
              Unlock & Download 🔓
            </button>
          )}
        </div>
      )}
    </div>
  );
}
