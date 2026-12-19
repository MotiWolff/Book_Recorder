import { useState } from "react";
import { useLogin } from "../lib/api.ts";
import { APP_NAME, OWNER } from "../owner.ts";

export function LoginPage() {
  const login = useLogin();
  const [password, setPassword] = useState("");
  return (
    <div className="bg-paper text-ink min-h-dvh flex items-center justify-center p-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate(password);
        }}
        className="w-full max-w-sm rounded-2xl bg-paper border-2 border-ink shadow-[0_4px_0_var(--fg)] p-8"
      >
        <h1 className="font-hand text-[2.6rem] leading-tight"><span className="hl">{APP_NAME}</span></h1>
        <p className="text-muted mt-3 mb-6">שלום {OWNER}, הספרייה נעולה.</p>
        <label className="block text-sm font-medium">
          סיסמה
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border-2 border-ink bg-paper px-3 py-2"
          />
        </label>
        {login.isError && <p className="text-sm text-pink mt-3">{login.error.message}</p>}
        <button
          disabled={login.isPending || !password}
          className="mt-6 w-full min-h-12 rounded-full bg-hi text-[#161616] border-2 border-[#161616] font-medium shadow-[0_3px_0_#161616] disabled:opacity-50 cursor-pointer"
        >
          כניסה לספרייה
        </button>
      </form>
    </div>
  );
}
