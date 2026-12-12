import { useState } from "react";
import { useLogin } from "../lib/api.ts";
import { APP_NAME, OWNER } from "../owner.ts";

export function LoginPage() {
  const login = useLogin();
  const [password, setPassword] = useState("");
  return (
    <div className="wall min-h-dvh flex items-center justify-center p-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate(password);
        }}
        className="w-full max-w-sm rounded-2xl bg-paper border border-line shadow-xl p-8"
      >
        <h1 className="font-serif text-3xl font-semibold">{APP_NAME}</h1>
        <p className="text-muted mt-1 mb-6">Welcome back, {OWNER}. Your bookcase is locked.</p>
        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2"
          />
        </label>
        {login.isError && <p className="text-sm text-accent mt-3">{login.error.message}</p>}
        <button
          disabled={login.isPending || !password}
          className="mt-6 w-full min-h-12 rounded-full bg-accent text-paper font-medium hover:bg-accent-dark disabled:opacity-50 cursor-pointer"
        >
          Open the bookcase
        </button>
      </form>
    </div>
  );
}
