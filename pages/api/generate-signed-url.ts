import { NextApiRequest, NextApiResponse } from "next";
import { authorizeB2, getSignedUrl } from "../../lib/b2Utils";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).end();

  const { fileID } = req.body;
  if (!fileID) return res.status(400).json({ error: "Missing fileID" });

  try {
    const { downloadUrl } = await authorizeB2();
    const authToken = await getSignedUrl(fileID);
    const signedUrl = `${downloadUrl}/file/${process.env.B2_BUCKET_NAME}/${encodeURIComponent(
      fileID
    )}?Authorization=${authToken}`;
    res.status(200).json({ signedUrl });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: "Failed to generate signed URL" });
  }
}
