import Link from "next/link";
import { AuthCard, AuthField, authLink } from "@/components/auth/auth-card";
import { AuthSubmit } from "@/components/auth/submit";
import { authUrl } from "@/lib/auth-messages";
import { getI18n } from "@/lib/i18n/server";
import { toLocalPath } from "@/lib/safe-path";
import { login } from "./actions";

interface LoginPageProps {
  searchParams: Promise<{ error?: string; message?: string; next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { error, message, next } = await searchParams;
  const { t } = await getI18n();
  const nextPath = toLocalPath(next);

  return (
    <AuthCard
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      error={error}
      message={message}
      footer={<>{t.auth.noAccount} <Link href={authUrl("/signup", { next: nextPath })} className={authLink}>{t.auth.signup}</Link></>}
    >
      <form action={login} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />
        <AuthField name="email" type="email" label={t.auth.email} autoComplete="email" placeholder={t.auth.emailPlaceholder} />
        <AuthField name="password" type="password" label={t.auth.password} autoComplete="current-password" />
        <AuthSubmit>{t.auth.login}</AuthSubmit>
        <Link href="/forgot-password" className="block py-2 text-center text-sm text-zinc-400 hover:text-white">{t.auth.forgot}</Link>
      </form>
    </AuthCard>
  );
}
