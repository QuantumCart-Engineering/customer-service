
import request from "supertest";

import app from "../../app";

import {
    verifyIdentity
} from "../../clients/identity.client";

import {
    InternalAdminController
} from "../../controllers/internal-admin.controller";

import {
    AppError
} from "../../errors/app.error";

jest.mock(
    "../../clients/identity.client",
    () => ({
        verifyIdentity: jest.fn()
    })
);

jest.mock(
    "../../controllers/internal-admin.controller",
    () => ({
        InternalAdminController:
            jest.fn().mockImplementation(
                () => ({
                    updateUserProfile: jest.fn(),
                    deleteUser: jest.fn()
                })
            )
    })
);

const mockedVerifyIdentity =
    jest.mocked(
        verifyIdentity
    );

const controller =
    jest.mocked(
        InternalAdminController
    ).mock.results[0].value as {
        updateUserProfile: jest.Mock;

        deleteUser: jest.Mock;
    };

const PROFILE_PATH =
    "/api/v1/internal/admin/users/identity-1/profile";

const USER_PATH =
    "/api/v1/internal/admin/users/identity-1";

describe(
    "Internal admin route authorization",
    () => {

        beforeEach(() => {

            mockedVerifyIdentity
                .mockReset();

            controller
                .updateUserProfile
                .mockReset();

            controller
                .deleteUser
                .mockReset();

            controller
                .updateUserProfile
                .mockImplementation(
                    async (
                        _request,
                        response
                    ) => {

                        response
                            .status(200)
                            .json({
                                success: true,
                                data: {}
                            });
                    }
                );

            controller
                .deleteUser
                .mockImplementation(
                    async (
                        _request,
                        response
                    ) => {

                        response
                            .status(200)
                            .json({
                                success: true
                            });
                    }
                );
        });

        it(
            "should reject missing authentication on both endpoints",
            async () => {

                const profileResponse =
                    await request(app)
                        .patch(PROFILE_PATH)
                        .send({
                            firstName: "New"
                        });

                const deleteResponse =
                    await request(app)
                        .delete(USER_PATH);

                expect(
                    profileResponse.status
                ).toBe(
                    401
                );

                expect(
                    deleteResponse.status
                ).toBe(
                    401
                );

                expect(
                    controller.updateUserProfile
                ).not.toHaveBeenCalled();

                expect(
                    controller.deleteUser
                ).not.toHaveBeenCalled();
            }
        );

        it(
            "should reject invalid tokens before the handlers",
            async () => {

                mockedVerifyIdentity
                    .mockRejectedValue(
                        new AppError(
                            "Invalid or expired token",
                            401
                        )
                    );

                const response =
                    await request(app)
                        .delete(USER_PATH)
                        .set(
                            "Authorization",
                            "Bearer invalid-token"
                        );

                expect(
                    response.status
                ).toBe(
                    401
                );

                expect(
                    controller.deleteUser
                ).not.toHaveBeenCalled();
            }
        );

        it(
            "should reject customer roles on both endpoints",
            async () => {

                mockedVerifyIdentity
                    .mockResolvedValue({
                        userId: "customer-1",
                        role: "CUSTOMER"
                    });

                const profileResponse =
                    await request(app)
                        .patch(PROFILE_PATH)
                        .set(
                            "Authorization",
                            "Bearer customer-token"
                        )
                        .send({
                            firstName: "New"
                        });

                const deleteResponse =
                    await request(app)
                        .delete(USER_PATH)
                        .set(
                            "Authorization",
                            "Bearer customer-token"
                        );

                expect(
                    profileResponse.status
                ).toBe(
                    403
                );

                expect(
                    deleteResponse.status
                ).toBe(
                    403
                );

                expect(
                    controller.updateUserProfile
                ).not.toHaveBeenCalled();

                expect(
                    controller.deleteUser
                ).not.toHaveBeenCalled();
            }
        );

        it(
            "should allow administrator access to both endpoints",
            async () => {

                mockedVerifyIdentity
                    .mockResolvedValue({
                        userId: "admin-1",
                        role: "ADMIN"
                    });

                const profileResponse =
                    await request(app)
                        .patch(PROFILE_PATH)
                        .set(
                            "Authorization",
                            "Bearer admin-token"
                        )
                        .send({
                            firstName: "New",
                            status: "ACTIVE"
                        });

                const deleteResponse =
                    await request(app)
                        .delete(USER_PATH)
                        .set(
                            "Authorization",
                            "Bearer admin-token"
                        );

                expect(
                    profileResponse.status
                ).toBe(
                    200
                );

                expect(
                    deleteResponse.status
                ).toBe(
                    200
                );

                expect(
                    controller.updateUserProfile
                ).toHaveBeenCalledTimes(
                    1
                );

                expect(
                    controller.deleteUser
                ).toHaveBeenCalledTimes(
                    1
                );
            }
        );
    }
);
