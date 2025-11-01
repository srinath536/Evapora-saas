"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebaseClient";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { isViewerInside, convertFirestoreToPolygon } from "@/lib/geoUtils";

interface FileData {
  fileID: string;
  fileName: string;
  expiryTime?: string | null;
  maxViews?: number | null;
  viewCount?: number;
  password?: string | null;
  geoFencePolygon?: any;
  status?: string;
}

export default function FileViewerClient({ fileID }: { fileID: string }) {
  const [meta, setMeta] = useState<FileData | null>(null);
  const [fileData, setFileData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [enteredPassword, setEnteredPassword] = useState("");

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const decodedID = decodeURIComponent(fileID);
        const docRef = doc(db, "files", decodedID);
        const snap = await getDoc(docRef);

        if (snap.exists()) {
          const data = snap.data() as FileData;
          let status = "active";

          // ✅ Expiry check
          if (data.expiryTime && new Date(data.expiryTime) < new Date()) {
            status = "expired";
            await updateDoc(docRef, { status });
          }

          // ✅ Max views check
          if (data.maxViews && data.viewCount && data.viewCount >= data.maxViews) {
            status = "expired";
            await updateDoc(docRef, { status });
          }

          setMeta({ ...data, status });

          // ✅ Load file data from localStorage
          const stored = localStorage.getItem(decodedID);
          if (stored) setFileData(stored);
          else console.warn("⚠ No file data found in localStorage.");
        } else {
          console.error("❌ No file found with this ID:", decodedID);
        }
      } catch (err) {
        console.error("Error fetching file metadata:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchMeta();
  }, [fileID]);

  // ✅ Geofence verification with proper polygon conversion
  const verifyGeoFence = (geoFencePolygon: any) => {
    if (!geoFencePolygon) return true; // No restriction → allow access

    return new Promise<boolean>((resolve) => {
      if (typeof window === "undefined" || !navigator.geolocation) {
        console.warn("⚠ Geolocation not supported.");
        alert("Your browser doesn't support location access.");
        return resolve(false);
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          console.log("✅ Viewer location fetched:", pos.coords);

          // Convert Firestore-safe polygon back into GeoJSON
          const polygon = convertFirestoreToPolygon(geoFencePolygon);

          if (!polygon) {
            console.warn("⚠ Invalid polygon format.");
            return resolve(true);
          }

          const inside = isViewerInside(
            pos.coords.latitude,
            pos.coords.longitude,
            polygon
          );

          console.log("Inside polygon?", inside);
          resolve(inside);
        },
        (err) => {
          console.error("❌ Failed to get viewer location:", err);
          alert("Could not fetch your location. Please enable location access and refresh the page.");
          resolve(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });
  };

  // ✅ Validate password, geofence, and increment view
  const handleAccess = async () => {
    if (!meta) return;

    if (meta.password && meta.password !== enteredPassword) {
      alert("Incorrect password ❌");
      return;
    }

    const inside = await verifyGeoFence(meta.geoFencePolygon);
    if (!inside) {
      alert("🚫 You are outside the allowed viewing region.");
      return;
    }

    // ✅ Increment view count
    const decodedID = decodeURIComponent(fileID);
    const docRef = doc(db, "files", decodedID);
    const newViews = (meta.viewCount ?? 0) + 1;
    await updateDoc(docRef, { viewCount: newViews });

    setMeta({ ...meta, viewCount: newViews });
    setAuthorized(true);
  };

  if (loading)
    return <p style={{ color: "white", textAlign: "center" }}>Loading file data...</p>;
  if (!meta)
    return <p style={{ color: "red", textAlign: "center" }}>❌ File not found or expired.</p>;
  if (meta.status === "expired")
    return <p style={{ color: "red", textAlign: "center" }}>❌ This file has expired.</p>;

  return (
    <div
      style={{
        color: "white",
        backgroundColor: "black",
        minHeight: "100vh",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <h2>📄 {meta.fileName}</h2>
      <p>
        Status:{" "}
        {meta.status === "expired" ? (
          <span style={{ color: "red" }}>Expired</span>
        ) : (
          "Active"
        )}
      </p>
      <p>Views: {meta.viewCount ?? 0}</p>
      <p>Max Views: {meta.maxViews ?? "Unlimited"}</p>
      {meta.expiryTime && (
        <p>Expires: {new Date(meta.expiryTime).toLocaleString()}</p>
      )}

      {!authorized ? (
        <div style={{ marginTop: "2rem" }}>
          {meta.password && (
            <>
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
            </>
          )}
          <button
            onClick={handleAccess}
            style={{
              padding: "10px 20px",
              border: "1px solid white",
              borderRadius: "8px",
              background: "transparent",
              color: "white",
              cursor: "pointer",
            }}
          >
            Unlock File 🔓
          </button>
        </div>
      ) : fileData ? (
        <iframe
          src={fileData}
          style={{
            width: "100%",
            height: "80vh",
            border: "1px solid white",
            marginTop: "20px",
          }}
          title="File Viewer"
        ></iframe>
      ) : (
        <p style={{ color: "gray" }}>⚠ File data not available.</p>
      )}
    </div>
  );
}
