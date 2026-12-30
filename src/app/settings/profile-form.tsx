"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/i18n-provider";
import { Avatar } from "@/components/profile/avatar";
import { Button } from "@/components/ui/button";
import {
  BIO_MAX_LENGTH, isGeneratedUsername, LOCATION_MAX_LENGTH, NAME_MAX_LENGTH, USERNAME_MAX_LENGTH,
  type ProfileErrors, type ProfileField,
} from "@/lib/profile-validation";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { saveProfile } from "./actions";

interface ProfileFormProps {
  profile: {
    username: string;
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
    location: string | null;
    is_public: boolean;
  };
}

const AVATAR_SIDE = 512;
const inputClass =
  "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent aria-invalid:border-red-400";

export function ProfileForm({ profile }: ProfileFormProps) {
  const { t } = useI18n();
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState(isGeneratedUsername(profile.username) ? "" : profile.username.toLowerCase());
  const [bio, setBio] = useState(profile.bio ?? "");
  // undefined keeps the saved picture, null removes it.
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null | undefined>(undefined);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [failed, setFailed] = useState(false);
  const [isPending, startTransition] = useTransition();

  const preview = photo === undefined ? profile.avatar_url : photo?.url ?? null;
  const previewUrl = photo?.url;
  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  async function pickPhoto(picked: File) {
    try {
      const blob = await shrinkPhoto(picked, AVATAR_SIDE, true);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
      setErrors((current) => ({ ...current, avatar: undefined }));
    } catch {
      setErrors((current) => ({ ...current, avatar: "photo" }));
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isPending) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    if (photo) data.set("avatar", photo.blob, "avatar.jpg");
    if (photo === null) data.set("removeAvatar", "true");
    setErrors({});
    setFailed(false);

    startTransition(async () => {
      const result = await saveProfile(data).catch(() => ({ ok: false as const, errors: undefined }));
      if (result.ok) {
        router.push("/profile");
        return;
      }
      setErrors(result.errors ?? {});
      setFailed(!result.errors);
      const first = Object.keys(result.errors ?? {})[0];
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    });
  }

  const errorText = (field: ProfileField) => {
    const code = errors[field];
    return code && t.settings.errors[code];
  };
  const described = (field: ProfileField, hint?: boolean) => ({
    id: field,
    name: field,
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": [hint && `${field}-hint`, errors[field] && `${field}-error`].filter(Boolean).join(" ") || undefined,
  });

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <div className="flex items-center gap-5">
          <Avatar url={preview} />
          <div className="flex flex-wrap gap-2">
            <input
              ref={file}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = ""; // The same photo can be tried again.
                if (picked) void pickPhoto(picked);
              }}
            />
            <Button type="button" variant="secondary" onClick={() => file.current?.click()}>
              {preview ? t.settings.changePhoto : t.settings.addPhoto}
            </Button>
            {preview && <Button type="button" variant="ghost" onClick={() => setPhoto(null)}>{t.settings.removePhoto}</Button>}
          </div>
        </div>
        <FieldError field="avatar" text={errorText("avatar")} />
      </div>

      <div>
        <Label field="username">{t.settings.username}</Label>
        <input
          {...described("username", true)}
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          maxLength={USERNAME_MAX_LENGTH}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className={inputClass}
        />
        <p id="username-hint" className="mt-1 text-sm text-zinc-400">{t.settings.usernameHint}</p>
        <FieldError field="username" text={errorText("username")} />
      </div>

      <div>
        <Label field="name">{t.settings.name}</Label>
        <input {...described("name")} defaultValue={profile.full_name ?? ""} maxLength={NAME_MAX_LENGTH} autoComplete="name" className={inputClass} />
        <FieldError field="name" text={errorText("name")} />
      </div>

      <div>
        <Label field="location">{t.settings.location}</Label>
        <input {...described("location")} defaultValue={profile.location ?? ""} maxLength={LOCATION_MAX_LENGTH} className={inputClass} />
        <FieldError field="location" text={errorText("location")} />
      </div>

      <div>
        <Label field="bio">{t.settings.bio}</Label>
        <textarea {...described("bio", true)} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={BIO_MAX_LENGTH} rows={3} className={`${inputClass} resize-y`} />
        <p id="bio-hint" className="mt-1 text-sm text-zinc-400">
          {t.settings.left.replace("{n}", String(BIO_MAX_LENGTH - bio.length))}
        </p>
        <FieldError field="bio" text={errorText("bio")} />
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-zinc-800 p-4">
        <input type="checkbox" name="private" defaultChecked={!profile.is_public} aria-describedby="private-hint" className="mt-1 h-5 w-5 shrink-0 accent-accent" />
        <span>
          <span className="block font-semibold text-white">{t.settings.private}</span>
          <span id="private-hint" className="block text-sm text-zinc-400">{t.settings.privateHint}</span>
        </span>
      </label>

      {failed && <p role="alert" className="text-sm text-red-300">{t.settings.saveError}</p>}

      <div className="flex items-center gap-4">
        <Button type="submit" variant="neon" disabled={isPending} className="flex-1 sm:flex-none sm:px-10">
          {isPending ? t.log.saving : t.log.save}
        </Button>
        <Link href="/profile" className="px-2 py-2 text-sm text-zinc-400 hover:text-white">{t.event.cancel}</Link>
      </div>
    </form>
  );
}

function Label({ field, children }: { field: ProfileField; children: React.ReactNode }) {
  return <label htmlFor={field} className="mb-1.5 block text-sm font-semibold text-zinc-300">{children}</label>;
}

function FieldError({ field, text }: { field: ProfileField; text?: string }) {
  return text ? <p id={`${field}-error`} role="alert" className="mt-1 text-sm text-red-300">{text}</p> : null;
}
