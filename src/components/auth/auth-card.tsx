import { errorText, messageText } from "@/lib/auth-messages";
import { getI18n } from "@/lib/i18n/server";

interface AuthCardProps {
  title: string;
  subtitle?: string;
  error?: string;
  message?: string;
  footer?: React.ReactNode;
  children?: React.ReactNode;
}

export const authLink = "font-semibold text-accent hover:text-white";

export async function AuthCard({ title, subtitle, error, message, footer, children }: AuthCardProps) {
  const { t } = await getI18n();
  const errorMessage = errorText(t, error);
  const notice = messageText(t, message);

  return (
    <main className="flex min-h-[calc(100dvh-4rem)] items-start justify-center px-4 py-10 sm:items-center">
      <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-zinc-900 p-6">
        <h1 className="font-display text-2xl font-semibold text-white">{title}</h1>
        {subtitle && <p className="mt-2 text-zinc-400">{subtitle}</p>}

        {errorMessage && (
          <p role="alert" className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {errorMessage}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-5 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200">
            {notice}
          </p>
        )}

        {children && <div className="mt-6">{children}</div>}
        {footer && <p className="mt-6 border-t border-zinc-800 pt-5 text-center text-sm text-zinc-400">{footer}</p>}
      </div>
    </main>
  );
}

interface AuthFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  hint?: string;
}

/** 16 px text, or iPhones zoom the page in when the field is tapped. */
export function AuthField({ name, label, hint, ...input }: AuthFieldProps) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-semibold text-zinc-300">{label}</label>
      <input
        id={name}
        name={name}
        required
        aria-describedby={hint && `${name}-hint`}
        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-base text-white placeholder:text-zinc-500 focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        {...input}
      />
      {hint && <p id={`${name}-hint`} className="mt-1 text-sm text-zinc-400">{hint}</p>}
    </div>
  );
}
