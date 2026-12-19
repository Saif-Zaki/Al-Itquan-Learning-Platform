import { useI18n } from "../i18n";
import { Logo, type Route } from "./ui";

export function Footer({ setRoute }: { setRoute: (r: Route) => void }) {
  const { t } = useI18n();
  return (
    <footer>
      <div>
        <Logo light />
        <p>{t("footer.tagline")}</p>
      </div>
      <div>
        <b>{t("footer.platform")}</b>
        <button onClick={() => setRoute("quran")}>{t("home.quranEyebrow")}</button>
        <button onClick={() => setRoute("login")}>{t("nav.login")}</button>
        <button onClick={() => setRoute("register")}>{t("home.ctaBtn")}</button>
      </div>
      <div>
        <b>{t("footer.learning")}</b>
        <a href="#programs">{t("footer.courses")}</a>
        <a href="#how">{t("footer.live")}</a>
        <a href="#programs">{t("footer.progress")}</a>
      </div>
      <div>
        <b>{t("footer.contact")}</b>
        <a href="mailto:support@alitqan.academy">support@alitqan.academy</a>
        <a href="tel:+201002345678">+20 100 234 5678</a>
      </div>
      <div className="footer-bottom">
        <span>{t("footer.rights")}</span>
        <span>{t("footer.built")}</span>
      </div>
    </footer>
  );
}
