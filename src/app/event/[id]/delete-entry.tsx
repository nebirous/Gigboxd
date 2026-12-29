"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { useI18n } from "@/components/i18n-provider";
import { Button } from "@/components/ui/button";
import { deleteLogEntry } from "./actions";

/** Asks once more on the page itself before removing a memory. */
export function DeleteEntry({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="text-sm text-zinc-400 underline hover:text-red-400">
        {t.event.delete}
      </button>
    );
  }

  return (
    <form action={deleteLogEntry} className="space-y-3 rounded-lg border border-red-500/30 bg-red-500/10 p-3">
      <input type="hidden" name="eventId" value={eventId} />
      <p className="text-sm text-red-200">{t.event.confirmDelete}</p>
      <div className="flex gap-2">
        <Confirm />
        <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(false)}>
          {t.event.cancel}
        </Button>
      </div>
    </form>
  );
}

function Confirm() {
  const { pending } = useFormStatus();
  const { t } = useI18n();

  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending}>
      {pending ? t.event.deleting : t.event.confirm}
    </Button>
  );
}
