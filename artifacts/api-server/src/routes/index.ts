import { Router, type IRouter } from "express";
import healthRouter from "./health";
import siteRouter from "./site";
import submissionsRouter from "./submissions";
import adminRouter from "./admin";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(siteRouter);
router.use(submissionsRouter);
router.use(adminRouter);
router.use(storageRouter);

export default router;
