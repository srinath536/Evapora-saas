import { NextApiRequest, NextApiResponse } from "next";
import axios from "axios";

async function authorizeB2() {
  const auth = Buffer.from(`${process.env.B2_KEY_ID}:${process.env.B2_APP_KEY}`).toString("base64");
  const res = await axios.get(`${process.env.B2_API_URL}/b2api/v2/b2_authorize_account`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  return {
    apiUrl: res.data.apiUrl,
    downloadUrl: res.data.downloadUrl,
    authToken: res.data.authorizationToken,
  };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { fileID } = req.body;
  if (!fileID) return res.status(400).json({ error: "Missing fileID" });

  try {
    const { apiUrl, authToken } = await authorizeB2();

    // 🔹 Generate short-lived download authorization (5 min)
    const response = await axios.post(
      `${apiUrl}/b2api/v2/b2_get_download_authorization`,
      {
        bucketId: process.env.B2_BUCKET_ID,
        fileNamePrefix: fileID,
        validDurationInSeconds: 60 * 5,
      },
      { headers: { Authorization: authToken } }
    );

    const token = response.data.authorizationToken;
    if (!token) throw new Error("Failed to get download authorization");

    const signedUrl = `https://f005.backblazeb2.com/file/${process.env.B2_BUCKET_NAME}/${encodeURIComponent(fileID)}?Authorization=${token}`;

    return res.status(200).json({ signedUrl });
  } catch (e: any) {
    console.error("GET SIGNED URL ERROR:", e);
    return res.status(500).json({ error: "Failed to generate signed URL", details: e.message });
  }
}
