import asyncHandler from "./asyncHandler.js";
import { httpError } from "./httpError.js";

// Generic admin CRUD handlers for simple collections (plans, coupons).
export default (Model, sort = { createdAt: -1 }) => ({
  list: asyncHandler(async (req, res) => res.json(await Model.find().sort(sort))),
  create: asyncHandler(async (req, res) => res.status(201).json(await Model.create(req.body))),
  update: asyncHandler(async (req, res) => {
    const doc = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!doc) throw httpError(404, "Not found");
    res.json(doc);
  }),
  remove: asyncHandler(async (req, res) => {
    if (!(await Model.findByIdAndDelete(req.params.id))) throw httpError(404, "Not found");
    res.json({ ok: true });
  }),
});
