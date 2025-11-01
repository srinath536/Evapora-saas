"use client";
import React, { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { useRouter } from "next/navigation";
import "@/styles/dashboard.css";

export default function DashboardPage() {
  const [files, setFiles] = useState<any[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("30days");
  const [sortBy, setSortBy] = useState("recent");
  const router = useRouter();

  useEffect(() => {
    const fetchFiles = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(collection(db, "files"), where("creatorUID", "==", user.uid));
      const snapshot = await getDocs(q);
      const userFiles = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setFiles(userFiles);
      setLoading(false);
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) fetchFiles();
      else router.push("/login");
    });

    return () => unsubscribe();
  }, [router]);

  // 🔹 Filter and sort logic
  useEffect(() => {
    let filtered = [...files];
    if (filter !== "all") {
      const now = Date.now();
      const days = filter === "7days" ? 7 : 30;
      filtered = filtered.filter((file) => {
        const createdAt = file.createdAt?.seconds * 1000;
        return now - createdAt <= days * 24 * 60 * 60 * 1000;
      });
    }

    if (sortBy === "recent") {
      filtered.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
    } else if (sortBy === "views") {
      filtered.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
    } else if (sortBy === "expiry") {
      filtered.sort(
        (a, b) => new Date(a.expiryTime).getTime() - new Date(b.expiryTime).getTime()
      );
    }

    setFilteredFiles(filtered);
  }, [filter, sortBy, files]);

  const clearHistory = async () => {
    if (!confirm("Are you sure you want to clear all files from your history?")) return;

    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, "files"), where("creatorUID", "==", user.uid));
    const snapshot = await getDocs(q);

    const deletions = snapshot.docs.map((docSnap) => deleteDoc(doc(db, "files", docSnap.id)));
    await Promise.all(deletions);

    setFiles([]);
    alert("History cleared successfully ✅");
  };

  if (loading)
    return (
      <div className="dashboard-container">
        <p className="loading-text">Loading dashboard...</p>
      </div>
    );

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h2>📂 Your File Dashboard</h2>

        <div className="dashboard-actions">
          <button className="generate-btn" onClick={() => router.push("/upload")}>
            ➕ Generate New Link
          </button>
          <button className="clear-btn" onClick={clearHistory}>
            🗑️ Clear History
          </button>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-group">
          <label>Filter:</label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="7days">Last 7 Days</option>
            <option value="30days">Last 30 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Sort By:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="recent">Recently Uploaded</option>
            <option value="views">Most Viewed</option>
            <option value="expiry">Expiry Date</option>
          </select>
        </div>
      </div>

      {filteredFiles.length === 0 ? (
        <p className="empty-text">No files found for this filter.</p>
      ) : (
        <div className="table-container">
          <table className="file-table">
            <thead>
              <tr>
                <th>File Name</th>
                <th>Uploaded At</th>
                <th>Views</th>
                <th>Status</th>
                <th>Expiry</th>
                <th>Link</th>
              </tr>
            </thead>
            <tbody>
              {filteredFiles.map((file) => {
                const expired =
                  new Date(file.expiryTime).getTime() < Date.now() ||
                  file.status === "expired";
                return (
                  <tr key={file.id}>
                    <td>{file.fileName || "Unnamed File"}</td>
                    <td>
                      {file.createdAt
                        ? new Date(file.createdAt.seconds * 1000).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      {file.viewCount}/{file.maxViews || "∞"}
                    </td>
                    <td className={expired ? "expired" : "active"}>
                      {expired ? "Expired" : "Active"}
                    </td>
                    <td>
                      {file.expiryTime
                        ? new Date(file.expiryTime).toLocaleString()
                        : "—"}
                    </td>
                    <td>
                      {expired ? (
                        <span className="link-disabled">—</span>
                      ) : (
                        <a href={`/file/${file.fileID}`} target="_blank" className="view-link">
                          View
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
