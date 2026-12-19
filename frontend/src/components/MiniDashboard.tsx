import { useI18n } from "../i18n";
import { Icon, Logo, type Route } from "./ui";

export function MiniDashboard({ setRoute }: { setRoute: (r: Route) => void }) {
  const { t } = useI18n();
  return (
    <div className="dash-preview">
      <aside>
        <Logo />
        <span className="active"><Icon name="home" size={16} /></span>
        <span><Icon name="book" size={16} /></span>
        <span><Icon name="calendar" size={16} /></span>
        <span><Icon name="chart" size={16} /></span>
        <span><Icon name="award" size={16} /></span>
      </aside>
      <div className="mini-main">
        <div className="mini-top">
          <div>
            <small>{t("dash.greeting")}</small>
            <strong>Omar Hassan</strong>
          </div>
          <span className="avatar">OH</span>
        </div>
        <div className="mini-grid">
          <div className="progress-card">
            <span className="eyebrow">{t("nav.Quran progress")}</span>
            <div className="progress-row">
              <div>
                <h3>Surah Al-Mulk</h3>
                <p>Ayah 18 / 30 • {t("quran.juz")} 29</p>
              </div>
              <div className="ring">60%</div>
            </div>
            <div className="bar"><i style={{ width: "60%" }} /></div>
            <button onClick={() => setRoute("register")}>
              {t("home.startToday")} <Icon name="arrow" size={14} />
            </button>
          </div>
          <div className="streak">
            <span>✦</span>
            <b>12</b>
            <small>{t("nav.Achievements")}</small>
          </div>
        </div>
        <div className="session-card">
          <div className="date-badge"><b>18</b><small>OCT</small></div>
          <div>
            <span className="live-dot" />{t("footer.live").toUpperCase()}
            <h4>{t("home.feat2Title")}</h4>
            <p>Sheikh Abdullah • 16:00</p>
          </div>
          <button onClick={() => setRoute("login")}><Icon name="play" size={14} /> {t("quran.play")}</button>
        </div>
      </div>
    </div>
  );
}
