// Shared rules for posts. The database enforces the same limits
// (supabase/migrations/20261227000000_create_posts.sql) — keep them in sync.

export const POST_IMAGE_BUCKET = "post-images";

export const MAX_IMAGES = 4;
export const MAX_CAPTION_LENGTH = 500;
export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 20;

export const OCCASIONS = [
  { value: "everyday", label: "Everyday" },
  { value: "work", label: "Work" },
  { value: "date-night", label: "Date night" },
  { value: "party", label: "Party" },
  { value: "wedding-event", label: "Wedding / Event" },
  { value: "travel", label: "Travel" },
  { value: "weekend", label: "Weekend" },
  { value: "other", label: "Other" },
] as const;

export type Occasion = (typeof OCCASIONS)[number]["value"];

export function isOccasion(value: string): value is Occasion {
  return OCCASIONS.some((occasion) => occasion.value === value);
}

/**
 * Turns whatever the user typed into a valid tag, or "" if nothing usable
 * is left. "Date Night!" -> "date-night", "#Linen" -> "linen".
 */
export function normalizeTag(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, MAX_TAG_LENGTH);
}

// Must match the check on comments.body in the comments migration.
export const MAX_COMMENT_LENGTH = 1000;

// Polls. Must match the checks in the polls migration.
export const MIN_POLL_OPTIONS = 2;
export const MAX_POLL_OPTIONS = 4;
export const MAX_POLL_OPTION_LENGTH = 60;
