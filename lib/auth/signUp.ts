/**
 * Whether new organizations can sign up. Closed while the first client tries the app; their team
 * still joins by email invitation. Also turn off "Allow new users to sign up" in Supabase, so
 * Google sign-in can't create accounts either. Set to true (and turn that back on) to reopen.
 */
export const SIGN_UP_OPEN = false;
