import { Router, type IRouter } from "express";
import { GetSiteResponse } from "@workspace/api-zod";
import { loadSite } from "../lib/content";

const router: IRouter = Router();
router.get("/site", async (_req, res): Promise<void> => {
  res.setHeader("Cache-Control", "no-store");
  res.json(GetSiteResponse.parse(await loadSite()));
});
export default router;
