import "server-only"

import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

/**
 * Cloudflare R2 storage backend (S3-compatible).
 *
 * Set these env vars to enable R2 for digital file storage:
 *   R2_ACCOUNT_ID          - your Cloudflare account id
 *   R2_ACCESS_KEY_ID       - R2 API token access key
 *   R2_SECRET_ACCESS_KEY   - R2 API token secret
 *   R2_BUCKET              - the bucket name (e.g. "theplug-files")
 *
 * When any are missing, isR2Configured() returns false and the app falls
 * back to Supabase Storage automatically.
 */

const accountId = process.env.R2_ACCOUNT_ID
const accessKeyId = process.env.R2_ACCESS_KEY_ID
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
const bucket = process.env.R2_BUCKET

export function isR2Configured(): boolean {
  return Boolean(accountId && accessKeyId && secretAccessKey && bucket)
}

export function r2Status() {
  return {
    configured: isR2Configured(),
    bucket: bucket ?? null,
    missing: [
      !accountId && "R2_ACCOUNT_ID",
      !accessKeyId && "R2_ACCESS_KEY_ID",
      !secretAccessKey && "R2_SECRET_ACCESS_KEY",
      !bucket && "R2_BUCKET",
    ].filter(Boolean) as string[],
  }
}

let client: S3Client | null = null
function getClient(): S3Client {
  if (!isR2Configured()) throw new Error("R2 is not configured.")
  if (!client) {
    client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: accessKeyId!, secretAccessKey: secretAccessKey! },
    })
  }
  return client
}

// Presign a PUT URL so the browser can stream a file straight to R2 with no
// server body-size cap (how the old site handled files up to 5 GB).
export async function r2SignedUploadUrl(
  key: string,
  contentType: string,
  expiresIn = 3600,
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: bucket!,
    Key: key,
    ContentType: contentType || "application/octet-stream",
  })
  return getSignedUrl(getClient(), command, { expiresIn })
}

// Upload a file (from a web File/Blob) to R2. Returns the object key.
export async function r2Upload(key: string, file: File): Promise<string> {
  const bytes = Buffer.from(await file.arrayBuffer())
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket!,
      Key: key,
      Body: bytes,
      ContentType: file.type || "application/octet-stream",
    }),
  )
  return key
}

// Time-limited download link (default 5 minutes), with a nice filename.
export async function r2SignedDownloadUrl(
  key: string,
  opts?: { expiresIn?: number; downloadName?: string },
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucket!,
    Key: key,
    ...(opts?.downloadName
      ? { ResponseContentDisposition: `attachment; filename="${opts.downloadName.replace(/"/g, "")}"` }
      : {}),
  })
  return getSignedUrl(getClient(), command, { expiresIn: opts?.expiresIn ?? 300 })
}

export async function r2Delete(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: bucket!, Key: key }))
}
