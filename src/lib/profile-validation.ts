export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 24;
export const NAME_MAX_LENGTH = 50;
export const LOCATION_MAX_LENGTH = 60;
export const BIO_MAX_LENGTH = 160;

const USERNAME_PATTERN = /^[a-z0-9_]+$/;

export type ProfileField = "username" | "name" | "location" | "bio" | "avatar";
export type ProfileError = "usernameLength" | "usernameCharacters" | "usernameTaken" | "tooLong" | "photo";
export type ProfileErrors = Partial<Record<ProfileField, ProfileError>>;

export const normalizeUsername = (value: string) => value.trim().toLowerCase();

export function validateUsername(value: string): ProfileError | null {
  const username = normalizeUsername(value);
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) return "usernameLength";
  return USERNAME_PATTERN.test(username) ? null : "usernameCharacters";
}

/** The name given by the database at sign-up, until its owner picks one. */
export const isGeneratedUsername = (username: string) => /^user_[0-9a-f]{18}$/.test(username);

export function readProfile(form: FormData) {
  const line = (name: string) => String(form.get(name) ?? "").replace(/\s+/g, " ").trim();
  const profile = {
    username: normalizeUsername(String(form.get("username") ?? "")),
    full_name: line("name") || null,
    location: line("location") || null,
    // Forms send line breaks as two characters, which would not match the counter.
    bio: String(form.get("bio") ?? "").replace(/\r\n/g, "\n").trim() || null,
    is_public: form.get("private") !== "on",
  };

  const errors: ProfileErrors = {};
  const username = validateUsername(profile.username);
  if (username) errors.username = username;
  if ((profile.full_name?.length ?? 0) > NAME_MAX_LENGTH) errors.name = "tooLong";
  if ((profile.location?.length ?? 0) > LOCATION_MAX_LENGTH) errors.location = "tooLong";
  if ((profile.bio?.length ?? 0) > BIO_MAX_LENGTH) errors.bio = "tooLong";
  return { profile, errors };
}
