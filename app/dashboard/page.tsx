"use client";
import React, { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebaseClient";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useRouter } from "next/navigation";
import "@/styles/dashboard.css";

export default function DashboardPage() {
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchFiles = async () => {
      const user = auth.currentUser;
      if (!user) return;

      const q = query(collection(db, "files"), where("creatorUID", "==", user.uid));
      const snapshot = await getDocs(q);
      const userFiles = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));

      setFiles(userFiles);
      setLoading(false);
    };

    const unsubscribe = auth.onAuthStateChanged((user) => {
      if (user) fetchFiles();
      else router.push("/login");
    });

    return () => unsubscribe();
  }, [router]);

  if (loading)
    return (
      <div className="dashboard-container">
        <p>Loading dashboard...</p>
      </div>
    );

  return (
    <div className="dashboard-container">
      <h2>📂 Your File Dashboard</h2>

      <button
        className="generate-btn"
        onClick={() => router.push("/upload")}
      >
        ➕ Generate New Link
      </button>

      {files.length === 0 ? (
        <p>No files uploaded yet.</p>
      ) : (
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
            {files.map((file) => {
              const expired =
                new Date(file.expiryTime).getTime() < Date.now() ||
                file.status === "expired";
              return (
                <tr key={file.id}>
                  <td>{file.fileName || "Unnamed File"}</td>
                  <td>{new Date(file.createdAt?.seconds * 1000).toLocaleString()}</td>
                  <td>
                    {file.viewCount}/{file.maxViews || "∞"}
                  </td>
                  <td className={expired ? "expired" : "active"}>
                    {expired ? "Expired" : "Active"}
                  </td>
                  <td>{file.expiryTime ? new Date(file.expiryTime).toLocaleString() : "—"}</td>
                  <td>
                    {expired ? (
                      "—"
                    ) : (
                      <a href={`/file/${file.fileID}`} target="_blank">
                        View
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
