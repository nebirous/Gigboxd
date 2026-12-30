import Link from "next/link";
import { AuthCard, AuthField, authLink } from "@/components/auth/auth-card";
import { AuthSubmit } from "@/components/auth/submit";
import { getI18n } from "@/lib/i18n/server";
import { requestPasswordReset } from "./actions";

interface ForgotPasswordPageProps {
  searchParams: Promise<{ error?: string; message?: string }>;
}

export default async function ForgotPasswordPage({ searchParams }: ForgotPasswordPageProps) {
  const { error, message } = await searchParams;
  const { t } = await getI18n();

  return (
    <AuthCard
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
      error={error}
      message={message}
      footer={<Link href="/login" className={authLink}>{t.auth.backToLogin}</Link>}
    >
      <form action={requestPasswordReset} className="space-y-4">
        <AuthField name="email" type="email" label={t.auth.email} autoComplete="email" placeholder={t.auth.emailPlaceholder} />
        <AuthSubmit>{t.auth.sendLink}</AuthSubmit>
      </form>
    </AuthCard>
  );
}
