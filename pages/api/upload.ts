import { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable";
import fs from "fs";
import { db } from "../../lib/firebaseClient";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { authorizeB2, getUploadUrl, uploadToB2 } from "../../lib/b2Utils";

export const config = { api: { bodyParser: false } };

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  const form = formidable({ multiples: false });

  form.parse(req, async (err, fields, files) => {
    if (err) {
      console.error("❌ Form parsing failed:", err);
      return res.status(500).json({ error: "File parsing failed" });
    }

    const file = Array.isArray(files.file) ? files.file[0] : files.file;
    if (!file) return res.status(400).json({ error: "No file uploaded" });

    // Generate unique file ID and read buffer (base64 text blob)
    const fileID = `${Date.now()}_${file.originalFilename}`;
    const buffer = fs.readFileSync(file.filepath);

    try {
      // Step 1: Authorize & get upload URL
      const { apiUrl, authToken, downloadUrl } = await authorizeB2();
      const { uploadUrl, authorizationToken } = await getUploadUrl(apiUrl, authToken);

      // Step 2: Upload the file (now base64-encoded text, safe for transport)
      await uploadToB2(uploadUrl, authorizationToken, fileID, buffer);

      // Step 3: Store metadata in Firestore
      const expiryTime = fields.expiry?.[0] || null;
      const maxViews = Number(fields.maxViews?.[0]) || null;
      const password = fields.password?.[0] || null;

      const metadata = {
        fileID,
        fileName: file.originalFilename,
        fileUrl: `${downloadUrl}/file/${process.env.B2_BUCKET_NAME}/${encodeURIComponent(fileID)}`,
        expiryTime: expiryTime || null,
        maxViews: maxViews || null,
        password: password ? true : false, // Don't store actual password, just flag
        status: "active",
        storage: "Backblaze B2",
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, "files", fileID), metadata);

      console.log("✅ File uploaded successfully:", fileID);
      res.status(200).json({ success: true, fileID });
    } catch (e: any) {
      console.error("❌ Upload error:", e);
      res.status(500).json({ error: e.message || "Upload failed" });
    } finally {
      // Optional: cleanup temporary file
      try {
        fs.unlinkSync(file.filepath);
      } catch (cleanupErr) {
        console.warn("⚠️ Temp file cleanup failed:", cleanupErr);
      }
    }
  });
}
