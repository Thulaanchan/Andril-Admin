// Confirmed presentation requirements. Backend independently validates and commits outcomes.
export const MAP_REVIEW_POLICY = Object.freeze({
  photoCount: 1,
  source: 'fresh-in-app-camera',
  galleryAllowed: false,
  maxDistanceMetres: 100,
  maxAccuracyMetres: 30,
  maxCaptureSeconds: 120,
  firstApprovedUserPlaceFp: 5,
  firstExplorerAdditionalFp: 10,
  combinedEligibleFp: 15,
  pendingRejectedRepeatedExtraFp: 0,
  rewardAuthority: 'backend-only',
  requiresApprovalBeforePublication: true,
  atomic: true,
  auditable: true,
  idempotent: true,
} as const);
