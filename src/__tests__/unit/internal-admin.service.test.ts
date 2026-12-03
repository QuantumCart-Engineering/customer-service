
import {
    Customer
} from "../../entities/customer.entity";

import {
    CustomerRepository
} from "../../repositories/customer.repository";

import {
    CustomerService
} from "../../services/customer.service";

const createCustomer = (
    overrides: Partial<Customer> = {}
): Customer => {

    return {
        id: "customer-1",
        identityUserId: "identity-1",
        firstName: "Old",
        lastName: "Name",
        status: "ACTIVE",
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides
    };
};

describe(
    "CustomerService internal admin operations",
    () => {

        let repository:
            jest.Mocked<CustomerRepository>;

        let service:
            CustomerService;

        beforeEach(() => {

            repository =
                {
                    findByIdentityUserId:
                        jest.fn(),

                    updateAdminProfile:
                        jest.fn(),

                    hardDeleteByIdentityUserId:
                        jest.fn(),

                    delete:
                        jest.fn()

                } as unknown as
                jest.Mocked<CustomerRepository>;

            service =
                new CustomerService(
                    repository
                );
        });

        describe(
            "updateAdminProfile",
            () => {

                it(
                    "should update names, map ACTIVE and preserve the identity user ID",
                    async () => {

                        const updatedCustomer =
                            createCustomer({
                                firstName: "New",
                                lastName: null,
                                status: "ACTIVE"
                            });

                        repository
                            .findByIdentityUserId
                            .mockResolvedValueOnce(
                                createCustomer({
                                    lastName: "Name",
                                    status: "BLOCKED"
                                })
                            )
                            .mockResolvedValueOnce(
                                updatedCustomer
                            );

                        repository
                            .updateAdminProfile
                            .mockResolvedValue(
                                true
                            );

                        const result =
                            await service
                                .updateAdminProfile(
                                    "identity-1",
                                    {
                                        firstName:
                                            " New ",
                                        lastName:
                                            null,
                                        status:
                                            "ACTIVE"
                                    }
                                );

                        expect(
                            repository
                                .updateAdminProfile
                        ).toHaveBeenCalledWith(
                            "customer-1",
                            "New",
                            null,
                            "ACTIVE"
                        );

                        expect(
                            result
                        ).toEqual(
                            updatedCustomer
                        );

                        expect(
                            result.identityUserId
                        ).toBe(
                            "identity-1"
                        );
                    }
                );

                it(
                    "should map BLOCKED identity status to BLOCKED customer status",
                    async () => {

                        repository
                            .findByIdentityUserId
                            .mockResolvedValueOnce(
                                createCustomer()
                            )
                            .mockResolvedValueOnce(
                                createCustomer({
                                    status: "BLOCKED"
                                })
                            );

                        repository
                            .updateAdminProfile
                            .mockResolvedValue(
                                true
                            );

                        await service
                            .updateAdminProfile(
                                "identity-1",
                                {
                                    status: "BLOCKED"
                                }
                            );

                        expect(
                            repository
                                .updateAdminProfile
                        ).toHaveBeenCalledWith(
                            "customer-1",
                            "Old",
                            "Name",
                            "BLOCKED"
                        );
                    }
                );

                it(
                    "should map INACTIVE identity status to BLOCKED customer status",
                    async () => {

                        repository
                            .findByIdentityUserId
                            .mockResolvedValueOnce(
                                createCustomer()
                            )
                            .mockResolvedValueOnce(
                                createCustomer({
                                    status: "BLOCKED"
                                })
                            );

                        repository
                            .updateAdminProfile
                            .mockResolvedValue(
                                true
                            );

                        await service
                            .updateAdminProfile(
                                "identity-1",
                                {
                                    status:
                                        "INACTIVE"
                                }
                            );

                        expect(
                            repository
                                .updateAdminProfile
                        ).toHaveBeenCalledWith(
                            "customer-1",
                            "Old",
                            "Name",
                            "BLOCKED"
                        );
                    }
                );

                it(
                    "should reject DELETED identity status",
                    async () => {

                        repository
                            .findByIdentityUserId
                            .mockResolvedValue(
                                createCustomer()
                            );

                        await expect(
                            service
                                .updateAdminProfile(
                                    "identity-1",
                                    {
                                        status:
                                            "DELETED" as never
                                    }
                                )
                        ).rejects.toMatchObject({
                            statusCode: 400,
                            message:
                                "DELETED status is not allowed"
                        });

                        expect(
                            repository
                                .updateAdminProfile
                        ).not.toHaveBeenCalled();
                    }
                );

                it(
                    "should reject missing customer profiles",
                    async () => {

                        repository
                            .findByIdentityUserId
                            .mockResolvedValue(
                                null
                            );

                        await expect(
                            service
                                .updateAdminProfile(
                                    "identity-1",
                                    {
                                        firstName:
                                            "New"
                                    }
                                )
                        ).rejects.toMatchObject({
                            statusCode: 404,
                            message:
                                "Customer profile not found"
                        });

                        expect(
                            repository
                                .updateAdminProfile
                        ).not.toHaveBeenCalled();
                    }
                );

                it(
                    "should reject an empty first name",
                    async () => {

                        repository
                            .findByIdentityUserId
                            .mockResolvedValue(
                                createCustomer()
                            );

                        await expect(
                            service
                                .updateAdminProfile(
                                    "identity-1",
                                    {
                                        firstName:
                                            "   "
                                    }
                                )
                        ).rejects.toMatchObject({
                            statusCode: 400,
                            message:
                                "First name is required"
                        });

                        expect(
                            repository
                                .updateAdminProfile
                        ).not.toHaveBeenCalled();
                    }
                );
            }
        );

        describe(
            "hardDeleteCustomerByIdentityUserId",
            () => {

                it(
                    "should delegate the hard delete without using soft delete",
                    async () => {

                        repository
                            .hardDeleteByIdentityUserId
                            .mockResolvedValue(
                                true
                            );

                        await service
                            .hardDeleteCustomerByIdentityUserId(
                                " identity-1 "
                            );

                        expect(
                            repository
                                .hardDeleteByIdentityUserId
                        ).toHaveBeenCalledWith(
                            "identity-1"
                        );

                        expect(
                            repository.delete
                        ).not.toHaveBeenCalled();
                    }
                );

                it(
                    "should be idempotent when the profile is absent",
                    async () => {

                        repository
                            .hardDeleteByIdentityUserId
                            .mockResolvedValue(
                                false
                            );

                        await expect(
                            service
                                .hardDeleteCustomerByIdentityUserId(
                                    "identity-1"
                                )
                        ).resolves.toBeUndefined();
                    }
                );

                it(
                    "should reject a missing identity user ID",
                    async () => {

                        await expect(
                            service
                                .hardDeleteCustomerByIdentityUserId(
                                    "   "
                                )
                        ).rejects.toMatchObject({
                            statusCode: 400,
                            message:
                                "Identity user ID is required"
                        });

                        expect(
                            repository
                                .hardDeleteByIdentityUserId
                        ).not.toHaveBeenCalled();
                    }
                );
            }
        );
    }
);
