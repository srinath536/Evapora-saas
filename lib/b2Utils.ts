import axios from "axios";

/**
 * Authorize with B2 and get API URLs
 */
export async function authorizeB2() {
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

/**
 * Get B2 upload URL for a bucket
 */
export async function getUploadUrl(apiUrl: string, authToken: string) {
  const res = await axios.post(
    `${apiUrl}/b2api/v2/b2_get_upload_url`,
    { bucketId: process.env.B2_BUCKET_ID },
    { headers: { Authorization: authToken } }
  );
  return res.data;
}

/**
 * Upload file to B2 bucket
 */
export async function uploadToB2(uploadUrl: string, uploadAuth: string, fileName: string, buffer: Buffer) {
  await axios.post(uploadUrl, buffer, {
    headers: {
      Authorization: uploadAuth,
      "X-Bz-File-Name": encodeURIComponent(fileName),
      "Content-Type": "b2/x-auto",
      "X-Bz-Content-Sha1": "do_not_verify",
    },
  });
}
