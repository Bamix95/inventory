import { createHash } from "node:crypto";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { pool } from "../db/db.js";

const FOLDER = "inventory/products";
const baseUrl = `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image`;

const now = () => Math.floor(Date.now() / 1000);

// Parameters must be in alphabetical order before signing
const sign = (params: Record<string, string | number>) => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return createHash("sha1").update(toSign + env.cloudinaryApiSecret).digest("hex");
};

// Lets the browser upload straight to Cloudinary without seeing the API secret
export const createUploadSignature = () => {
  const params = { allowed_formats: "jpg,png,webp", folder: FOLDER, timestamp: now() };

  return {
    ...params,
    signature: sign(params),
    apiKey: env.cloudinaryApiKey,
    uploadUrl: `${baseUrl}/upload`,
  };
};

// Only matches files inside our own folder
const getPublicId = (url: string) =>
  new URL(url).pathname.match(/\/upload\/(?:v\d+\/)?(inventory\/products\/[^.]+)\.\w+$/)?.[1];

export const deleteImageIfUnused = async (url: string) => {
  try {
    const publicId = getPublicId(url);
    if (!publicId) return;

    const inUse = await pool.query(
      "SELECT 1 FROM products WHERE image_url = $1 AND deleted_at IS NULL",
      [url]
    );
    if (inUse.rowCount) return;

    const params = { public_id: publicId, timestamp: now() };
    const response = await fetch(`${baseUrl}/destroy`, {
      method: "POST",
      body: new URLSearchParams({
        public_id: publicId,
        timestamp: String(params.timestamp),
        api_key: env.cloudinaryApiKey,
        signature: sign(params),
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) throw new Error(`Cloudinary error ${response.status}`);
  } catch (error) {

    logger.error(error, "Image cleanup failed");
  }
};