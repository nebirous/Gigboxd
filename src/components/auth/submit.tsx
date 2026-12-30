"use client";

import { useFormStatus } from "react-dom";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";

export function AuthSubmit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  const { t } = useI18n();

  return (
    <Button type="submit" variant="neon" disabled={pending} className="w-full">
      {pending ? t.auth.wait : children}
    </Button>
  );
}
