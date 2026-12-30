import Link from "next/link";
import { AuthCard, authLink } from "@/components/auth/auth-card";
import { getI18n } from "@/lib/i18n/server";

export default async function ErrorPage() {
  const { t } = await getI18n();

  return (
    <AuthCard
      title={t.auth.failedTitle}
      error="generic"
      footer={<Link href="/login" className={authLink}>{t.auth.backToLogin}</Link>}
    />
  );
}
