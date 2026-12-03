export interface CreateCustomerDto {
    identityUserId: string;

    firstName: string;

    lastName?: string | null;
}

export interface UpdateCustomerDto {
    firstName?: string;

    lastName?: string | null;
}

export type AdminIdentityUserStatus =
    | "ACTIVE"
    | "BLOCKED"
    | "INACTIVE";

export interface AdminUpdateUserProfileDto {
    firstName?: string;

    lastName?: string | null;

    status?: AdminIdentityUserStatus;
}
