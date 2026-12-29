import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";

// Customer Routes Imports
import createCustomerController from "../controllers/createCustomerController.js";
import getCustomersController from "../controllers/getCustomersController.js";
import getCustomerController from "../controllers/getCustomerController.js";
import updateCustomerController from "../controllers/updateCustomerController.js";
import updateCustomerStatusController from "../controllers/updateCustomerStatusController.js";
import deleteCustomerController from "../controllers/deleteCustomerController.js";

import createCustomerValidator from "../validators/createCustomerValidator.js";
import updateCustomerValidator from "../validators/updateCustomerValidator.js";
import updateCustomerStatusValidator from "../validators/updateCustomerStatusValidator.js";

// Deals Routes Imports
import createDealController from "../controllers/createDealController.js";
import getDealsController from "../controllers/getDealsController.js";
import getDealController from "../controllers/getDealController.js";
import updateDealController from "../controllers/updateDealController.js";
import updateDealStatusController from "../controllers/updateDealStatusController.js";
import deleteDealController from "../controllers/deleteDealController.js";

import createDealValidator from "../validators/createDealValidator.js";
import updateDealValidator from "../validators/updateDealValidator.js";
import updateDealStatusValidator from "../validators/updateDealStatusValidator.js";

// Follow-up Routes Imports
import createFollowUpController from "../controllers/createFollowUpController.js";
import getFollowUpsController from "../controllers/getFollowUpsController.js";
import getFollowUpController from "../controllers/getFollowUpController.js";
import updateFollowUpController from "../controllers/updateFollowUpController.js";
import updateFollowUpStatusController from "../controllers/updateFollowUpStatusController.js";
import deleteFollowUpController from "../controllers/deleteFollowUpController.js";

import createFollowUpValidator from "../validators/createFollowUpValidator.js";
import updateFollowUpValidator from "../validators/updateFollowUpValidator.js";
import updateFollowUpStatusValidator from "../validators/updateFollowUpStatusValidator.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("starter"));

// Customer Api Routes
router.post("/customers", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createCustomerValidator), createCustomerController);
router.get("/customers", authMiddleware, tenantContextMiddleware, getCustomersController);
router.get("/customers/:id", authMiddleware, tenantContextMiddleware, getCustomerController);
router.patch("/customers/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCustomerValidator), updateCustomerController);
router.patch("/customers/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCustomerStatusValidator), updateCustomerStatusController);
router.delete("/customers/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteCustomerController);

// Deals Api Routes
router.post("/deals", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createDealValidator), createDealController);
router.get("/deals", authMiddleware, tenantContextMiddleware, getDealsController);
router.get("/deals/:id", authMiddleware, tenantContextMiddleware, getDealController);
router.patch("/deals/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDealValidator), updateDealController);
router.patch("/deals/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateDealStatusValidator), updateDealStatusController);
router.delete("/deals/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteDealController);

// Follow-up Api Routes
router.post("/follow-ups", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createFollowUpValidator), createFollowUpController);
router.get("/follow-ups", authMiddleware, tenantContextMiddleware, getFollowUpsController);
router.get("/follow-ups/:id", authMiddleware, tenantContextMiddleware, getFollowUpController);
router.patch("/follow-ups/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateFollowUpValidator), updateFollowUpController);
router.patch("/follow-ups/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateFollowUpStatusValidator), updateFollowUpStatusController);
router.delete("/follow-ups/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteFollowUpController);


export default router;