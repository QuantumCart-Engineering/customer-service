
import {
    pool
} from "../../config/database";

import {
    hardDeleteAddressesByCustomerIdQuery
} from "../../queries/address.queries";

import {
    findCustomerByIdentityUserIdQuery,
    hardDeleteCustomerByIdQuery,
    updateCustomerAdminProfileQuery
} from "../../queries/customer.queries";

import {
    CustomerRepository
} from "../../repositories/customer.repository";

jest.mock(
    "../../config/database",
    () => ({
        pool: {
            execute: jest.fn(),
            getConnection: jest.fn()
        }
    })
);

const mockedPool =
    pool as unknown as {
        execute: jest.Mock;

        getConnection: jest.Mock;
    };

interface MockConnection {
    beginTransaction: jest.Mock;

    commit: jest.Mock;

    rollback: jest.Mock;

    release: jest.Mock;

    execute: jest.Mock;
}

const createCustomerRow = () => {

    return {
        id: "customer-1",
        identity_user_id: "identity-1",
        first_name: "Old",
        last_name: "Name",
        status: "ACTIVE",
        created_at: new Date(),
        updated_at: new Date()
    };
};

describe(
    "CustomerRepository internal admin operations",
    () => {

        let repository:
            CustomerRepository;

        let connection:
            MockConnection;

        beforeEach(() => {

            jest.clearAllMocks();

            repository =
                new CustomerRepository();

            connection =
                {
                    beginTransaction:
                        jest.fn(),

                    commit:
                        jest.fn(),

                    rollback:
                        jest.fn(),

                    release:
                        jest.fn(),

                    execute:
                        jest.fn()

                };

            mockedPool
                .getConnection
                .mockResolvedValue(
                    connection
                );
        });

        describe(
            "updateAdminProfile",
            () => {

                it(
                    "should update names and status without changing identity_user_id",
                    async () => {

                        mockedPool
                            .execute
                            .mockResolvedValue(
                                [
                                    {
                                        affectedRows: 1
                                    }
                                ]
                            );

                        await expect(
                            repository
                                .updateAdminProfile(
                                    "customer-1",
                                    "New",
                                    null,
                                    "BLOCKED"
                                )
                        ).resolves.toBe(
                            true
                        );

                        expect(
                            mockedPool.execute
                        ).toHaveBeenCalledWith(
                            updateCustomerAdminProfileQuery,
                            [
                                "New",
                                null,
                                "BLOCKED",
                                "customer-1"
                            ]
                        );

                        expect(
                            updateCustomerAdminProfileQuery
                        ).not.toContain(
                            "identity_user_id"
                        );
                    }
                );

                it(
                    "should return false when no customer row was updated",
                    async () => {

                        mockedPool
                            .execute
                            .mockResolvedValue(
                                [
                                    {
                                        affectedRows: 0
                                    }
                                ]
                            );

                        await expect(
                            repository
                                .updateAdminProfile(
                                    "customer-missing",
                                    "New",
                                    null,
                                    "ACTIVE"
                                )
                        ).resolves.toBe(
                            false
                        );
                    }
                );
            }
        );

        describe(
            "hardDeleteByIdentityUserId",
            () => {

                it(
                    "should delete addresses before the customer inside one transaction",
                    async () => {

                        const callOrder:
                            string[] = [];

                        connection
                            .execute
                            .mockImplementation(
                                async (
                                    sql: string
                                ) => {

                                    if (
                                        sql ===
                                        findCustomerByIdentityUserIdQuery
                                    ) {
                                        callOrder.push(
                                            "find"
                                        );

                                        return [
                                            [
                                                createCustomerRow()
                                            ]
                                        ];
                                    }

                                    if (
                                        sql ===
                                        hardDeleteAddressesByCustomerIdQuery
                                    ) {
                                        callOrder.push(
                                            "addresses"
                                        );

                                        return [
                                            {
                                                affectedRows: 2
                                            }
                                        ];
                                    }

                                    if (
                                        sql ===
                                        hardDeleteCustomerByIdQuery
                                    ) {
                                        callOrder.push(
                                            "customer"
                                        );

                                        return [
                                            {
                                                affectedRows: 1
                                            }
                                        ];
                                    }

                                    throw new Error(
                                        "Unexpected query"
                                    );
                                }
                            );

                        await expect(
                            repository
                                .hardDeleteByIdentityUserId(
                                    "identity-1"
                                )
                        ).resolves.toBe(
                            true
                        );

                        expect(
                            callOrder
                        ).toEqual(
                            [
                                "find",
                                "addresses",
                                "customer"
                            ]
                        );

                        expect(
                            connection.beginTransaction
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.commit
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.rollback
                        ).not.toHaveBeenCalled();

                        expect(
                            connection.release
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.execute
                        ).toHaveBeenNthCalledWith(
                            1,
                            findCustomerByIdentityUserIdQuery,
                            [
                                "identity-1"
                            ]
                        );

                        expect(
                            connection.execute
                        ).toHaveBeenNthCalledWith(
                            2,
                            hardDeleteAddressesByCustomerIdQuery,
                            [
                                "customer-1"
                            ]
                        );

                        expect(
                            connection.execute
                        ).toHaveBeenNthCalledWith(
                            3,
                            hardDeleteCustomerByIdQuery,
                            [
                                "customer-1"
                            ]
                        );
                    }
                );

                it(
                    "should commit without deletes when the profile is absent",
                    async () => {

                        connection
                            .execute
                            .mockImplementation(
                                async (
                                    sql: string
                                ) => {

                                    if (
                                        sql ===
                                        findCustomerByIdentityUserIdQuery
                                    ) {
                                        return [
                                            []
                                        ];
                                    }

                                    throw new Error(
                                        "Unexpected query"
                                    );
                                }
                            );

                        await expect(
                            repository
                                .hardDeleteByIdentityUserId(
                                    "identity-1"
                                )
                        ).resolves.toBe(
                            false
                        );

                        expect(
                            connection.execute
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.commit
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.rollback
                        ).not.toHaveBeenCalled();

                        expect(
                            connection.release
                        ).toHaveBeenCalledTimes(
                            1
                        );
                    }
                );

                it(
                    "should roll back and release the connection when deletion fails",
                    async () => {

                        const failure =
                            new Error(
                                "delete failed"
                            );

                        connection
                            .execute
                            .mockImplementation(
                                async (
                                    sql: string
                                ) => {

                                    if (
                                        sql ===
                                        findCustomerByIdentityUserIdQuery
                                    ) {
                                        return [
                                            [
                                                createCustomerRow()
                                            ]
                                        ];
                                    }

                                    if (
                                        sql ===
                                        hardDeleteAddressesByCustomerIdQuery
                                    ) {
                                        throw failure;
                                    }

                                    throw new Error(
                                        "Unexpected query"
                                    );
                                }
                            );

                        await expect(
                            repository
                                .hardDeleteByIdentityUserId(
                                    "identity-1"
                                )
                        ).rejects.toBe(
                            failure
                        );

                        expect(
                            connection.rollback
                        ).toHaveBeenCalledTimes(
                            1
                        );

                        expect(
                            connection.commit
                        ).not.toHaveBeenCalled();

                        expect(
                            connection.release
                        ).toHaveBeenCalledTimes(
                            1
                        );
                    }
                );
            }
        );
    }
);
