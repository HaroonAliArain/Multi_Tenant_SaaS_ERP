import express from "express";

import authMiddleware from "../../../core/middleware/authMiddleware.js";
import tenantContextMiddleware from "../../../core/middleware/tenantContextMiddleware.js";
import roleMiddleware from "../../../core/middleware/roleMiddleware.js";
import validateMiddleware from "../../../core/middleware/validateMiddleware.js";
import asyncHandler from "../../../core/utils/asyncHandler.js";
import requirePlanMin from "../../../core/middleware/planFeatureMiddleware.js";
import storageLimitMiddleware from "../../../core/middleware/storageLimitMiddleware.js";

// Category Imports
import createCategoryController from "../controllers/createCategoryController.js";
import getCategoriesController from "../controllers/getCategoriesController.js";
import getCategoryController from "../controllers/getCategoryController.js";
import updateCategoryController from "../controllers/updateCategoryController.js";
import updateCategoryStatusController from "../controllers/updateCategoryStatusController.js";
import deleteCategoryController from "../controllers/deleteCategoryController.js";

import createCategoryValidator from "../validators/createCategoryValidator.js";
import updateCategoryValidator from "../validators/updateCategoryValidator.js";
import updateCategoryStatusValidator from "../validators/updateCategoryStatusValidator.js";

// Warehouse Imports
import createWarehouseController from "../controllers/createWarehouseController.js";
import getWarehousesController from "../controllers/getWarehousesController.js";
import getWarehouseController from "../controllers/getWarehouseController.js";
import updateWarehouseController from "../controllers/updateWarehouseController.js";
import updateWarehouseStatusController from "../controllers/updateWarehouseStatusController.js";
import deleteWarehouseController from "../controllers/deleteWarehouseController.js";

import createWarehouseValidator from "../validators/createWarehouseValidator.js";
import updateWarehouseValidator from "../validators/updateWarehouseValidator.js";
import updateWarehouseStatusValidator from "../validators/updateWarehouseStatusValidator.js";

// Supplier Imports
import createSupplierController from "../controllers/createSupplierController.js";
import getSuppliersController from "../controllers/getSuppliersController.js";
import getSupplierController from "../controllers/getSupplierController.js";
import updateSupplierController from "../controllers/updateSupplierController.js";
import updateSupplierStatusController from "../controllers/updateSupplierStatusController.js";
import deleteSupplierController from "../controllers/deleteSupplierController.js";

import createSupplierValidator from "../validators/createSupplierValidator.js";
import updateSupplierValidator from "../validators/updateSupplierValidator.js";
import updateSupplierStatusValidator from "../validators/updateSupplierStatusValidator.js";

// Product Imports
import createProductController from "../controllers/createProductController.js";
import getProductsController from "../controllers/getProductsController.js";
import getProductController from "../controllers/getProductController.js";
import updateProductController from "../controllers/updateProductController.js";
import updateProductStatusController from "../controllers/updateProductStatusController.js";
import deleteProductController from "../controllers/deleteProductController.js";

import createProductValidator from "../validators/createProductValidator.js";
import updateProductValidator from "../validators/updateProductValidator.js";
import updateProductStatusValidator from "../validators/updateProductStatusValidator.js";

// Stock Imports
import createStockController from "../controllers/createStockController.js";
import getStocksController from "../controllers/getStocksController.js";
import getStockController from "../controllers/getStockController.js";
import updateStockController from "../controllers/updateStockController.js";
import updateReservedQuantityController from "../controllers/updateReservedQuantityController.js";
import deleteStockController from "../controllers/deleteStockController.js";

import createStockValidator from "../validators/createStockValidator.js";
import updateStockValidator from "../validators/updateStockValidator.js";
import updateReservedQuantityValidator from "../validators/updateReservedQuantityValidator.js";

// Stock Movement Imports
import createStockMovementController from "../controllers/createStockMovementController.js";
import getStockMovementsController from "../controllers/getStockMovementsController.js";
import getStockMovementController from "../controllers/getStockMovementController.js";
import deleteStockMovementController from "../controllers/deleteStockMovementController.js";
import createStockMovementValidator from "../validators/createStockMovementValidator.js";

// Purchase Order Imports
import createPurchaseOrderController from "../controllers/createPurchaseOrderController.js";
import getPurchaseOrdersController from "../controllers/getPurchaseOrdersController.js";
import getPurchaseOrderController from "../controllers/getPurchaseOrderController.js";
import updatePurchaseOrderController from "../controllers/updatePurchaseOrderController.js";
import updatePurchaseOrderStatusController from "../controllers/updatePurchaseOrderStatusController.js";
import deletePurchaseOrderController from "../controllers/deletePurchaseOrderController.js";
import purchaseOrderAttachmentUpload from "../middleware/purchaseOrderAttachmentUpload.js";
import {
    uploadPurchaseOrderAttachmentController,
    getPurchaseOrderAttachmentsController,
} from "../controllers/purchaseOrderAttachmentController.js";

import createPurchaseOrderValidator from "../validators/createPurchaseOrderValidator.js";
import updatePurchaseOrderValidator from "../validators/updatePurchaseOrderValidator.js";
import updatePurchaseOrderStatusValidator from "../validators/updatePurchaseOrderStatusValidator.js";

