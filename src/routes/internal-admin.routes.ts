
import { Router } from "express";

import {
    InternalAdminController
} from "../controllers/internal-admin.controller";

import {
    CustomerService
} from "../services/customer.service";

import {
    CustomerRepository
} from "../repositories/customer.repository";

import {
    requireAdmin
} from "../middlewares/auth.middleware";

const router = Router();

const customerRepository =
    new CustomerRepository();

const customerService =
    new CustomerService(
        customerRepository
    );

const internalAdminController =
    new InternalAdminController(
        customerService
    );

router.patch(
    "/:identityUserId/profile",
    requireAdmin,
    internalAdminController.updateUserProfile
);

router.delete(
    "/:identityUserId",
    requireAdmin,
    internalAdminController.deleteUser
);

export default router;
