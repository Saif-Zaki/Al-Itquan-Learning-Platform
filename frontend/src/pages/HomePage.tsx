import mascot from "../assets/al-itqan-mascot.png";
import { Footer } from "../components/Footer";
import { MiniDashboard } from "../components/MiniDashboard";
import { Navbar } from "../components/Navbar";
import { Button, Icon, type Route } from "../components/ui";
import { useI18n } from "../i18n";

export function HomePage({ setRoute }: { setRoute: (r: Route) => void }) {
  const { t } = useI18n();
  const features = [
    { num: "01", icon: "book", title: t("home.feat1Title"), desc: t("home.feat1Desc") },
    { num: "02", icon: "play", title: t("home.feat2Title"), desc: t("home.feat2Desc") },
    { num: "03", icon: "chart", title: t("home.feat3Title"), desc: t("home.feat3Desc") },
  ];
  const steps = [
    { n: "01", title: t("home.step1Title"), desc: t("home.step1Desc") },
    { n: "02", title: t("home.step2Title"), desc: t("home.step2Desc") },
    { n: "03", title: t("home.step3Title"), desc: t("home.step3Desc") },
  ];
  const faqs = [
    { q: t("home.faq1Q"), a: t("home.faq1A") },
    { q: t("home.faq2Q"), a: t("home.faq2A") },
    { q: t("home.faq3Q"), a: t("home.faq3A") },
  ];

  return (
    <div className="site-page">
      <Navbar setRoute={setRoute} />
      <section className="hero">
        <div className="hero-copy">
          <div className="pill"><span>✦</span> {t("home.pill")}</div>
          <h1>{t("home.heroTitle1")}<br /><em>{t("home.heroTitle2")}</em></h1>
          <p>{t("home.heroBody")}</p>
          <div className="hero-buttons">
            <Button onClick={() => setRoute("register")}>{t("home.heroCta")} <Icon name="arrow" size={16} /></Button>
            <Button variant="ghost" onClick={() => setRoute("quran")}><Icon name="book" size={16} /> {t("home.heroExplore")}</Button>
          </div>
          <div className="trust">
            <div className="avatar-stack"><i>OA</i><i>MH</i><i>AK</i><i>YN</i></div>
            <span><span className="stars">★★★★★</span><small>{t("home.trust")}</small></span>
          </div>
        </div>
        <div className="hero-art">
          <div className="arch-frame"><img src={mascot} alt="Al-Itqan guide" /></div>
          <div className="floating-note note-one">
            <span className="note-icon"><Icon name="award" size={16} /></span>
            <div><b>{t("home.milestone")}</b><small>{t("home.juzDone")}</small></div>
          </div>
          <div className="floating-note note-two">
            <span className="note-icon"><Icon name="check" size={16} /></span>
            <div><b>{t("home.excellent")}</b><small>{t("home.tajweedScore")}</small></div>
          </div>
        </div>
      </section>

      <div className="brand-strip">
        <span>{t("home.strip1")}</span><i /><span>{t("home.strip2")}</span><i /><span>{t("home.strip3")}</span>
      </div>

      <section className="preview-section" id="programs">
        <div className="section-head">
          <span className="eyebrow">{t("home.previewEyebrow")}</span>
          <h2>{t("home.previewTitle1")}<br />{t("home.previewTitle2")}</h2>
          <p>{t("home.previewBody")}</p>
        </div>
        <MiniDashboard setRoute={setRoute} />
      </section>

      <section className="features">
        {features.map((f) => (
          <article className="feature-card" key={f.num}>
            <span className="feature-num">{f.num}</span>
            <span className="feature-icon"><Icon name={f.icon} size={22} /></span>
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
            <a href="#how" onClick={(e) => { e.preventDefault(); setRoute("register"); }}>
              {t("home.discoverMore")} <Icon name="arrow" size={14} />
            </a>
          </article>
        ))}
      </section>

      <section className="how" id="how">
        <div className="how-art">
          <div className="pattern-window"><img src={mascot} alt="Learning with Al-Itqan" /></div>
          <div className="verse-card">
            <span lang="ar" dir="rtl">وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ</span>
            <small>Surah Al-Qamar • 54:17</small>
            <b>"And We have certainly made the Quran easy for remembrance."</b>
          </div>
        </div>
        <div className="how-copy">
          <span className="eyebrow">{t("home.howEyebrow")}</span>
          <h2>{t("home.howTitle")}</h2>
          {steps.map((s) => (
            <div className="step" key={s.n}>
              <b>{s.n}</b>
              <div><h3>{s.title}</h3><p>{s.desc}</p></div>
            </div>
          ))}
          <Button onClick={() => setRoute("register")}>{t("home.startToday")} <Icon name="arrow" size={16} /></Button>
        </div>
      </section>

      <section className="quran-tease">
        <div>
          <span className="eyebrow">{t("home.quranEyebrow")}</span>
          <h2>{t("home.quranTitle1")}<br />{t("home.quranTitle2")}</h2>
          <p>{t("home.quranBody")}</p>
          <Button variant="cream" onClick={() => setRoute("quran")}>{t("home.openQuran")} <Icon name="arrow" size={16} /></Button>
        </div>
        <div className="quran-page">
          <div className="surah-title">
            <span>١</span>
            <div><b>Al-Fatihah</b><small>The Opening • Meccan • 7 Ayahs</small></div>
            <strong lang="ar" dir="rtl">الفاتحة</strong>
          </div>
          <p className="arabic" lang="ar" dir="rtl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﴿١﴾ الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ ﴿٢﴾</p>
          <p>In the name of Allah, the Entirely Merciful, the Especially Merciful. [All] praise is [due] to Allah, Lord of the worlds.</p>
          <div className="audio-line">
            <button onClick={() => setRoute("quran")} aria-label={t("home.openQuran")}><Icon name="play" size={13} /></button>
            <i />
            <small>Mishary Alafasy</small>
          </div>
        </div>
      </section>

      <section className="stats">
        <div><b>114</b><span>{t("home.stat1")}</span></div>
        <div><b>6,236</b><span>{t("home.stat2")}</span></div>
        <div><b>4</b><span>{t("home.stat3")}</span></div>
        <div><b>∞</b><span>{t("home.stat4")}</span></div>
      </section>

      <section className="faq" id="faq">
        <div>
          <span className="eyebrow">{t("home.faqEyebrow")}</span>
          <h2>{t("home.faqTitle")}</h2>
          <p>{t("home.faqBody")}</p>
        </div>
        <div className="faq-list">
          {faqs.map((faq) => (
            <details key={faq.q}>
              <summary>{faq.q}<span>+</span></summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="final-cta">
        <div className="cta-star">✦</div>
        <span className="eyebrow">{t("home.ctaEyebrow")}</span>
        <h2>{t("home.ctaTitle1")}<br />{t("home.ctaTitle2")}</h2>
        <p>{t("home.ctaBody")}</p>
        <Button variant="cream" onClick={() => setRoute("register")}>{t("home.ctaBtn")} <Icon name="arrow" size={16} /></Button>
      </section>

      <Footer setRoute={setRoute} />
    </div>
  );
}
