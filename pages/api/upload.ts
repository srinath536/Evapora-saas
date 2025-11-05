import { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import fs from "fs";
import bcrypt from "bcryptjs";
import { db } from "@/lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore"; // ✅ use setDoc
import { authorizeB2, getUploadUrl, uploadToB2 } from "@/lib/b2Utils";

export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const form = formidable({ multiples: false });

  form.parse(req, async (err, fields, files) => {
    if (err) return res.status(500).json({ error: "File parsing failed" });

    const uploaded = files.file;
    if (!uploaded) return res.status(400).json({ error: "No file uploaded" });

    const file = Array.isArray(uploaded) ? uploaded[0] : uploaded;
    const buffer = fs.readFileSync(file.filepath);

    // ✅ Generate unique fileID
    const fileID = `${Date.now()}_${file.originalFilename}`;

    try {
      // 🔹 Authorize B2 and get upload URL
      const { apiUrl, authToken, downloadUrl } = await authorizeB2();
      const uploadData = await getUploadUrl(apiUrl, authToken);

      // 🔹 Upload file to B2
      await uploadToB2(uploadData.uploadUrl, uploadData.authorizationToken, fileID, buffer);

      // 🔹 Hash password if provided
      const password = fields.password?.[0] || null;
      const hashedPassword = password ? await bcrypt.hash(password, 10) : null;

      // 🔹 Expiry and max views
      const expiryTime = fields.expiry?.[0] || null;
      const maxViews = fields.maxViews ? Number(fields.maxViews[0]) : null;

      // 🔹 Geo-fence (optional)
      const lat = fields.lat ? Number(fields.lat[0]) : null;
      const lon = fields.lon ? Number(fields.lon[0]) : null;
      const radius = fields.radius ? Number(fields.radius[0]) : null;
      const geoFencePolygon = lat && lon && radius ? { lat, lon, radius } : null;

      // 🔹 Save metadata in Firestore using setDoc
      await setDoc(doc(db, "files", fileID), {
        fileID,
        fileName: file.originalFilename,
        fileUrl: `${downloadUrl}/file/${process.env.B2_BUCKET_NAME}/${encodeURIComponent(fileID)}`,
        expiryTime,
        maxViews,
        password: hashedPassword,
        geoFencePolygon,
        status: "active",
        viewCount: 0,
        createdAt: serverTimestamp(),
      });

      return res.status(200).json({
        fileID,
        fileName: file.originalFilename,
        link: `/file/${fileID}`,
        message: "✅ File uploaded successfully",
      });
    } catch (e: any) {
      console.error("UPLOAD ERROR:", e);
      return res.status(500).json({ error: "Upload failed", details: e.message });
    }
  });
}
