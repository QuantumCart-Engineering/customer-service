import { verifyIdentity } from "../../clients/identity.client";
import { env } from "../../config/env";

const originalFetch = global.fetch;

const jsonResponse = (
    body: unknown,
    status = 200
): Response =>
    ({
        ok: status >= 200 && status < 300,
        status,
        json: jest.fn().mockResolvedValue(body)
    }) as unknown as Response;

describe("Customer identity client", () => {
    beforeEach(() => {
        global.fetch = jest.fn();
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    afterAll(() => {
        global.fetch = originalFetch;
    });

    it("introspects a valid token through the identity service", async () => {
        (global.fetch as jest.Mock).mockResolvedValue(
            jsonResponse({
                success: true,
                data: {
                    id: "user-1",
                    role: "CUSTOMER"
                }
            })
        );

        await expect(
            verifyIdentity("Bearer valid-token")
        ).resolves.toEqual({
            userId: "user-1",
            role: "CUSTOMER"
        });

        expect(global.fetch).toHaveBeenCalledWith(
            `${env.identityServiceUrl}/api/v1/auth/me`,
            expect.objectContaining({
                headers: {
                    Authorization: "Bearer valid-token"
                },
                signal: expect.anything()
            })
        );
    });

    it.each([401, 403])(
        "maps identity status %i to an invalid or expired token",
        async (status) => {
            (global.fetch as jest.Mock).mockResolvedValue(
                jsonResponse({}, status)
            );

            await expect(
                verifyIdentity("Bearer rejected-token")
            ).rejects.toMatchObject({
                message: "Invalid or expired token",
                statusCode: 401
            });
        }
    );

    it.each([500, 503])(
        "maps identity status %i to an unavailable service",
        async (status) => {
            (global.fetch as jest.Mock).mockResolvedValue(
                jsonResponse({}, status)
            );

            await expect(
                verifyIdentity("Bearer token")
            ).rejects.toMatchObject({
                message: "Identity service unavailable",
                statusCode: 502
            });
        }
    );

    it("fails closed when the identity service is unreachable", async () => {
        (global.fetch as jest.Mock).mockRejectedValue(
            new Error("ECONNREFUSED")
        );

        await expect(
            verifyIdentity("Bearer token")
        ).rejects.toMatchObject({
            message: "Identity service unavailable",
            statusCode: 502
        });
    });

    it.each([
        {
            success: false,
            data: {
                id: "user-1",
                role: "CUSTOMER"
            }
        },
        {
            success: true,
            data: {
                id: "",
                role: "CUSTOMER"
            }
        },
        {
            success: true,
            data: {
                id: "user-1",
                role: "SUPER_ADMIN"
            }
        }
    ])(
        "rejects a malformed identity response",
        async (body) => {
            (global.fetch as jest.Mock).mockResolvedValue(
                jsonResponse(body)
            );

            await expect(
                verifyIdentity("Bearer token")
            ).rejects.toMatchObject({
                message:
                    "Invalid response from identity service",
                statusCode: 502
            });
        }
    );

    it("rejects an unreadable identity response", async () => {
        (global.fetch as jest.Mock).mockResolvedValue({
            ok: true,
            status: 200,
            json: jest.fn().mockRejectedValue(
                new Error("invalid json")
            )
        } as unknown as Response);

        await expect(
            verifyIdentity("Bearer token")
        ).rejects.toMatchObject({
            message: "Invalid response from identity service",
            statusCode: 502
        });
    });
});
