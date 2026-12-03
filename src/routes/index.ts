
import { Router } from "express";

import customerRoutes from "./customer.routes";
import internalAdminRoutes from "./internal-admin.routes";
import addressRoutes from "./address.routes";
import {
    authMiddleware
} from "../middlewares/auth.middleware";

const router = Router();

router.use(authMiddleware);

// Customer profile endpoints:
// /customers/*
router.use(
    "/customers",
    customerRoutes
);

router.use(
    "/internal/admin/users",
    internalAdminRoutes
);

// Customer address endpoints:
// /customers/:customerId/addresses/*
router.use(
    "/",
    addressRoutes
);

export default router;
