import { createUploadSignature } from "../services/upload.service.js";
import { catchAsync } from "../utils/catchAsync.js";

export const getUploadSignature = catchAsync(async (_req, res) => {
  res.json(createUploadSignature());
});