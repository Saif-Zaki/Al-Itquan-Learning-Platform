import { useEffect, useMemo, useState } from "react";
import { auth, tokenStore, type User } from "./api";
import { Dashboard } from "./components/dashboard/Dashboard";
import type { Route } from "./components/ui";
import { I18nContext, createTranslator, type Lang } from "./i18n";
import { AuthPage } from "./pages/AuthPage";
import { HomePage } from "./pages/HomePage";
import { QuranPage } from "./pages/QuranPage";

const LANG_KEY = "alitqan.lang";

export default function App() {
  const [route, setRouteState] = useState<Route>((location.hash.slice(1) || "home") as Route);
  const [arabic, setArabicState] = useState(() => localStorage.getItem(LANG_KEY) === "ar");
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(Boolean(tokenStore.get()));
  const [resetToken, setResetToken] = useState("");

  const setArabic = (v: boolean) => {
    setArabicState(v);
    try { localStorage.setItem(LANG_KEY, v ? "ar" : "en"); } catch {}
  };

  const lang: Lang = arabic ? "ar" : "en";
  const i18n = useMemo(() => ({ lang, arabic, setArabic, t: createTranslator(lang) }), [lang, arabic]);

  const setRoute = (r: Route) => {
    location.hash = r;
    setRouteState(r);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    const fn = () => setRouteState((location.hash.slice(1) || "home") as Route);
    addEventListener("hashchange", fn);
    return () => removeEventListener("hashchange", fn);
  }, []);

  useEffect(() => {
    document.documentElement.dir = arabic ? "rtl" : "ltr";
    document.documentElement.lang = arabic ? "ar" : "en";
  }, [arabic]);

  // Restore session; a password-reset email link opens /reset-password?token=...
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (location.pathname === "/reset-password" && params.get("token")) {
      setResetToken(params.get("token")!);
      history.replaceState(null, "", "/#reset");
      setRouteState("reset");
    }
    if (tokenStore.get()) {
      auth.me().then(setUser).catch(() => tokenStore.clear()).finally(() => setBooting(false));
    }
    const out = () => {
      setUser(null);
      setRoute("login");
    };
    addEventListener("alitqan:logout", out);
    return () => removeEventListener("alitqan:logout", out);
  }, []);

  const onAuthed = (u: User) => {
    setUser(u);
    setRoute("dashboard");
  };
  const logout = () => {
    tokenStore.clear();
    setUser(null);
    setRoute("home");
  };

  let view: React.ReactNode;
  if (booting) {
    view = <div className="boot">{i18n.t("nav.loading")}</div>;
  } else if (route === "dashboard") {
    view = user ? (
      <Dashboard user={user} setRoute={setRoute} onLogout={logout} onUserUpdated={setUser} />
    ) : (
      <AuthPage mode="login" setRoute={setRoute} onAuthed={onAuthed} resetToken={resetToken} setResetToken={setResetToken} />
    );
  } else if (route === "quran") {
    view = <QuranPage setRoute={setRoute} />;
  } else if (["login", "register"].includes(route) && user) {
    view = <Dashboard user={user} setRoute={setRoute} onLogout={logout} onUserUpdated={setUser} />;
  } else if (["login", "register", "forgot", "reset"].includes(route)) {
    view = (
      <AuthPage
        mode={route as "login" | "register" | "forgot" | "reset"}
        setRoute={setRoute}
        onAuthed={onAuthed}
        resetToken={resetToken}
        setResetToken={setResetToken}
      />
    );
  } else {
    view = <HomePage setRoute={setRoute} />;
  }

  return <I18nContext.Provider value={i18n}>{view}</I18nContext.Provider>;
}
