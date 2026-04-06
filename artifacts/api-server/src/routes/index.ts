import { Router, type IRouter } from "express";
import healthRouter from "./health";
import tasksRouter from "./tasks";
import habitsRouter from "./habits";
import projectsRouter from "./projects";
import contactsRouter from "./contacts";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(tasksRouter);
router.use(habitsRouter);
router.use(projectsRouter);
router.use(contactsRouter);
router.use(statsRouter);

export default router;
