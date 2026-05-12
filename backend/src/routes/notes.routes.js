import {createNote, updateNoteById, deleteNote, getNoteById, getProjectNotes} from "../controllers/note.controllers.js"
import { verifyJWT } from "../middlewares/auth.middlewares.js"
import { Router } from "express"

const router = Router()
router.use(verifyJWT);

router.route("/:projectId").post(createNote)
router.route("/:projectId").get(getProjectNotes)
router.route("/:projectId/n/:noteId").get(getNoteById)
router.route("/:projectId/n/:noteId").put(updateNoteById)
router.route("/:projectId/n/:noteId").delete(deleteNote)

export default router;