// Purchase Order Item Imports
import createPurchaseOrderItemController from "../controllers/createPurchaseOrderItemController.js";
import getPurchaseOrderItemsController from "../controllers/getPurchaseOrderItemsController.js";
import getPurchaseOrderItemController from "../controllers/getPurchaseOrderItemController.js";
import updatePurchaseOrderItemController from "../controllers/updatePurchaseOrderItemController.js";
import deletePurchaseOrderItemController from "../controllers/deletePurchaseOrderItemController.js";

import createPurchaseOrderItemValidator from "../validators/createPurchaseOrderItemValidator.js";
import updatePurchaseOrderItemValidator from "../validators/updatePurchaseOrderItemValidator.js";

const router = express.Router();

router.use(authMiddleware, tenantContextMiddleware, requirePlanMin("starter"));

// Category Apis Routes
router.post("/categories", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createCategoryValidator), createCategoryController);
router.get("/categories", authMiddleware, tenantContextMiddleware, getCategoriesController);
router.get("/categories/:id", authMiddleware, tenantContextMiddleware, getCategoryController);
router.patch("/categories/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCategoryValidator), updateCategoryController);
router.patch("/categories/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateCategoryStatusValidator), updateCategoryStatusController);
router.delete("/categories/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteCategoryController);

// Warehouse Apis Routes
router.post("/warehouses", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createWarehouseValidator), createWarehouseController);
router.get("/warehouses", authMiddleware, tenantContextMiddleware, getWarehousesController);
router.get("/warehouses/:id", authMiddleware, tenantContextMiddleware, getWarehouseController);
router.patch("/warehouses/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateWarehouseValidator), updateWarehouseController);
router.patch("/warehouses/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateWarehouseStatusValidator), updateWarehouseStatusController);
router.delete("/warehouses/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteWarehouseController);

// Supplier Apis Routes
router.post("/suppliers", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createSupplierValidator), createSupplierController);
router.get("/suppliers", authMiddleware, tenantContextMiddleware, getSuppliersController);
router.get("/suppliers/:id", authMiddleware, tenantContextMiddleware, getSupplierController);
router.patch("/suppliers/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateSupplierValidator), updateSupplierController);
router.patch("/suppliers/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateSupplierStatusValidator), updateSupplierStatusController);
router.delete("/suppliers/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteSupplierController);

// Product Apis Routes
router.post("/products", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createProductValidator), createProductController);
router.get("/products", authMiddleware, tenantContextMiddleware, getProductsController);
router.get("/products/:id", authMiddleware, tenantContextMiddleware, getProductController);
router.patch("/products/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateProductValidator), updateProductController);
router.patch("/products/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateProductStatusValidator), updateProductStatusController);
router.delete("/products/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteProductController);

// Stock Apis Routes
router.post("/stocks", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createStockValidator), createStockController);
router.get("/stocks", authMiddleware, tenantContextMiddleware, getStocksController);
router.get("/stocks/:id", authMiddleware, tenantContextMiddleware, getStockController);
router.patch("/stocks/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateStockValidator), updateStockController);
router.patch("/stocks/:id/reserved-quantity", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updateReservedQuantityValidator), updateReservedQuantityController);
router.delete("/stocks/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteStockController);

// Stock Movement Apis Routes
router.post("/stock-movements", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createStockMovementValidator), createStockMovementController);
router.get("/stock-movements", authMiddleware, tenantContextMiddleware, getStockMovementsController);
router.get("/stock-movements/:id", authMiddleware, tenantContextMiddleware, getStockMovementController);
router.delete("/stock-movements/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deleteStockMovementController);

// Purchase Order Apis Routes
router.post("/purchase-orders", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createPurchaseOrderValidator), createPurchaseOrderController);
router.get("/purchase-orders", authMiddleware, tenantContextMiddleware, getPurchaseOrdersController);
router.get("/purchase-orders/:id", authMiddleware, tenantContextMiddleware, getPurchaseOrderController);
router.patch("/purchase-orders/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updatePurchaseOrderValidator), updatePurchaseOrderController);
router.patch("/purchase-orders/:id/status", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updatePurchaseOrderStatusValidator), updatePurchaseOrderStatusController);
router.delete("/purchase-orders/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deletePurchaseOrderController);

// Purchase Order Attachment Routes
router.post("/purchase-orders/:id/attachments", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), purchaseOrderAttachmentUpload, storageLimitMiddleware, asyncHandler(uploadPurchaseOrderAttachmentController));
router.get("/purchase-orders/:id/attachments", authMiddleware, tenantContextMiddleware, asyncHandler(getPurchaseOrderAttachmentsController));

// Purchase Order Item Apis Routes
router.post("/purchase-order-items", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(createPurchaseOrderItemValidator), createPurchaseOrderItemController);
router.get("/purchase-order-items", authMiddleware, tenantContextMiddleware, getPurchaseOrderItemsController);
router.get("/purchase-order-items/:id", authMiddleware, tenantContextMiddleware, getPurchaseOrderItemController);
router.patch("/purchase-order-items/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), validateMiddleware(updatePurchaseOrderItemValidator), updatePurchaseOrderItemController);
router.delete("/purchase-order-items/:id", authMiddleware, tenantContextMiddleware, roleMiddleware("company_owner", "hr_manager"), deletePurchaseOrderItemController);

export default router;
