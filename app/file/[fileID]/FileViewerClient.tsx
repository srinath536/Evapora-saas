"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebaseClient";
import { doc, getDoc, updateDoc } from "firebase/firestore";

interface FileData {
  fileID: string;
  fileName: string;
  fileUrl: string;
  expiryTime?: string | null;
  maxViews?: number | null;
  viewCount?: number;
  password?: string | null;
  status?: string;
  geoFencePolygon?: {
    points: { lat: number; lng: number }[];
  } | null;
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

  // 🔹 Fetch metadata from Firestore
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

  // 🔹 Point-in-polygon check for geo-fence
  const isPointInPolygon = (lat: number, lon: number, polygon: { lat: number; lng: number }[]) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].lat, yi = polygon[i].lng;
      const xj = polygon[j].lat, yj = polygon[j].lng;

      const intersect =
        (yi > lon) !== (yj > lon) &&
        lat < ((xj - xi) * (lon - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  };

  // 🔐 Handle password + access + geo-fence
  const handleAccess = async () => {
    if (!meta) return;

    // Password check (plain text)
    if (meta.password && enteredPassword !== meta.password) {
      alert("❌ Incorrect password");
      return;
    }

    // Geo-fence check
    if (meta.geoFencePolygon?.points) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude, longitude } = pos.coords;
            const inside = isPointInPolygon(latitude, longitude, meta.geoFencePolygon!.points);
            if (!inside) {
              alert("❌ You are outside the allowed location");
              return;
            } else {
              proceedDownload();
            }
          },
          () => {
            alert("❌ Unable to access your location");
          }
        );
        return; // wait for async geolocation
      } else {
        alert("❌ Geolocation not supported in your browser");
        return;
      }
    }

    proceedDownload(); // if no geo-fence
  };

  const proceedDownload = async () => {
    if (!meta) return;

    // Increment view count
    const newViews = (meta.viewCount ?? 0) + 1;
    await updateDoc(doc(db, "files", fileID), { viewCount: newViews });
    setMeta({ ...meta, viewCount: newViews });
    setAuthorized(true);

    // Fetch signed URL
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

  // Auto-download if password passed
  useEffect(() => {
    if (meta && pass && !authorized) {
      handleAccess();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, pass]);

  if (loading)
    return <p style={{ color: "white", textAlign: "center" }}>Loading file data...</p>;
  if (!meta) return <p style={{ color: "red", textAlign: "center" }}>❌ File not found.</p>;
  if (meta.status === "expired") return <p style={{ color: "red", textAlign: "center" }}>❌ File has expired.</p>;
  if (meta.maxViews && (meta.viewCount ?? 0) >= meta.maxViews)
    return <p style={{ color: "red", textAlign: "center" }}>⚠️ Maximum view limit reached.</p>;

  return (
    <div style={{ color: "white", backgroundColor: "black", minHeight: "100vh", padding: "2rem" }}>
      <h2>📄 {meta.fileName}</h2>
      <p>Status: {meta.status}</p>
      <p>Views: {meta.viewCount ?? 0}</p>
      {meta.expiryTime && <p>Expires: {new Date(meta.expiryTime).toLocaleString()}</p>}

      {!authorized && (
        <div>
          {meta.password && !pass && (
            <input
              type="password"
              placeholder="Enter password"
              value={enteredPassword}
              onChange={(e) => setEnteredPassword(e.target.value)}
              style={{
                padding: "8px",
                borderRadius: "5px",
                border: "1px solid white",
                background: "black",
                color: "white",
                marginRight: "10px",
              }}
            />
          )}
          {!pass && (
            <button
              onClick={handleAccess}
              style={{
                padding: "10px 20px",
                border: "1px solid white",
                borderRadius: "8px",
                background: "transparent",
                color: "white",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              Unlock & Download 🔓
            </button>
          )}
        </div>
      )}
    </div>
  );
}
