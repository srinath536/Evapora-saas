import { NextApiRequest, NextApiResponse } from "next";
import fs from "fs";
import path from "path";
import formidable from "formidable";
import { v4 as uuidv4 } from "uuid";
import { createGeoFence } from "../../lib/geoUtils";
import { db } from "../../lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

export const config = {
  api: { bodyParser: false },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  const form = formidable({ multiples: false });

  form.parse(req, async (err, fields, files) => {
    if (err) return res.status(500).json({ error: "Upload error" });

    const uploaded = files.file;
    if (!uploaded) return res.status(400).json({ error: "No file uploaded" });

    const file = Array.isArray(uploaded) ? uploaded[0] : uploaded;

    const fileID = `${Date.now()}_${file.originalFilename}`;
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

    const newFilePath = path.join(uploadDir, `${fileID}`);
    fs.copyFileSync(file.filepath, newFilePath);

    // Extract metadata
    const expiryTime = fields.expiry?.[0] || null;
    const maxViews = Number(fields.maxViews?.[0]) || null;
    const password = fields.password?.[0] || null;
    const lat = fields.lat?.[0];
    const lon = fields.lon?.[0];
    const radius = Number(fields.radius?.[0]) || null;

    // Optional geofence
    const geoFencePolygon =
      lat && lon && radius
        ? createGeoFence(parseFloat(lat), parseFloat(lon), radius)
        : null;

    const metadata = {
      fileID,
      fileName: file.originalFilename,
      filePath: `/uploads/${fileID}`,
      expiryTime,
      maxViews,
      password,
      geoFencePolygon,
      status: "active",
      createdAt: serverTimestamp(),
    };

    // ✅ Save to Firestore with same ID
    await setDoc(doc(db, "files", fileID), metadata);

    res.status(200).json({ link: `/file/${fileID}` });
  });
}
