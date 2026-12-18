import { validationResult } from "express-validator";
import { httpError } from "../utils/httpError.js";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  next(errors.isEmpty() ? undefined : httpError(400, errors.array()[0].msg));
};

export const notFound = (req, res) => res.status(404).json({ message: "Route not found" });

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || "Server error";
  if (err.name === "ValidationError") status = 400;
  else if (err.name === "CastError") (status = 400), (message = "Invalid value");
  else if (err.code === 11000) (status = 409), (message = "Already exists");
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 && process.env.NODE_ENV === "production" ? "Server error" : message });
};
