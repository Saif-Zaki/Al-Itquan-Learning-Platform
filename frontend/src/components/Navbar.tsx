import { useState } from "react";
import { useI18n } from "../i18n";
import { Button, Icon, Logo, type Route } from "./ui";

export function Navbar({ setRoute }: { setRoute: (r: Route) => void }) {
  const { arabic, setArabic, t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <header className="navbar">
      <Logo />
      <nav className={open ? "nav-center open" : "nav-center"}>
        <button onClick={() => { setOpen(false); setRoute("home"); }}>{t("nav.home")}</button>
        <a href="#programs" onClick={() => setOpen(false)}>{t("nav.programs")}</a>
        <a href="#how" onClick={() => setOpen(false)}>{t("nav.how")}</a>
        <button onClick={() => { setOpen(false); setRoute("quran"); }}>{t("nav.quran")}</button>
        <a href="#faq" onClick={() => setOpen(false)}>{t("nav.about")}</a>
      </nav>
      <div className="nav-actions">
        <button className="lang" onClick={() => setArabic(!arabic)} aria-label="Toggle language">
          {arabic ? "EN" : "العربية"}
        </button>
        <button className="login-link" onClick={() => setRoute("login")}>{t("nav.login")}</button>
        <Button onClick={() => setRoute("register")}>{t("nav.getStarted")}</Button>
        <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu">
          <Icon name={open ? "close" : "menu"} />
        </button>
      </div>
    </header>
  );
}
