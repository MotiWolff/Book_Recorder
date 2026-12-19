import { useState } from "react";
import { Moon, Sun } from "lucide-react";

/** Light / dark switch, remembered on this device. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? "light");
  const choose = (t: string) => {
    setTheme(t);
    document.documentElement.dataset.theme = t;
    try {
      localStorage.setItem("theme", t);
    } catch {
      /* private mode */
    }
  };
  const btn = (t: string, Icon: typeof Sun, label: string) => (
    <button
      type="button"
      onClick={() => choose(t)}
      aria-pressed={theme === t}
      aria-label={label}
      className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
        theme === t ? "bg-hi text-[#161616]" : "text-muted"
      }`}
    >
      <Icon className="w-[18px] h-[18px]" />
    </button>
  );
  return (
    <div className="outlined pop rounded-full p-0.5 flex gap-0.5 bg-paper" role="group" aria-label="ערכת צבעים">
      {btn("light", Sun, "בהיר")}
      {btn("dark", Moon, "כהה")}
    </div>
  );
}
