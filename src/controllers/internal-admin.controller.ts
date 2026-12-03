
import {
    Request,
    Response
} from "express";

import {
    AdminUpdateUserProfileDto
} from "../dto/customer.dto";

import {
    CustomerService
} from "../services/customer.service";

export class InternalAdminController {

    constructor(
        private readonly customerService:
            CustomerService
    ) { }

    private getIdentityUserId(
        req: Request
    ): string {

        const identityUserId =
            req.params.identityUserId;

        if (
            Array.isArray(
                identityUserId
            )
        ) {
            return identityUserId[0] ?? "";
        }

        return identityUserId;
    }

    updateUserProfile = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const identityUserId =
            this.getIdentityUserId(
                req
            );

        const dto =
            req.body as AdminUpdateUserProfileDto;

        const customer =
            await this.customerService
                .updateAdminProfile(
                    identityUserId,
                    dto
                );

        res.status(200).json({
            success: true,
            data: customer
        });
    };

    deleteUser = async (
        req: Request,
        res: Response
    ): Promise<void> => {

        const identityUserId =
            this.getIdentityUserId(
                req
            );

        await this.customerService
            .hardDeleteCustomerByIdentityUserId(
                identityUserId
            );

        res.status(200).json({
            success: true,
            data: {
                identityUserId
            }
        });
    };
}
