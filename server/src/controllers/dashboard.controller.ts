import { getAnalytics, getOverview } from "../services/dashboard.service.js";
import { catchAsync } from "../utils/catchAsync.js";
import { analyticsSchema } from "../validators/dashboard.schema.js";

export const overview = catchAsync(async (req, res) => {
  const viewerId = req.user!.role === "admin" ? null : req.user!.id;
  res.json(await getOverview(viewerId));
});

export const analytics = catchAsync(async (req, res) => {
  const { days } = analyticsSchema.parse(req.query);
  res.json(await getAnalytics(days));
});