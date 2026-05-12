import { healthCheck } from "../controllers/heathcheck.controllers.js";
import { Router } from "express";

const router = Router();

router.route("/").get(healthCheck);

export default router;