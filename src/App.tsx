import { BrowserRouter, NavLink, Route, Routes } from "react-router";
import { BarChart3, LibraryBig, LogOut, Plus } from "lucide-react";
import { useLogout, useMe } from "./lib/api.ts";
import { OWNER } from "./owner.ts";
import { ShelfPage } from "./pages/ShelfPage.tsx";
import { AddPage } from "./pages/AddPage.tsx";
import { StatsPage } from "./pages/StatsPage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { ThemeToggle } from "./components/ThemeToggle.tsx";

const TABS = [
  { to: "/", label: "הספרייה", icon: LibraryBig },
  { to: "/add", label: "הוספת ספר", icon: Plus },
  { to: "/stats", label: "סטטיסטיקה", icon: BarChart3 },
];

const PAGE_NAMES: Record<string, string> = { "/add": "הוספת ספר", "/stats": "סטטיסטיקה" };

export function App() {
  const me = useMe();
  const logout = useLogout();
  if (me.isLoading) return null;
  if (me.data && me.data.authRequired && !me.data.authenticated) return <LoginPage />;

  const logoutButton = me.data?.authRequired && (
    <button
      onClick={() => logout.mutate()}
      className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-soft cursor-pointer"
      aria-label="יציאה"
      title="יציאה"
    >
      <LogOut className="w-5 h-5 -scale-x-100" />
    </button>
  );

  return (
    <BrowserRouter>
      <div className="min-h-dvh bg-paper text-ink">
        <header className="pt-[env(safe-area-inset-top)]">
          <div className="max-w-6xl mx-auto pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:px-8 pt-5 sm:pt-8 flex items-center justify-between gap-4">
            <Crumbs />
            <div className="flex items-center gap-2 sm:gap-5">
              <nav className="hidden sm:flex items-center gap-5 font-hand text-2xl">
                {TABS.slice(1).map(({ to, label }) => (
                  <NavLink key={to} to={to} className={({ isActive }) => (isActive ? "hl" : "hover:underline underline-offset-4")}>
                    {label}
                  </NavLink>
                ))}
              </nav>
              <ThemeToggle />
              {logoutButton}
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))] sm:px-8 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-14">
          <Routes>
            <Route path="/" element={<ShelfPage />} />
            <Route path="/add" element={<AddPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="*" element={<ShelfPage />} />
          </Routes>
        </main>

        {/* iPhone: a tab bar at the bottom, within thumb reach */}
        <nav
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-ink bg-paper/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
          aria-label="ניווט"
        >
          <div className="grid grid-cols-3">
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === "/"} className="flex flex-col items-center justify-center gap-0.5 h-15 text-[11px] font-medium">
                {({ isActive }) => (
                  <>
                    <span className={`w-12 h-7 rounded-full flex items-center justify-center ${isActive ? "bg-hi text-[#161616] border-2 border-ink" : ""}`}>
                      <Icon className="w-5 h-5" strokeWidth={2} />
                    </span>
                    <span className={isActive ? "" : "text-muted"}>{label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </BrowserRouter>
  );
}

/** "מוטי / הספרייה" */
function Crumbs() {
  return (
    <div className="font-hand text-[1.7rem] sm:text-3xl leading-none flex items-baseline gap-2 min-w-0">
      <NavLink to="/" className="hl whitespace-nowrap">{OWNER}</NavLink>
      <span className="text-muted">/</span>
      <Routes>
        <Route path="/add" element={<span className="truncate">{PAGE_NAMES["/add"]}</span>} />
        <Route path="/stats" element={<span className="truncate">{PAGE_NAMES["/stats"]}</span>} />
        <Route path="*" element={<span>הספרייה</span>} />
      </Routes>
    </div>
  );
}
