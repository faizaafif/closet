// Profile limits, safe to import in both server and browser code.
// Must match the checks on the profiles table (create_profiles migration).

export const MAX_DISPLAY_NAME_LENGTH = 50;
export const MAX_BIO_LENGTH = 160;
export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;
