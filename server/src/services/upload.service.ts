import { createHash } from "node:crypto";
import { env } from "../config/env.js";

// Lets the browser upload straight to Cloudinary without seeing the API secret
export const createUploadSignature = () => {
  const params = {
    allowed_formats: "jpg,png,webp",
    folder: "inventory/products",
    timestamp: Math.floor(Date.now() / 1000),
  };

  const toSign = Object.entries(params)
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  return {
    ...params,
    signature: createHash("sha1").update(toSign + env.cloudinaryApiSecret).digest("hex"),
    apiKey: env.cloudinaryApiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/image/upload`,
  };
};