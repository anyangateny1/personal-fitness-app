export interface PrimaryNavItem {
  readonly label: "Today" | "Routines" | "Exercises" | "Analytics";
  readonly href: "/" | "/routines" | "/exercises" | "/analytics";
}

export const PRIMARY_NAV_ITEMS: readonly PrimaryNavItem[] = [
  { label: "Today", href: "/" },
  { label: "Routines", href: "/routines" },
  { label: "Exercises", href: "/exercises" },
  { label: "Analytics", href: "/analytics" },
] as const;
