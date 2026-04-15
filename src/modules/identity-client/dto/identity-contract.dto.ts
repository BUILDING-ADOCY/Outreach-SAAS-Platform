export enum VerificationPurpose {
  CHANGE_PRIMARY_EMAIL = 'CHANGE_PRIMARY_EMAIL',
  CHANGE_PHONE_NUMBER = 'CHANGE_PHONE_NUMBER',
  CHANGE_PASSWORD = 'CHANGE_PASSWORD',
  INVITE_ADMIN_STAFF = 'INVITE_ADMIN_STAFF',
  RESET_CRITICAL_STORE_SETTINGS = 'RESET_CRITICAL_STORE_SETTINGS',
  CONNECT_PAYMENT_ACCOUNT = 'CONNECT_PAYMENT_ACCOUNT',
  EXPORT_CUSTOMER_ORDER_DATA = 'EXPORT_CUSTOMER_ORDER_DATA',
}

export enum IdentityRole {
  PLATFORM_ADMIN = 'platform_admin',
  MERCHANT_OWNER = 'merchant_owner',
  MERCHANT_ADMIN = 'merchant_admin',
  MERCHANT_STAFF = 'merchant_staff',
}

export type IdentitySessionValidationResponse = {
  valid: boolean;
  session: {
    id: string;
    expiresAt: string;
    restricted: boolean;
    lastSeenAt: string;
  } | null;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    phoneNumber: string | null;
    emailVerifiedAt: string | null;
    phoneVerifiedAt: string | null;
    status: string;
  } | null;
  organization: {
    id: string;
    name: string;
    slug: string;
    status: string;
    primaryEmail: string | null;
    primaryPhone: string | null;
    acceptedTermsAt: string | null;
  } | null;
  roles: IdentityRole[];
  memberships: Array<{
    id: string;
    organizationId: string;
    role: IdentityRole;
    status: string;
  }>;
};

export type IdentityInternalAuthorizationResponse = {
  authorized: boolean;
  reasons: string[];
  roles: IdentityRole[];
};

export type IdentityPublishEligibilityResponse = {
  organizationId: string;
  canPublish: boolean;
  reasons: string[];
  checks: {
    ownerEmailVerified: boolean;
    primaryContactVerified: boolean;
    billingConfigured: boolean;
    hasPublishedProducts: boolean;
    requiredStoreProfileComplete: boolean;
    acceptedTerms: boolean;
  };
};

export type IdentityOrganizationResponse = {
  id: string;
  name: string;
  slug: string;
  status: string;
  primaryEmail: string | null;
  primaryPhone: string | null;
  acceptedTermsAt: string | null;
};

export type IdentityMemberResponse = {
  id: string;
  organizationId: string;
  roleKey?: string;
  role?: IdentityRole;
  status: string;
  user: {
    id: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    emailVerifiedAt?: string | null;
    status?: string;
  };
};

export type SyncOrganizationDomainStateRequest = {
  primaryEmail?: string | null;
  primaryPhone?: string | null;
  primaryContactVerifiedAt?: string | null;
  billingConfiguredAt?: string | null;
  requiredStoreProfileComplete?: boolean;
  acceptedTermsAt?: string | null;
  publishedProductsCount?: number;
};

export type IdentityInviteAcceptanceResponse = {
  accepted: boolean;
  emailVerificationRequired: boolean;
  organizationId?: string;
  userId?: string;
  role?: string;
};

export type IdentitySessionRecordResponse = {
  id: string;
  userId: string;
  ipAddress: string | null;
  userAgent: string | null;
  restricted: boolean;
  lastSeenAt: string;
  expiresAt: string;
  revokedAt: string | null;
  revocationReason: string | null;
  createdAt: string;
  updatedAt: string;
};

export type IdentityAuditLogResponse = {
  id: string;
  userId: string | null;
  organizationId: string | null;
  action: string;
  actorType: string;
  actorId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export type IdentityInternalUserResponse = {
  id: string;
  email: string;
  normalizedEmail: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  emailVerifiedAt: string | null;
  phoneVerifiedAt: string | null;
  status: string;
};
