import Link from "next/link";
import { signup } from "@/app/login/actions";
import { AuthCard, AuthField, authLink } from "@/components/auth/auth-card";
import { AuthSubmit } from "@/components/auth/submit";
import { authUrl } from "@/lib/auth-messages";
import { getI18n } from "@/lib/i18n/server";
import { toLocalPath } from "@/lib/safe-path";

interface SignupPageProps {
  searchParams: Promise<{ error?: string; next?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { error, next } = await searchParams;
  const { t } = await getI18n();
  const nextPath = toLocalPath(next);

  return (
    <AuthCard
      title={t.auth.signupTitle}
      subtitle={t.auth.signupSubtitle}
      error={error}
      footer={<>{t.auth.haveAccount} <Link href={authUrl("/login", { next: nextPath })} className={authLink}>{t.auth.login}</Link></>}
    >
      <form action={signup} className="space-y-4">
        <input type="hidden" name="next" value={nextPath} />
        <AuthField name="email" type="email" label={t.auth.email} autoComplete="email" placeholder={t.auth.emailPlaceholder} />
        <AuthField name="password" type="password" label={t.auth.password} hint={t.auth.passwordHint} autoComplete="new-password" minLength={8} />
        <AuthField name="passwordConfirmation" type="password" label={t.auth.confirmPassword} autoComplete="new-password" minLength={8} />
        <AuthSubmit>{t.auth.signup}</AuthSubmit>
      </form>
    </AuthCard>
  );
}
