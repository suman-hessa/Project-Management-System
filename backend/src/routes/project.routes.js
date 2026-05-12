import Router from 'express'
import { createProject, getProjectById, addProjectMembers, getProjectMembers, getUserProjects, updateProject, deleteProject, updateMemberRole, removeProjectMember } from '../controllers/project.controllers.js'
import { verifyJWT } from '../middlewares/auth.middlewares.js'

const router = Router()

router.use(verifyJWT)
router.route("/").get(getUserProjects);
router.route("/").post(createProject)
router.route("/:projectId").get(getProjectById)
router.route("/:projectId").put(updateProject)
router.route("/:projectId").delete(deleteProject)
router.route("/:projectId/members").post(addProjectMembers)
router.route("/:projectId/members").get(getProjectMembers)
router.route("/:projectId/members/:userId").put(updateMemberRole)
router.route("/:projectId/members/:userId").delete(removeProjectMember)


export default router;