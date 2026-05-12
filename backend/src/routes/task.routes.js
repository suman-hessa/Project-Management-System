import { createSubTask, createTask, deleteSubTask, deleteTask, getProjectTasks, getTaskById, updateSubTask, updateTask } from "../controllers/tasks.controllers.js"
import {verifyJWT} from "../middlewares/auth.middlewares.js"
import Router from 'express'

const router = Router()

router.use(verifyJWT)
router.route("/:projectId").get(getProjectTasks)
router.route("/:projectId").post(createTask)
router.route("/:projectId/t/:taskId").get(getTaskById)
router.route("/:projectId/t/:taskId").put(updateTask)
router.route("/:projectId/t/:taskId").delete(deleteTask)
router.route("/:projectId/t/:taskId/subtasks").post(createSubTask)
router.route("/:projectId/st/:subTaskId").put(updateSubTask)
router.route("/:projectId/st/:subTaskId").delete(deleteSubTask)

export default router;