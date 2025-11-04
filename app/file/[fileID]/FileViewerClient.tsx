"use client";

import React, { useEffect, useState } from "react";
import { db } from "@/lib/firebaseClient";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { isViewerInside, convertFirestoreToPolygon } from "@/lib/geoUtils";

interface FileData {
  fileID: string;
  fileName: string;
  fileUrl: string;
  expiryTime?: string | null;
  maxViews?: number | null;
  viewCount?: number;
  password?: string | null;
  geoFencePolygon?: any;
  status?: string;
}

// --- AES-256 decryption helper ---
// --- AES-256 decryption helper ---
async function decryptFile(blob: Blob, password: string) {
  const combined = new Uint8Array(await blob.arrayBuffer());
  const iv = combined.slice(0, 12);
  const encrypted = combined.slice(12);

  // Derive same 256-bit key as encryption
  const pwUtf8 = new TextEncoder().encode(password);
  const pwHash = await crypto.subtle.digest("SHA-256", pwUtf8);

  const key = await crypto.subtle.importKey("raw", pwHash, { name: "AES-GCM" }, false, ["decrypt"]);

  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    encrypted
  );

  return new Blob([decrypted]);
}


  

export default function FileViewerClient({ fileID }: { fileID: string }) {
  const [meta, setMeta] = useState<FileData | null>(null);
  const [fileData, setFileData] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [enteredPassword, setEnteredPassword] = useState("");
  const [geoError, setGeoError] = useState(false);

  // Fetch metadata
  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const decodedID = decodeURIComponent(fileID);
        const snap = await getDoc(doc(db, "files", decodedID));
        if (!snap.exists()) throw new Error("File not found");
        const data = snap.data() as FileData;

        // Expiry / view count check
        let status = "active";
        if (data.expiryTime && new Date(data.expiryTime) < new Date()) status = "expired";
        if (data.maxViews && data.viewCount && data.viewCount >= data.maxViews) status = "expired";

        if (status !== data.status)
          await updateDoc(doc(db, "files", decodedID), { status });

        setMeta({ ...data, status });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    fetchMeta();
  }, [fileID]);

  // GeoFence validation
  const verifyGeoFence = async (geoFencePolygon: any) => {
    if (!geoFencePolygon) return true;
    return new Promise<boolean>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const polygon = convertFirestoreToPolygon(geoFencePolygon);
          if (!polygon) return resolve(true);
          const inside = isViewerInside(pos.coords.latitude, pos.coords.longitude, polygon);
          resolve(inside);
        },
        () => resolve(false),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  const handleAccess = async () => {
    if (!meta) return;

    // Password check
    if (meta.password && meta.password !== enteredPassword) {
      alert("❌ Incorrect password");
      return;
    }

    const inside = await verifyGeoFence(meta.geoFencePolygon);
    if (!inside) {
      alert("🚫 You are outside the allowed region");
      return;
    }

    try {
      // Fetch from B2
      const response = await fetch(meta.fileUrl);
      const blob = await response.blob();

      // Decrypt if password used
      const finalBlob = meta.password
        ? await decryptFile(blob, enteredPassword)
        : blob;

      const fileUrl = URL.createObjectURL(finalBlob);
      setFileData(fileUrl);

      // Increment view count
      const decodedID = decodeURIComponent(fileID);
      const newViews = (meta.viewCount ?? 0) + 1;
      await updateDoc(doc(db, "files", decodedID), { viewCount: newViews });
      setMeta({ ...meta, viewCount: newViews });
      setAuthorized(true);
    } catch (e: any) {
      console.error(e);
      alert("Failed to load or decrypt file: " + e.message);
    }
  };

  if (loading)
    return <p style={{ color: "white", textAlign: "center" }}>Loading file data...</p>;

  if (!meta)
    return <p style={{ color: "red", textAlign: "center" }}>❌ File not found.</p>;

  if (meta.status === "expired")
    return <p style={{ color: "red", textAlign: "center" }}>❌ This file has expired.</p>;

  return (
    <div style={{ color: "white", backgroundColor: "black", minHeight: "100vh", padding: "2rem" }}>
      <h2>📄 {meta.fileName}</h2>
      <p>Status: {meta.status}</p>
      <p>Views: {meta.viewCount ?? 0}</p>
      {meta.expiryTime && <p>Expires: {new Date(meta.expiryTime).toLocaleString()}</p>}

      {!authorized ? (
        <div>
          {meta.password && (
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
          style={{ width: "100%", height: "80vh", border: "1px solid white", marginTop: "20px" }}
        ></iframe>
      ) : (
        <p style={{ color: "gray" }}>⚠ File not found.</p>
      )}
    </div>
  );
}
