import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import patientsRouter from "./patients";
import doctorsRouter from "./doctors";
import appointmentsRouter from "./appointments";
import prescriptionsRouter from "./prescriptions";
import medicalReportsRouter from "./medical-reports";
import billingRouter from "./billing";
import analyticsRouter from "./analytics";
import aiRouter from "./ai";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(patientsRouter);
router.use(doctorsRouter);
router.use(appointmentsRouter);
router.use(prescriptionsRouter);
router.use(medicalReportsRouter);
router.use(billingRouter);
router.use(analyticsRouter);
router.use(aiRouter);

export default router;
