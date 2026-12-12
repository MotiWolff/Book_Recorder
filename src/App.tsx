import { BrowserRouter, NavLink, Route, Routes } from "react-router";
import { BarChart3, LibraryBig, LogOut, Plus } from "lucide-react";
import { useLogout, useMe } from "./lib/api.ts";
import { APP_NAME } from "./owner.ts";
import { ShelfPage } from "./pages/ShelfPage.tsx";
import { AddPage } from "./pages/AddPage.tsx";
import { StatsPage } from "./pages/StatsPage.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";

const TABS = [
  { to: "/", label: "Shelf", icon: LibraryBig },
  { to: "/add", label: "Add book", icon: Plus },
  { to: "/stats", label: "Stats", icon: BarChart3 },
];

export function App() {
  const me = useMe();
  const logout = useLogout();
  if (me.isLoading) return null;
  if (me.data && me.data.authRequired && !me.data.authenticated) return <LoginPage />;

  const logoutButton = me.data?.authRequired && (
    <button
      onClick={() => logout.mutate()}
      className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full hover:bg-line/60 cursor-pointer"
      aria-label="Log out"
      title="Log out"
    >
      <LogOut className="w-5 h-5" />
    </button>
  );

  return (
    <BrowserRouter>
      <div className="wall min-h-dvh">
        <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md pt-[env(safe-area-inset-top)]">
          <div className="max-w-6xl mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
            <NavLink to="/" className="font-serif text-xl sm:text-2xl font-semibold tracking-tight">{APP_NAME}</NavLink>
            {/* Larger screens: tabs in the header */}
            <nav className="hidden sm:flex items-center gap-1">
              {TABS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium ${isActive ? "bg-ink text-paper" : "hover:bg-line/60"}`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </NavLink>
              ))}
              {logoutButton}
            </nav>
            <div className="sm:hidden">{logoutButton}</div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 pt-5 sm:pt-8 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:pb-10">
          <Routes>
            <Route path="/" element={<ShelfPage />} />
            <Route path="/add" element={<AddPage />} />
            <Route path="/stats" element={<StatsPage />} />
            <Route path="*" element={<ShelfPage />} />
          </Routes>
        </main>

        {/* iPhone: a tab bar at the bottom, within thumb reach */}
        <nav
          className="sm:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line/80 bg-paper/90 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
          aria-label="Main"
        >
          <div className="grid grid-cols-3">
            {TABS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 h-14 text-[11px] font-medium ${isActive ? "text-accent" : "text-muted"}`
                }
              >
                <Icon className="w-6 h-6" strokeWidth={1.8} />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </BrowserRouter>
  );
}
