import axios from "axios";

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

export async function getUploadUrl(apiUrl: string, authToken: string) {
  const res = await axios.post(
    `${apiUrl}/b2api/v2/b2_get_upload_url`,
    { bucketId: process.env.B2_BUCKET_ID },
    { headers: { Authorization: authToken } }
  );
  return res.data;
}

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

export async function getSignedUrl(fileName: string) {
  // Create a short-lived download authorization (valid 2 minutes)
  const { apiUrl, authToken } = await authorizeB2();
  const res = await axios.post(
    `${apiUrl}/b2api/v2/b2_get_download_authorization`,
    {
      bucketId: process.env.B2_BUCKET_ID,
      fileNamePrefix: fileName,
      validDurationInSeconds: 120,
    },
    { headers: { Authorization: authToken } }
  );
  return res.data.authorizationToken;
}
