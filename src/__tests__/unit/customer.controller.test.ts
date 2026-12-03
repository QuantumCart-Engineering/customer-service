import type { Request, Response } from "express";

import { CustomerController } from "../../controllers/customer.controller";
import { AppError } from "../../errors/app.error";
import { CustomerService } from "../../services/customer.service";

const createRequest = (options: {
    role: "CUSTOMER" | "ADMIN";
    authenticatedUserId?: string;
}): Request<{ id: string }> => {
    return {
        headers: {
            "x-user-id":
                options.authenticatedUserId ?? "verified-user"
        },
        user: {
            userId: "verified-user",
            role: options.role
        },
        params: {
            id: "customer-1"
        },
        body: {
            status: "BLOCKED"
        }
    } as unknown as Request<{ id: string }>;
};

const createResponse = (): Response => {
    const response = {} as Response;

    response.status = jest.fn().mockReturnValue(response);
    response.json = jest.fn().mockReturnValue(response);

    return response;
};

describe("CustomerController.updateStatus", () => {
    let service: jest.Mocked<CustomerService>;
    let controller: CustomerController;

    beforeEach(() => {
        service = {
            updateStatus: jest.fn()
        } as unknown as jest.Mocked<CustomerService>;

        controller = new CustomerController(service);
    });

    it("rejects customer-role status changes", async () => {
        await expect(
            controller.updateStatus(
                createRequest({
                    role: "CUSTOMER"
                }),
                createResponse()
            )
        ).rejects.toMatchObject({
            statusCode: 403,
            message: "Insufficient permissions"
        } satisfies Partial<AppError>);

        expect(service.updateStatus).not.toHaveBeenCalled();
    });

    it("passes the admin role to the service", async () => {
        service.updateStatus.mockResolvedValue({
            id: "customer-1",
            identityUserId: "another-user",
            firstName: "Asha",
            lastName: null,
            status: "BLOCKED",
            createdAt: new Date(),
            updatedAt: new Date()
        });

        await controller.updateStatus(
            createRequest({ role: "ADMIN" }),
            createResponse()
        );

        expect(service.updateStatus).toHaveBeenCalledWith(
            "customer-1",
            "verified-user",
            "BLOCKED",
            "ADMIN"
        );
    });
});
