import { registerUser, loginUser, logoutUser, getCurrentUser, refreshAccessToken, verifyEmail, resendEmailVerificationToken, forgotPasswordRequest, resetPassword, updatePassword } from "../controllers/user.controller.js";
import { Router } from "express";
import { upload } from "../middlewares/multer.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { userLoginValidator, userRegistrationValidator} from "../validators/user.validators.js";
import { verifyJWT } from "../middlewares/auth.middlewares.js";

const router = Router();

router.route("/register").post(upload.fields([
    {name: 'avatar', maxCount: 1},
    {name: 'coverImage', maxCount: 1}
]), userRegistrationValidator(), validate, registerUser);
router.route("/login").post(loginUser);
router.route("/refresh-token").post(refreshAccessToken);
router.route("/verify-email/:verificationToken").get(verifyEmail);
router.route("/forgot-password").post(forgotPasswordRequest)
router.route("/reset-password/:resetToken").post(resetPassword)

router.use(verifyJWT);
router.route("/logout").post(logoutUser);
router.route("/current-user").get(getCurrentUser);
router.route("/resend-email-verification").post(resendEmailVerificationToken)
router.route("/change-password").post(updatePassword);

export default router;