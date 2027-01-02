/**
 * Trims surrounding whitespace and converts an email address to lowercase for canonical comparison.
 */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Checks whether a candidate email matches the configured single-user owner allowlist.
 * Fails closed (`false`) whenever either address is missing or blank.
 */
export function isOwnerEmail(
  email: string | null | undefined,
  allowedEmail: string | null | undefined,
): boolean {
  if (typeof email !== "string" || typeof allowedEmail !== "string") {
    return false;
  }

  const normalisedCandidate = normaliseEmail(email);
  const normalisedAllowed = normaliseEmail(allowedEmail);

  if (normalisedCandidate.length === 0 || normalisedAllowed.length === 0) {
    return false;
  }

  return normalisedCandidate === normalisedAllowed;
}
