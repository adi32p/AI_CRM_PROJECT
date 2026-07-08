import { Router } from "express";
import { csvUpload } from "../middlewares/upload.middleware";
import { uploadRateLimiter } from "../middlewares/rateLimiter.middleware";
import { getResult, getStatus, uploadCsv } from "../controllers/upload.controller";

const router = Router();

router.post("/", uploadRateLimiter, csvUpload.single("file"), uploadCsv);
router.get("/:jobId/status", getStatus);
router.get("/:jobId/result", getResult);

export default router;
