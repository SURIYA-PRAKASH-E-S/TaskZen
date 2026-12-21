import { Router } from "express";
// Register authentication controllers.
import { registerUser ,loginUser, logoutUser, verifyEmail, refreshAccessToken, forgotPasswordRequest, resetForgotPassword, getCurrentUser, updateCurrentUserAvatar, changeCurrentPassword, resendEmailVerification} from "../controllers/auth.controller.js";
// The server mounts this router through app.js.

import { validate } from "../middleware/validator.middleware.js"; 

import { userRegisterValidator,userLoginValidator, userForgotPasswordValidator, userResetForgotPasswordValidator, userChangeCurrentPasswordValidator } from "../validators/index.js";

const router=Router();

import { verifyJWT } from "../middleware/auth.middleware.js";
import { uploadProfileImage } from "../middleware/multer.middleware.js";

//unsecured route 
// Validate registration details before creating the account.
// router.route("/register").post(userRegisterValidator(),validate,registerUser);
router.post("/register",userRegisterValidator(),validate,registerUser);

router.post("/login",userLoginValidator(),validate,loginUser);


router.get("/verify-email/:verificationToken", verifyEmail);

router.post("/refresh-token", refreshAccessToken);

router.post("/forgot-password", userForgotPasswordValidator(), validate, forgotPasswordRequest);

router.post("/reset-password/:resetToken",userResetForgotPasswordValidator(),validate,resetForgotPassword);

router.route("/logout").post(verifyJWT, logoutUser);

router.post("/current-user", verifyJWT, getCurrentUser);

router.put("/avatar", verifyJWT, uploadProfileImage, updateCurrentUserAvatar);

router.post("/change-password",verifyJWT,userChangeCurrentPasswordValidator(),validate,changeCurrentPassword);

router.post("/resend-email-verification",verifyJWT,resendEmailVerification);

export default router;
