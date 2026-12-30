import Link from "next/link";
import { AuthCard, AuthField, authLink } from "@/components/auth/auth-card";
import { AuthSubmit } from "@/components/auth/submit";
import { getI18n } from "@/lib/i18n/server";
import { resetPassword } from "./actions";

interface ResetPasswordPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { error } = await searchParams;
  const { t } = await getI18n();

  return (
    <AuthCard
      title={t.auth.resetTitle}
      error={error}
      footer={<Link href="/forgot-password" className={authLink}>{t.auth.newLink}</Link>}
    >
      <form action={resetPassword} className="space-y-4">
        <AuthField name="password" type="password" label={t.auth.newPassword} hint={t.auth.passwordHint} autoComplete="new-password" minLength={8} />
        <AuthField name="passwordConfirmation" type="password" label={t.auth.confirmPassword} autoComplete="new-password" minLength={8} />
        <AuthSubmit>{t.auth.updatePassword}</AuthSubmit>
      </form>
    </AuthCard>
  );
}
