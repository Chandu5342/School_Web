import {Router} from "express";
import { loginAdmin,getMe,changePassword} from "../controllers/admin/adminController.js";
import adminProtector from "../middleware/admin.middleware.js";
const router = Router();    

//public routes
router.post("/login", loginAdmin);

//protected routes -- req amdin jwt token required
router.use(adminProtector);

router.get("/me",getMe);
router.patch("/me/password",changePassword);
export default router;