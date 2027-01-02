import { NotImplementedError } from "@/lib/errors";

/**
 * Trims surrounding whitespace and converts an email address to lowercase for canonical comparison.
 */
export function normaliseEmail(email: string): string {
  void email;
  throw new NotImplementedError("normaliseEmail");
}

/**
 * Checks whether a candidate email matches the configured single-user owner allowlist.
 * Fails closed (`false`) whenever either address is missing or blank.
 */
export function isOwnerEmail(
  email: string | null | undefined,
  allowedEmail: string | null | undefined,
): boolean {
  void email;
  void allowedEmail;
  throw new NotImplementedError("isOwnerEmail");
}
