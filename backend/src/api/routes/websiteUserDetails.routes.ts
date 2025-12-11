import express from "express";
import {
    createUser,
    getAllUsers,
    createOrder,
    captureOrder,
    redirectToPaypalMe,
} from "../controllers/websiteUserDetails/websiteUserDetails.controller";

const websiteUserDetailsRouter = express.Router();

websiteUserDetailsRouter.post("/create", createUser);
websiteUserDetailsRouter.get("/getUsers", getAllUsers);

websiteUserDetailsRouter.post("/createOrder", createOrder);
websiteUserDetailsRouter.post("/captureOrder", captureOrder);

websiteUserDetailsRouter.get("/redirectToPaypalMe", redirectToPaypalMe);

export default websiteUserDetailsRouter;