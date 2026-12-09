import { isNonEmptyUuid, isUtcTimestamp } from './api-field-validation';

export const accountStandingPermission = 'users.standing.read';
const ownerStates = ['Active', 'Suspended', 'Deactivated', 'Deleted'] as const;

function isOwnerState(value: unknown): value is (typeof ownerStates)[number] {
  return ownerStates.some((state) => state === value);
}

export function projectAccountStanding(accountId: string, body: Record<string, unknown>) {
  const { accountId: returnedId, ownerState, ownerRevision, changedAtUtc } = body;
  if (
    !isNonEmptyUuid(accountId) ||
    !isNonEmptyUuid(returnedId) ||
    returnedId.toLowerCase() !== accountId.toLowerCase() ||
    !isOwnerState(ownerState) ||
    typeof ownerRevision !== 'number' ||
    !Number.isSafeInteger(ownerRevision) ||
    ownerRevision < 0
  )
    return null;

  // The SQL read supplies Active/0 and a null date when no lifecycle row exists.
  // A persisted lifecycle row has a positive revision and a finite timestamp.
  if (ownerRevision === 0) {
    if (ownerState !== 'Active' || changedAtUtc != null) return null;
    return { accountId: returnedId.toLowerCase(), ownerState, ownerRevision, changedAtUtc: null };
  }
  if (!isUtcTimestamp(changedAtUtc)) return null;
  return { accountId: returnedId.toLowerCase(), ownerState, ownerRevision, changedAtUtc };
}
