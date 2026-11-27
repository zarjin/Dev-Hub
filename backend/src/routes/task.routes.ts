import { Router } from "express";
import { authorize } from "../middlewares/authorization.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "../schemas/task.schema";
import {
  createTask,
  getAllTasks,
  getMyTasks,
  getTasksByTeamId,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} from "../controllers/task.controller";

const taskRouter = Router();

taskRouter.post("/", authorize, validate(createTaskSchema), createTask);
taskRouter.get("/", authorize, getAllTasks);
taskRouter.get("/my-tasks", authorize, getMyTasks);
taskRouter.get("/team/:teamId", authorize, getTasksByTeamId);
taskRouter.get("/:id", authorize, getTaskById);
taskRouter.put("/:id", authorize, validate(updateTaskSchema), updateTask);
taskRouter.patch("/:id", authorize, validate(updateTaskSchema), updateTask);
taskRouter.patch(
  "/:id/status",
  authorize,
  validate(updateTaskStatusSchema),
  updateTaskStatus,
);
taskRouter.delete("/:id", authorize, deleteTask);

export default taskRouter;
