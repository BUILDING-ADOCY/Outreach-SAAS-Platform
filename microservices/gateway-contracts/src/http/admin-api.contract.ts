export type PublishStoreRequest = {
  bakeryId: string;
  requireStepUp?: boolean;
};

export type PublishStoreResponse = {
  canPublish: boolean;
  reasons: string[];
  publishedAt?: string;
};

export type CreateInviteRequest = {
  organizationId: string;
  email: string;
  role: 'merchant_owner' | 'merchant_admin' | 'merchant_staff';
};
