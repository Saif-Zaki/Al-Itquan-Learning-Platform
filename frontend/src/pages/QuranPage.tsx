import { useEffect, useMemo, useRef, useState } from "react";
import { quranApi, type QuranAyah, type QuranJuzReading, type QuranReading, type QuranSearchMatch, type QuranSurah } from "../api";
import { Navbar } from "../components/Navbar";
import { Icon, type Route } from "../components/ui";
import {
  BISMILLAH,
  DEFAULT_RECITERS,
  DEFAULT_TAFSIRS,
  DEFAULT_TRANSLATIONS,
  JUZ_START_LABELS,
  LOCAL_SURAHS,
  toArabicDigits,
} from "../data/surahs";
import { useI18n } from "../i18n";

const BOOKMARKS_KEY = "alitqan.quran.bookmarks.v2";
const LAST_READ_KEY = "alitqan.quran.lastRead";
const CLOUD_BASE = "https://api.alquran.cloud/v1";

type SavedBookmark = {
  number: number; // global ayah number
  surahNumber: number;
  surahName: string;
  arabicName: string;
  numberInSurah: number;
  snippet: string;
};

type LastRead = { surahNumber: number; surahName: string; arabicName: string; ayahNumber: number };

function loadBookmarks(): SavedBookmark[] {
  try {
    const raw = JSON.parse(localStorage.getItem(BOOKMARKS_KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((b) => b && Number.isInteger(b.surahNumber) && Number.isInteger(b.numberInSurah));
  } catch {
    return [];
  }
}

function loadLastRead(): LastRead | null {
  try {
    const raw = JSON.parse(localStorage.getItem(LAST_READ_KEY) ?? "null");
    if (raw && Number.isInteger(raw.surahNumber) && raw.surahNumber >= 1 && raw.surahNumber <= 114) return raw;
    return null;
  } catch {
    return null;
  }
}

function stripLeadingBismillah(text: string, surahNumber: number, numberInSurah: number): string {
  if (surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) return text;
  const cleaned = text.replace(/^بِسۡ?مِ ٱللَّهِ ٱلرَّحۡ?مَٰنِ ٱلرَّحِيمِ\s*/u, "").trim();
  return cleaned || text;
}

async function fetchSurahDirect(
  number: number,
  reciter: string,
  translation: string,
  tafsir: string,
): Promise<QuranReading> {
  const res = await fetch(`${CLOUD_BASE}/surah/${number}/editions/quran-uthmani,${translation},${reciter},${tafsir}`);
  if (!res.ok) throw new Error("Could not load Surah from AlQuran Cloud.");
  const json = await res.json();
  const data = json?.data;
  if (!Array.isArray(data) || data.length < 4) throw new Error("Incomplete Surah response.");
  const [ar, tr, rec, taf] = data;
  return {
    number: ar.number,
    name: ar.name,
    englishName: ar.englishName,
    englishNameTranslation: ar.englishNameTranslation,
    revelationType: ar.revelationType,
    numberOfAyahs: ar.numberOfAyahs,
    reciter,
    translationEdition: translation,
    tafsirEdition: tafsir,
    ayahs: ar.ayahs.map((a: any, i: number) => ({
      number: a.number,
      numberInSurah: a.numberInSurah,
      juz: a.juz,
      page: a.page,
      hizbQuarter: a.hizbQuarter,
      sajda: Boolean(a.sajda),
      arabic: a.text,
      translation: tr.ayahs[i]?.text ?? "",
      audioUrl: rec.ayahs[i]?.audio ?? "",
      tafsir: taf.ayahs[i]?.text ?? "",
    })),
  };
}

async function fetchJuzDirect(number: number, translation: string): Promise<QuranJuzReading> {
  const [arRes, trRes] = await Promise.all([
    fetch(`${CLOUD_BASE}/juz/${number}/quran-uthmani`),
    fetch(`${CLOUD_BASE}/juz/${number}/${translation}`).catch(() => null),
  ]);
  if (!arRes.ok) throw new Error("Could not load Juz from AlQuran Cloud.");
  const arJson = await arRes.json();
  const trJson = trRes?.ok ? await trRes.json() : null;
  const trMap = new Map<number, string>((trJson?.data?.ayahs ?? []).map((a: any) => [a.number, a.text]));
  return {
    number,
    ayahs: (arJson?.data?.ayahs ?? []).map((a: any) => ({
      number: a.number,
      numberInSurah: a.numberInSurah,
      juz: a.juz,
      page: a.page,
      arabic: a.text,
      translation: trMap.get(a.number) ?? "",
      audioUrl: "",
      tafsir: "",
      surah: {
        number: a.surah.number,
        name: a.surah.name,
        englishName: a.surah.englishName,
        englishNameTranslation: a.surah.englishNameTranslation,
      },
    })),
  };
}

async function searchDirect(query: string): Promise<{ count: number; matches: QuranSearchMatch[] }> {
  const isArabic = /[\u0600-\u06ff]/u.test(query);
  const edition = isArabic ? "quran-uthmani" : "en.sahih";
  const res = await fetch(`${CLOUD_BASE}/search/${encodeURIComponent(query)}/all/${edition}`);
  if (!res.ok) throw new Error("Search failed.");
  const json = await res.json();
  const matches = json?.data?.matches ?? [];
  return {
    count: Number(json?.data?.count) || matches.length,
    matches: matches.slice(0, 100).map((m: any) => ({
      number: m.number,
      numberInSurah: m.numberInSurah,
      text: m.text,
      surah: {
        number: m.surah.number,
        englishName: m.surah.englishName,
        englishNameTranslation: m.surah.englishNameTranslation,
      },
    })),
  };
}

export function QuranPage({ setRoute }: { setRoute: (r: Route) => void }) {
  const { arabic, t } = useI18n();
  const [surahs, setSurahs] = useState<QuranSurah[]>(LOCAL_SURAHS);
  const [sideTab, setSideTab] = useState<"surahs" | "juz" | "bookmarks">("surahs");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [readMode, setReadMode] = useState<"surah" | "juz">("surah");
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedJuz, setSelectedJuz] = useState(1);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [revFilter, setRevFilter] = useState<"ALL" | "Meccan" | "Medinan">("ALL");
  const [order, setOrder] = useState<"ASC" | "DESC">("ASC");

  const [viewMode, setViewMode] = useState<"study" | "mushaf">("study");
  const [showTranslation, setShowTranslation] = useState(true);
  const [showTafsir, setShowTafsir] = useState(false);
  const [fontSize, setFontSize] = useState(29);
  const [reciter, setReciter] = useState(DEFAULT_RECITERS[0].id);
  const [translationEd, setTranslationEd] = useState(DEFAULT_TRANSLATIONS[0].id);
  const [tafsirEd, setTafsirEd] = useState(DEFAULT_TAFSIRS[0].id);
  const [jumpInput, setJumpInput] = useState("");

  const [reading, setReading] = useState<QuranReading | null>(null);
  const [juzReading, setJuzReading] = useState<QuranJuzReading | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [directFallback, setDirectFallback] = useState(false);

  const [searchResults, setSearchResults] = useState<{ count: number; matches: QuranSearchMatch[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [highlightAyah, setHighlightAyah] = useState<number | null>(null);
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(loadBookmarks);
  const [lastRead, setLastRead] = useState<LastRead | null>(loadLastRead);
  const [toast, setToast] = useState("");

  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioError, setAudioError] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readingRef = useRef<QuranReading | null>(null);
  const autoAdvanceRef = useRef(autoAdvance);
  const rateRef = useRef(playbackRate);

  useEffect(() => { readingRef.current = reading; }, [reading]);
  useEffect(() => { autoAdvanceRef.current = autoAdvance; }, [autoAdvance]);
  useEffect(() => {
    rateRef.current = playbackRate;
    if (audioRef.current) audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2400);
  };

  // Optionally refresh metadata from backend (keeps offline LOCAL_SURAHS immediately visible)
  useEffect(() => {
    quranApi.surahs().then((data) => {
      if (Array.isArray(data) && data.length === 114 && data[0].arabicName) setSurahs(data);
    }).catch(() => {});
  }, []);

  // Debounce search
  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(id);
  }, [search]);

  // Load active Surah
  useEffect(() => {
    if (readMode !== "surah") return;
    let alive = true;
    setLoading(true);
    setLoadError("");
    stopAudio();

    (async () => {
      try {
        const data = await quranApi.surah(selectedSurah, { reciter, translation: translationEd, tafsir: tafsirEd });
        if (!alive) return;
        setReading(data);
        setDirectFallback(false);
        const lr: LastRead = { surahNumber: data.number, surahName: data.englishName, arabicName: data.name, ayahNumber: 1 };
        setLastRead(lr);
        try { localStorage.setItem(LAST_READ_KEY, JSON.stringify(lr)); } catch {}
      } catch {
        try {
          const data = await fetchSurahDirect(selectedSurah, reciter, translationEd, tafsirEd);
          if (!alive) return;
          setReading(data);
          setDirectFallback(true);
          const lr: LastRead = { surahNumber: data.number, surahName: data.englishName, arabicName: data.name, ayahNumber: 1 };
          setLastRead(lr);
          try { localStorage.setItem(LAST_READ_KEY, JSON.stringify(lr)); } catch {}
        } catch (err) {
          if (!alive) return;
          setLoadError(err instanceof Error ? err.message : "Could not load Surah.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [readMode, selectedSurah, reciter, translationEd, tafsirEd]);

  // Load active Juz
  useEffect(() => {
    if (readMode !== "juz") return;
    let alive = true;
    setLoading(true);
    setLoadError("");
    stopAudio();

    (async () => {
      try {
        const data = await quranApi.juz(selectedJuz, { translation: translationEd });
        if (!alive) return;
        setJuzReading(data);
        setDirectFallback(false);
      } catch {
        try {
          const data = await fetchJuzDirect(selectedJuz, translationEd);
          if (!alive) return;
          setJuzReading(data);
          setDirectFallback(true);
        } catch (err) {
          if (!alive) return;
          setLoadError(err instanceof Error ? err.message : "Could not load Juz.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();

    return () => { alive = false; };
  }, [readMode, selectedJuz, translationEd]);

  // Verse search
  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 2) {
      setSearchResults(null);
      setSearchError("");
      return;
    }
    let alive = true;
    setSearching(true);
    setSearchError("");
    quranApi.search(debouncedSearch)
      .then((res) => { if (alive) setSearchResults(res); })
      .catch(() =>
        searchDirect(debouncedSearch)
          .then((res) => { if (alive) setSearchResults(res); })
          .catch((err) => { if (alive) setSearchError(err instanceof Error ? err.message : "Search failed."); }),
      )
      .finally(() => { if (alive) setSearching(false); });
    return () => { alive = false; };
  }, [debouncedSearch]);

  // Scroll to highlighted ayah
  useEffect(() => {
    if (!highlightAyah || !reading || reading.number !== selectedSurah || loading) return;
    const el = document.getElementById(`ayah-${highlightAyah}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      const timer = window.setTimeout(() => setHighlightAyah(null), 2600);
      return () => window.clearTimeout(timer);
    }
  }, [highlightAyah, reading, selectedSurah, loading, viewMode]);

  useEffect(() => () => stopAudio(), []);

  function stopAudio() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    setPlayingAyah(null);
    setIsPaused(false);
    setAudioError("");
  }

  function playAyah(ayah: QuranAyah) {
    if (!ayah.audioUrl) {
      setAudioError("Audio is unavailable for this ayah.");
      return;
    }
    if (playingAyah === ayah.numberInSurah && audioRef.current) {
      if (isPaused) {
        audioRef.current.play().then(() => setIsPaused(false)).catch(() => {});
      } else {
        audioRef.current.pause();
        setIsPaused(true);
      }
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setAudioError("");
    const audio = new Audio(ayah.audioUrl);
    audio.playbackRate = rateRef.current;
    audioRef.current = audio;
    setPlayingAyah(ayah.numberInSurah);
    setIsPaused(false);
    document.getElementById(`ayah-${ayah.numberInSurah}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });

    audio.onended = () => {
      const currentReading = readingRef.current;
      if (autoAdvanceRef.current && currentReading) {
        const nextIdx = currentReading.ayahs.findIndex((a) => a.numberInSurah === ayah.numberInSurah) + 1;
        if (nextIdx > 0 && nextIdx < currentReading.ayahs.length) {
          playAyah(currentReading.ayahs[nextIdx]);
          return;
        }
      }
      setPlayingAyah(null);
      setIsPaused(false);
    };
    audio.onerror = () => {
      setPlayingAyah(null);
      setIsPaused(false);
      setAudioError("This recitation could not be played. Try another reciter or retry.");
    };
    audio.play().catch(() => {
      setPlayingAyah(null);
      setIsPaused(false);
      setAudioError("Audio playback was blocked by the browser.");
    });
  }

  const toggleBookmark = (ayah: QuranAyah) => {
    if (!reading) return;
    const exists = bookmarks.some((b) => b.number === ayah.number);
    const next = exists
      ? bookmarks.filter((b) => b.number !== ayah.number)
      : [
          {
            number: ayah.number,
            surahNumber: reading.number,
            surahName: reading.englishName,
            arabicName: reading.name,
            numberInSurah: ayah.numberInSurah,
            snippet: ayah.arabic.slice(0, 70),
          },
          ...bookmarks,
        ];
    setBookmarks(next);
    try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)); } catch {}
  };

  const copyAyah = async (ayah: QuranAyah) => {
    const label = reading ? `${reading.englishName} ${reading.number}:${ayah.numberInSurah}` : `${ayah.surah?.englishName ?? ""} ${ayah.numberInSurah}`;
    const text = `${ayah.arabic}\n${ayah.translation ? `${ayah.translation}\n` : ""}— ${label}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast(t("quran.copied"));
    } catch {
      showToast("Copy unavailable");
    }
  };

  const openSurah = (num: number, ayahNum?: number) => {
    setReadMode("surah");
    setSelectedSurah(num);
    setSearch("");
    setDrawerOpen(false);
    if (ayahNum) setHighlightAyah(ayahNum);
    else window.scrollTo({ top: 180, behavior: "smooth" });
  };

  const visibleSurahs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return surahs
      .filter((s) => {
        if (revFilter !== "ALL" && s.revelationType !== revFilter) return false;
        if (!q) return true;
        return `${s.number} ${s.name} ${s.englishNameTranslation ?? ""} ${s.arabicName ?? ""}`.toLowerCase().includes(q);
      })
      .sort((a, b) => (order === "ASC" ? a.number - b.number : b.number - a.number));
  }, [surahs, search, revFilter, order]);

  const activeReciterName = DEFAULT_RECITERS.find((r) => r.id === reciter);

  const sidebarContent = (
    <>
      <div className="seg-tabs quran-side-tabs" role="tablist">
        <button type="button" className={sideTab === "surahs" ? "active" : ""} onClick={() => setSideTab("surahs")}>{t("quran.tabSurahs")}</button>
        <button type="button" className={sideTab === "juz" ? "active" : ""} onClick={() => setSideTab("juz")}>{t("quran.tabJuz")}</button>
        <button type="button" className={sideTab === "bookmarks" ? "active" : ""} onClick={() => setSideTab("bookmarks")}>
          {t("quran.tabBookmarks")} {bookmarks.length > 0 && <span className="tab-pill">{bookmarks.length}</span>}
        </button>
      </div>

      {sideTab === "surahs" && (
        <>
          <div className="quran-filter-row">
            {(["ALL", "Meccan", "Medinan"] as const).map((rf) => (
              <button key={rf} type="button" className={revFilter === rf ? "active" : ""} onClick={() => setRevFilter(rf)}>
                {rf === "ALL" ? t("quran.filterAll") : rf === "Meccan" ? t("quran.filterMeccan") : t("quran.filterMedinan")}
              </button>
            ))}
            <button type="button" className="sort-btn" onClick={() => setOrder(order === "ASC" ? "DESC" : "ASC")} title={t("quran.order")}>
              {order === "ASC" ? "↑" : "↓"}
            </button>
          </div>
          <div className="surah-scroll">
            {visibleSurahs.map((s) => (
              <button
                key={s.number}
                type="button"
                className={`surah-row ${readMode === "surah" && selectedSurah === s.number ? "active" : ""}`}
                onClick={() => openSurah(s.number)}
              >
                <span className="surah-num">{s.number}</span>
                <div className="surah-meta">
                  <b>{s.name}</b>
                  <small>{s.englishNameTranslation} • {s.ayahCount} {t("quran.ayahs")}</small>
                </div>
                <em className="surah-ar" lang="ar" dir="rtl">{s.arabicName?.replace(/^سُورَةُ\s+/u, "") ?? ""}</em>
              </button>
            ))}
            {visibleSurahs.length === 0 && <p className="empty-note">{t("quran.noMatches")}</p>}
          </div>
        </>
      )}

      {sideTab === "juz" && (
        <div className="juz-grid">
          {JUZ_START_LABELS.map((j) => (
            <button
              key={j.juz}
              type="button"
              className={`juz-card ${readMode === "juz" && selectedJuz === j.juz ? "active" : ""}`}
              onClick={() => { setReadMode("juz"); setSelectedJuz(j.juz); setSearch(""); setDrawerOpen(false); }}
            >
              <b>{t("quran.juz")} {j.juz}</b>
              <small>{arabic ? j.arabic : j.surah}</small>
            </button>
          ))}
        </div>
      )}

      {sideTab === "bookmarks" && (
        <div className="surah-scroll">
          {bookmarks.length === 0 ? (
            <p className="empty-note">{t("quran.noBookmarks")}</p>
          ) : (
            bookmarks.map((b) => (
              <div className="bookmark-row" key={b.number}>
                <button type="button" onClick={() => openSurah(b.surahNumber, b.numberInSurah)}>
                  <b>{b.surahName} • {b.numberInSurah}</b>
                  <span lang="ar" dir="rtl">{b.snippet}…</span>
                </button>
                <button
                  type="button"
                  aria-label="Remove bookmark"
                  className="bookmark-del"
                  onClick={() => {
                    const next = bookmarks.filter((x) => x.number !== b.number);
                    setBookmarks(next);
                    try { localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next)); } catch {}
                  }}
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="quran-browser">
      <Navbar setRoute={setRoute} />

      <div className="quran-heading">
        <span className="eyebrow">{t("quran.eyebrow")}</span>
        <h1>{t("quran.title")}</h1>
        <p>
          {t("quran.provider")}{" "}
          <a href="https://alquran.cloud" target="_blank" rel="noreferrer">AlQuran Cloud</a>
          {directFallback && <span className="quran-pill-note"> • {t("quran.offlineNotice")}</span>}
        </p>

        <div className="quran-search">
          <Icon name="search" />
          <input
            aria-label={t("quran.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("quran.searchPlaceholder")}
          />
          {search && (
            <button type="button" className="search-clear" onClick={() => setSearch("")} aria-label="Clear search">
              <Icon name="close" size={15} />
            </button>
          )}
        </div>

        {lastRead && (readMode !== "surah" || lastRead.surahNumber !== selectedSurah) && (
          <div className="continue-chip">
            <span>{t("quran.continueTitle")}: <b>{arabic ? lastRead.arabicName : lastRead.surahName}</b></span>
            <button type="button" onClick={() => openSurah(lastRead.surahNumber, lastRead.ayahNumber)}>{t("quran.continueBtn")} →</button>
          </div>
        )}

        <button type="button" className="btn btn-ghost quran-mobile-browse" onClick={() => setDrawerOpen(true)}>
          <Icon name="book" size={15} /> {t("quran.browseMobile")}
        </button>
      </div>

      {toast && <div className="quran-toast" role="status">{toast}</div>}
      {audioError && <p className="form-msg form-error quran-banner-msg" role="alert">{audioError}</p>}

      <div className="quran-layout-pro">
        <aside className="quran-sidebar">{sidebarContent}</aside>

        {drawerOpen && (
          <div className="modal-backdrop quran-drawer-bg" onClick={() => setDrawerOpen(false)}>
            <div className="quran-drawer" onClick={(e) => e.stopPropagation()}>
              <div className="quran-drawer-head">
                <b>{t("quran.tabSurahs")}</b>
                <button type="button" onClick={() => setDrawerOpen(false)}><Icon name="close" size={18} /></button>
              </div>
              {sidebarContent}
            </div>
          </div>
        )}

        <main className="quran-reader-main">
          {/* Search mode */}
          {search.trim().length >= 2 && (
            <section className="quran-search-panel" aria-live="polite">
              <div className="panel-title">
                <h3>{t("quran.searchResults")}</h3>
                {searchResults && <small>{searchResults.count} matches</small>}
              </div>
              {searching ? (
                <p className="empty-note">{t("nav.loading")}</p>
              ) : searchError ? (
                <p className="form-msg form-error">{searchError}</p>
              ) : !searchResults?.matches.length ? (
                <p className="empty-note">{t("quran.noMatches")}</p>
              ) : (
                <div className="search-match-list">
                  {searchResults.matches.map((m) => (
                    <button key={m.number} type="button" className="search-match-item" onClick={() => openSurah(m.surah.number, m.numberInSurah)}>
                      <b>{m.surah.englishName} {m.surah.number}:{m.numberInSurah}</b>
                      <span>{m.text}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Reading controls bar */}
          {!search.trim() && (
            <div className="reader-toolbar">
              <div className="view-toggle">
                <button type="button" className={viewMode === "study" ? "active" : ""} onClick={() => setViewMode("study")}>{t("quran.viewStudy")}</button>
                <button type="button" className={viewMode === "mushaf" ? "active" : ""} onClick={() => setViewMode("mushaf")}>{t("quran.viewMushaf")}</button>
              </div>

              <div className="reader-controls">
                {readMode === "surah" && (
                  <label className="ctrl-select" title={t("quran.reciter")}>
                    <span>{t("quran.reciter")}</span>
                    <select value={reciter} onChange={(e) => setReciter(e.target.value)}>
                      {DEFAULT_RECITERS.map((r) => (
                        <option key={r.id} value={r.id}>{arabic ? r.arabicName : r.name}</option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="ctrl-select" title={t("quran.translation")}>
                  <span>{t("quran.translation")}</span>
                  <select value={translationEd} onChange={(e) => setTranslationEd(e.target.value)}>
                    {DEFAULT_TRANSLATIONS.map((tr) => (
                      <option key={tr.id} value={tr.id}>{arabic ? tr.arabicName : tr.name}</option>
                    ))}
                  </select>
                </label>

                {readMode === "surah" && (
                  <label className="ctrl-select" title={t("quran.tafsir")}>
                    <span>{t("quran.tafsir")}</span>
                    <select value={tafsirEd} onChange={(e) => setTafsirEd(e.target.value)}>
                      {DEFAULT_TAFSIRS.map((tf) => (
                        <option key={tf.id} value={tf.id}>{arabic ? tf.arabicName : tf.name}</option>
                      ))}
                    </select>
                  </label>
                )}

                <div className="ctrl-checks">
                  <button type="button" className={showTranslation ? "chip active" : "chip"} onClick={() => setShowTranslation(!showTranslation)}>
                    {t("quran.showTranslation")}
                  </button>
                  {readMode === "surah" && (
                    <button type="button" className={showTafsir ? "chip active" : "chip"} onClick={() => setShowTafsir(!showTafsir)}>
                      {t("quran.showTafsir")}
                    </button>
                  )}
                </div>

                <label className="ctrl-range" title={t("quran.fontSize")}>
                  <span>A-</span>
                  <input type="range" min={20} max={46} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                  <span>A+</span>
                </label>
              </div>
            </div>
          )}

          {/* Reader body */}
          {!search.trim() && (loading ? (
            <div className="quran-loading">
              <div className="spinner" />
              <p>{t("nav.loading")}</p>
            </div>
          ) : loadError ? (
            <div className="quran-loading"><p className="form-msg form-error">{loadError}</p></div>
          ) : readMode === "surah" && reading ? (
            <>
              <div className="reading-top-pro">
                <button type="button" disabled={selectedSurah <= 1} onClick={() => openSurah(Math.max(1, selectedSurah - 1))}>{t("quran.prev")}</button>
                <div className="reading-title-center">
                  <div className="reading-arabic-name" lang="ar" dir="rtl">{reading.name}</div>
                  <h2>{reading.number}. {reading.englishName}</h2>
                  <p>
                    {reading.englishNameTranslation} • {reading.revelationType} • {reading.numberOfAyahs} {t("quran.ayahs")} • {t("quran.juz")} {reading.ayahs[0]?.juz ?? 1}
                  </p>
                  <div className="reading-hero-actions">
                    <button type="button" className="btn-gold" onClick={() => reading.ayahs[0] && playAyah(reading.ayahs[0])}>
                      <Icon name={playingAyah !== null && !isPaused ? "pause" : "play"} size={15} /> {t("quran.playAll")}
                    </button>
                    <form
                      className="jump-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const n = Math.max(1, Math.min(reading.numberOfAyahs, Number(jumpInput) || 1));
                        setHighlightAyah(n);
                        setJumpInput("");
                      }}
                    >
                      <input
                        type="number"
                        min={1}
                        max={reading.numberOfAyahs}
                        placeholder={t("quran.jumpAyah")}
                        value={jumpInput}
                        onChange={(e) => setJumpInput(e.target.value)}
                      />
                      <button type="submit">{t("quran.go")}</button>
                    </form>
                  </div>
                </div>
                <button type="button" disabled={selectedSurah >= 114} onClick={() => openSurah(Math.min(114, selectedSurah + 1))}>{t("quran.next")}</button>
              </div>

              {reading.number !== 1 && reading.number !== 9 && (
                <div className="bismillah-pro" lang="ar" dir="rtl">{BISMILLAH}</div>
              )}

              {viewMode === "mushaf" ? (
                <div className="mushaf-sheet" lang="ar" dir="rtl" style={{ fontSize: `${fontSize}px` }}>
                  {reading.ayahs.map((ayah) => {
                    const isPlaying = playingAyah === ayah.numberInSurah;
                    const isHl = highlightAyah === ayah.numberInSurah;
                    return (
                      <span
                        key={ayah.number}
                        id={`ayah-${ayah.numberInSurah}`}
                        className={`mushaf-ayah ${isPlaying ? "playing" : ""} ${isHl ? "highlighted" : ""}`}
                        onClick={() => playAyah(ayah)}
                        title={`Ayah ${ayah.numberInSurah} — click to recite`}
                      >
                        {stripLeadingBismillah(ayah.arabic, reading.number, ayah.numberInSurah)}{" "}
                        <span className="ayah-ornament">﴿{toArabicDigits(ayah.numberInSurah)}﴾</span>{" "}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="ayah-list-pro">
                  {reading.ayahs.map((ayah) => {
                    const isPlaying = playingAyah === ayah.numberInSurah;
                    const isSaved = bookmarks.some((b) => b.number === ayah.number);
                    const isHl = highlightAyah === ayah.numberInSurah;
                    return (
                      <article
                        key={ayah.number}
                        id={`ayah-${ayah.numberInSurah}`}
                        className={`ayah-pro ${isPlaying ? "playing" : ""} ${isHl ? "highlighted" : ""}`}
                      >
                        <div className="ayah-pro-bar">
                          <span className="ayah-badge">{reading.number}:{ayah.numberInSurah}</span>
                          <small className="ayah-submeta">
                            {t("quran.juz")} {ayah.juz}{ayah.page ? ` • ${t("quran.page")} ${ayah.page}` : ""}
                            {ayah.sajda ? ` • ۩ ${t("quran.sajda")}` : ""}
                          </small>
                          <div className="ayah-actions">
                            <button
                              type="button"
                              className={isPlaying ? "active" : ""}
                              onClick={() => playAyah(ayah)}
                              aria-label={`${isPlaying && !isPaused ? t("quran.pause") : t("quran.play")} ${ayah.numberInSurah}`}
                            >
                              <Icon name={isPlaying && !isPaused ? "pause" : "play"} size={16} />
                            </button>
                            <button type="button" onClick={() => copyAyah(ayah)} aria-label={t("quran.copy")} title={t("quran.copy")}>
                              <Icon name="file" size={15} />
                            </button>
                            <button
                              type="button"
                              className={isSaved ? "bookmarked" : ""}
                              aria-pressed={isSaved}
                              onClick={() => toggleBookmark(ayah)}
                              aria-label="Bookmark ayah"
                            >
                              <Icon name="bookmark" size={15} />
                            </button>
                          </div>
                        </div>

                        <p className="ayah-arabic-pro" lang="ar" dir="rtl" style={{ fontSize: `${fontSize}px` }}>
                          {stripLeadingBismillah(ayah.arabic, reading.number, ayah.numberInSurah)}{" "}
                          <span className="ayah-ornament">﴿{toArabicDigits(ayah.numberInSurah)}﴾</span>
                        </p>

                        {showTranslation && ayah.translation && (
                          <p className="ayah-translation-pro">{ayah.translation}</p>
                        )}

                        {showTafsir ? (
                          <div className="ayah-tafsir-open" lang="ar" dir="rtl">
                            <b>{t("quran.tafsir")}:</b> {ayah.tafsir || t("quran.tafsirUnavailable")}
                          </div>
                        ) : (
                          <details className="ayah-tafsir-details">
                            <summary>{t("quran.tafsir")}</summary>
                            <p lang="ar" dir="rtl">{ayah.tafsir || t("quran.tafsirUnavailable")}</p>
                          </details>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          ) : readMode === "juz" && juzReading ? (
            <>
              <div className="reading-top-pro">
                <button type="button" disabled={selectedJuz <= 1} onClick={() => setSelectedJuz((j) => Math.max(1, j - 1))}>{t("quran.prev")}</button>
                <div className="reading-title-center">
                  <div className="reading-arabic-name" lang="ar" dir="rtl">الجزء {toArabicDigits(juzReading.number)}</div>
                  <h2>{t("quran.juz")} {juzReading.number}</h2>
                  <p>{juzReading.ayahs.length} {t("quran.ayahs")}</p>
                </div>
                <button type="button" disabled={selectedJuz >= 30} onClick={() => setSelectedJuz((j) => Math.min(30, j + 1))}>{t("quran.next")}</button>
              </div>

              <div className="ayah-list-pro">
                {juzReading.ayahs.map((ayah, idx) => {
                  const prev = juzReading.ayahs[idx - 1];
                  const newSurah = ayah.surah && (!prev?.surah || prev.surah.number !== ayah.surah.number);
                  return (
                    <div key={ayah.number}>
                      {newSurah && ayah.surah && (
                        <div className="juz-surah-divider">
                          <span lang="ar" dir="rtl">{ayah.surah.name}</span>
                          <button type="button" onClick={() => openSurah(ayah.surah!.number)}>{ayah.surah.englishName} →</button>
                        </div>
                      )}
                      <article className="ayah-pro">
                        <div className="ayah-pro-bar">
                          <span className="ayah-badge">{ayah.surah?.number}:{ayah.numberInSurah}</span>
                          <small className="ayah-submeta">{ayah.surah?.englishName}{ayah.page ? ` • ${t("quran.page")} ${ayah.page}` : ""}</small>
                          <div className="ayah-actions">
                            <button type="button" onClick={() => copyAyah(ayah)} title={t("quran.copy")}><Icon name="file" size={15} /></button>
                          </div>
                        </div>
                        <p className="ayah-arabic-pro" lang="ar" dir="rtl" style={{ fontSize: `${fontSize}px` }}>
                          {ayah.arabic} <span className="ayah-ornament">﴿{toArabicDigits(ayah.numberInSurah)}﴾</span>
                        </p>
                        {showTranslation && ayah.translation && <p className="ayah-translation-pro">{ayah.translation}</p>}
                      </article>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null)}
        </main>
      </div>

      {/* Persistent Audio Player Bar */}
      {playingAyah !== null && reading && (
        <div className="audio-dock" role="region" aria-label="Quran audio player">
          <div className="audio-dock-info">
            <b>{arabic ? reading.name : reading.englishName} • {t("quran.ayahs")} {playingAyah}</b>
            <small>{arabic ? activeReciterName?.arabicName : activeReciterName?.name}</small>
          </div>
          <div className="audio-dock-controls">
            <button
              type="button"
              disabled={playingAyah <= 1}
              onClick={() => {
                const prev = reading.ayahs.find((a) => a.numberInSurah === playingAyah - 1);
                if (prev) playAyah(prev);
              }}
              aria-label="Previous ayah"
            >
              ‹
            </button>
            <button
              type="button"
              className="play-main"
              onClick={() => {
                const cur = reading.ayahs.find((a) => a.numberInSurah === playingAyah);
                if (cur) playAyah(cur);
              }}
              aria-label={isPaused ? t("quran.play") : t("quran.pause")}
            >
              <Icon name={isPaused ? "play" : "pause"} size={18} />
            </button>
            <button
              type="button"
              disabled={playingAyah >= reading.numberOfAyahs}
              onClick={() => {
                const next = reading.ayahs.find((a) => a.numberInSurah === playingAyah + 1);
                if (next) playAyah(next);
              }}
              aria-label="Next ayah"
            >
              ›
            </button>
            <button type="button" onClick={stopAudio} aria-label={t("quran.stop")}><Icon name="stop" size={16} /></button>
          </div>
          <div className="audio-dock-opts">
            <button type="button" className={autoAdvance ? "chip active" : "chip"} onClick={() => setAutoAdvance(!autoAdvance)}>
              {t("quran.autoAdvance")}
            </button>
            <select aria-label={t("quran.speed")} value={playbackRate} onChange={(e) => setPlaybackRate(Number(e.target.value))}>
              <option value={0.75}>0.75×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
              <option value={1.5}>1.5×</option>
            </select>
          </div>
        </div>
      )}

      <p className="empty-note quran-footer-note">{t("quran.bookmarksNote")}</p>
    </div>
  );
}
