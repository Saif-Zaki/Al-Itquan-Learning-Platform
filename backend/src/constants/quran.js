/**
 * Quran structure reference: 114 surahs, 6,236 ayat. Used to validate surah numbers and ayah ranges
 * in QuranProgress and RevisionRecord, and to power the Quran reader without external latency.
 * Entry = [englishName, ayahCount, arabicName, englishNameTranslation, revelationType, juzStart].
 */
const RAW = [
  ['Al-Fatihah', 7, 'سُورَةُ ٱلْفَاتِحَةِ', 'The Opening', 'Meccan', 1],
  ['Al-Baqarah', 286, 'سُورَةُ البَقَرَةِ', 'The Cow', 'Medinan', 1],
  ['Aal-E-Imran', 200, 'سُورَةُ آلِ عِمۡرَانَ', 'The Family of Imran', 'Medinan', 3],
  ['An-Nisa', 176, 'سُورَةُ النِّسَاءِ', 'The Women', 'Medinan', 4],
  ["Al-Ma'idah", 120, 'سُورَةُ المَائـِدَةِ', 'The Table', 'Medinan', 6],
  ["Al-An'am", 165, 'سُورَةُ الأَنۡعَامِ', 'The Cattle', 'Meccan', 7],
  ["Al-A'raf", 206, 'سُورَةُ الأَعۡرَافِ', 'The Heights', 'Meccan', 8],
  ['Al-Anfal', 75, 'سُورَةُ الأَنفَالِ', 'The Spoils of War', 'Medinan', 9],
  ['At-Tawbah', 129, 'سُورَةُ التَّوۡبَةِ', 'The Repentance', 'Medinan', 10],
  ['Yunus', 109, 'سُورَةُ يُونُسَ', 'Jonas', 'Meccan', 11],
  ['Hud', 123, 'سُورَةُ هُودٍ', 'Hud', 'Meccan', 11],
  ['Yusuf', 111, 'سُورَةُ يُوسُفَ', 'Joseph', 'Meccan', 12],
  ["Ar-Ra'd", 43, 'سُورَةُ الرَّعۡدِ', 'The Thunder', 'Medinan', 13],
  ['Ibrahim', 52, 'سُورَةُ إِبۡرَاهِيمَ', 'Abraham', 'Meccan', 13],
  ['Al-Hijr', 99, 'سُورَةُ الحِجۡرِ', 'The Rock', 'Meccan', 14],
  ['An-Nahl', 128, 'سُورَةُ النَّحۡلِ', 'The Bee', 'Meccan', 14],
  ['Al-Isra', 111, 'سُورَةُ الإِسۡرَاءِ', 'The Night Journey', 'Meccan', 15],
  ['Al-Kahf', 110, 'سُورَةُ الكَهۡفِ', 'The Cave', 'Meccan', 15],
  ['Maryam', 98, 'سُورَةُ مَرۡيَمَ', 'Mary', 'Meccan', 16],
  ['Ta-Ha', 135, 'سُورَةُ طه', 'Taa-Haa', 'Meccan', 16],
  ['Al-Anbiya', 112, 'سُورَةُ الأَنبِيَاءِ', 'The Prophets', 'Meccan', 17],
  ['Al-Hajj', 78, 'سُورَةُ الحَجِّ', 'The Pilgrimage', 'Medinan', 17],
  ["Al-Mu'minun", 118, 'سُورَةُ المُؤۡمِنُونَ', 'The Believers', 'Meccan', 18],
  ['An-Nur', 64, 'سُورَةُ النُّورِ', 'The Light', 'Medinan', 18],
  ['Al-Furqan', 77, 'سُورَةُ الفُرۡقَانِ', 'The Criterion', 'Meccan', 18],
  ["Ash-Shu'ara", 227, 'سُورَةُ الشُّعَرَاءِ', 'The Poets', 'Meccan', 19],
  ['An-Naml', 93, 'سُورَةُ النَّمۡلِ', 'The Ant', 'Meccan', 19],
  ['Al-Qasas', 88, 'سُورَةُ القَصَصِ', 'The Stories', 'Meccan', 20],
  ['Al-Ankabut', 69, 'سُورَةُ العَنكَبُوتِ', 'The Spider', 'Meccan', 20],
  ['Ar-Rum', 60, 'سُورَةُ الرُّومِ', 'The Romans', 'Meccan', 21],
  ['Luqman', 34, 'سُورَةُ لُقۡمَانَ', 'Luqman', 'Meccan', 21],
  ['As-Sajdah', 30, 'سُورَةُ السَّجۡدَةِ', 'The Prostration', 'Meccan', 21],
  ['Al-Ahzab', 73, 'سُورَةُ الأَحۡزَابِ', 'The Clans', 'Medinan', 21],
  ['Saba', 54, 'سُورَةُ سَبَإٍ', 'Sheba', 'Meccan', 22],
  ['Fatir', 45, 'سُورَةُ فَاطِرٍ', 'The Originator', 'Meccan', 22],
  ['Ya-Sin', 83, 'سُورَةُ يسٓ', 'Yaseen', 'Meccan', 22],
  ['As-Saffat', 182, 'سُورَةُ الصَّافَّاتِ', 'Those Drawn Up in Ranks', 'Meccan', 23],
  ['Sad', 88, 'سُورَةُ صٓ', 'The Letter Saad', 'Meccan', 23],
  ['Az-Zumar', 75, 'سُورَةُ الزُّمَرِ', 'The Groups', 'Meccan', 23],
  ['Ghafir', 85, 'سُورَةُ غَافِرٍ', 'The Forgiver', 'Meccan', 24],
  ['Fussilat', 54, 'سُورَةُ فُصِّلَتۡ', 'Explained in Detail', 'Meccan', 24],
  ['Ash-Shura', 53, 'سُورَةُ الشُّورَىٰ', 'Consultation', 'Meccan', 25],
  ['Az-Zukhruf', 89, 'سُورَةُ الزُّخۡرُفِ', 'Ornaments of Gold', 'Meccan', 25],
  ['Ad-Dukhan', 59, 'سُورَةُ الدُّخَانِ', 'The Smoke', 'Meccan', 25],
  ['Al-Jathiyah', 37, 'سُورَةُ الجَاثِيَةِ', 'Crouching', 'Meccan', 25],
  ['Al-Ahqaf', 35, 'سُورَةُ الأَحۡقَافِ', 'The Dunes', 'Meccan', 26],
  ['Muhammad', 38, 'سُورَةُ مُحَمَّدٍ', 'Muhammad', 'Medinan', 26],
  ['Al-Fath', 29, 'سُورَةُ الفَتۡحِ', 'The Victory', 'Medinan', 26],
  ['Al-Hujurat', 18, 'سُورَةُ الحُجُرَاتِ', 'The Inner Apartments', 'Medinan', 26],
  ['Qaf', 45, 'سُورَةُ قٓ', 'The Letter Qaaf', 'Meccan', 26],
  ['Adh-Dhariyat', 60, 'سُورَةُ الذَّارِيَاتِ', 'The Winnowing Winds', 'Meccan', 26],
  ['At-Tur', 49, 'سُورَةُ الطُّورِ', 'The Mount', 'Meccan', 27],
  ['An-Najm', 62, 'سُورَةُ النَّجۡمِ', 'The Star', 'Meccan', 27],
  ['Al-Qamar', 55, 'سُورَةُ القَمَرِ', 'The Moon', 'Meccan', 27],
  ['Ar-Rahman', 78, 'سُورَةُ الرَّحۡمَٰن', 'The Beneficent', 'Medinan', 27],
  ["Al-Waqi'ah", 96, 'سُورَةُ الوَاقِعَةِ', 'The Inevitable', 'Meccan', 27],
  ['Al-Hadid', 29, 'سُورَةُ الحَدِيدِ', 'The Iron', 'Medinan', 27],
  ['Al-Mujadila', 22, 'سُورَةُ المُجَادلَةِ', 'The Pleading Woman', 'Medinan', 28],
  ['Al-Hashr', 24, 'سُورَةُ الحَشۡرِ', 'The Exile', 'Medinan', 28],
  ['Al-Mumtahanah', 13, 'سُورَةُ المُمۡتَحنَةِ', 'She That Is to Be Examined', 'Medinan', 28],
  ['As-Saff', 14, 'سُورَةُ الصَّفِّ', 'The Ranks', 'Medinan', 28],
  ["Al-Jumu'ah", 11, 'سُورَةُ الجُمُعَةِ', 'Friday', 'Medinan', 28],
  ['Al-Munafiqun', 11, 'سُورَةُ المُنَافِقُونَ', 'The Hypocrites', 'Medinan', 28],
  ['At-Taghabun', 18, 'سُورَةُ التَّغَابُنِ', 'Mutual Disillusion', 'Medinan', 28],
  ['At-Talaq', 12, 'سُورَةُ الطَّلَاقِ', 'Divorce', 'Medinan', 28],
  ['At-Tahrim', 12, 'سُورَةُ التَّحۡرِيمِ', 'The Prohibition', 'Medinan', 28],
  ['Al-Mulk', 30, 'سُورَةُ المُلۡكِ', 'The Sovereignty', 'Meccan', 29],
  ['Al-Qalam', 52, 'سُورَةُ القَلَمِ', 'The Pen', 'Meccan', 29],
  ['Al-Haqqah', 52, 'سُورَةُ الحَاقَّةِ', 'The Reality', 'Meccan', 29],
  ["Al-Ma'arij", 44, 'سُورَةُ المَعَارِجِ', 'The Ascending Stairways', 'Meccan', 29],
  ['Nuh', 28, 'سُورَةُ نُوحٍ', 'Noah', 'Meccan', 29],
  ['Al-Jinn', 28, 'سُورَةُ الجِنِّ', 'The Jinn', 'Meccan', 29],
  ['Al-Muzzammil', 20, 'سُورَةُ المُزَّمِّلِ', 'The Enshrouded One', 'Meccan', 29],
  ['Al-Muddaththir', 56, 'سُورَةُ المُدَّثِّرِ', 'The Cloaked One', 'Meccan', 29],
  ['Al-Qiyamah', 40, 'سُورَةُ القِيَامَةِ', 'The Resurrection', 'Meccan', 29],
  ['Al-Insan', 31, 'سُورَةُ الإِنسَانِ', 'Man', 'Medinan', 29],
  ['Al-Mursalat', 50, 'سُورَةُ المُرۡسَلَاتِ', 'The Emissaries', 'Meccan', 29],
  ['An-Naba', 40, 'سُورَةُ النَّبَإِ', 'The Announcement', 'Meccan', 30],
  ["An-Nazi'at", 46, 'سُورَةُ النَّازِعَاتِ', 'Those Who Drag Forth', 'Meccan', 30],
  ['Abasa', 42, 'سُورَةُ عَبَسَ', 'He Frowned', 'Meccan', 30],
  ['At-Takwir', 29, 'سُورَةُ التَّكۡوِيرِ', 'The Overthrowing', 'Meccan', 30],
  ['Al-Infitar', 19, 'سُورَةُ الانفِطَارِ', 'The Cleaving', 'Meccan', 30],
  ['Al-Mutaffifin', 36, 'سُورَةُ المُطَفِّفِينَ', 'Defrauding', 'Meccan', 30],
  ['Al-Inshiqaq', 25, 'سُورَةُ الانشِقَاقِ', 'The Splitting Open', 'Meccan', 30],
  ['Al-Buruj', 22, 'سُورَةُ البُرُوجِ', 'The Constellations', 'Meccan', 30],
  ['At-Tariq', 17, 'سُورَةُ الطَّارِقِ', 'The Morning Star', 'Meccan', 30],
  ["Al-A'la", 19, 'سُورَةُ الأَعۡلَىٰ', 'The Most High', 'Meccan', 30],
  ['Al-Ghashiyah', 26, 'سُورَةُ الغَاشِيَةِ', 'The Overwhelming', 'Meccan', 30],
  ['Al-Fajr', 30, 'سُورَةُ الفَجۡرِ', 'The Dawn', 'Meccan', 30],
  ['Al-Balad', 20, 'سُورَةُ البَلَدِ', 'The City', 'Meccan', 30],
  ['Ash-Shams', 15, 'سُورَةُ الشَّمۡسِ', 'The Sun', 'Meccan', 30],
  ['Al-Layl', 21, 'سُورَةُ اللَّيۡلِ', 'The Night', 'Meccan', 30],
  ['Ad-Duha', 11, 'سُورَةُ الضُّحَىٰ', 'The Morning Hours', 'Meccan', 30],
  ['Ash-Sharh', 8, 'سُورَةُ الشَّرۡحِ', 'The Consolation', 'Meccan', 30],
  ['At-Tin', 8, 'سُورَةُ التِّينِ', 'The Fig', 'Meccan', 30],
  ['Al-Alaq', 19, 'سُورَةُ العَلَقِ', 'The Clot', 'Meccan', 30],
  ['Al-Qadr', 5, 'سُورَةُ القَدۡرِ', 'The Power, Fate', 'Meccan', 30],
  ['Al-Bayyinah', 8, 'سُورَةُ البَيِّنَةِ', 'The Evidence', 'Medinan', 30],
  ['Az-Zalzalah', 8, 'سُورَةُ الزَّلۡزَلَةِ', 'The Earthquake', 'Medinan', 30],
  ['Al-Adiyat', 11, 'سُورَةُ العَادِيَاتِ', 'The Chargers', 'Meccan', 30],
  ['Al-Qariah', 11, 'سُورَةُ القَارِعَةِ', 'The Calamity', 'Meccan', 30],
  ['At-Takathur', 8, 'سُورَةُ التَّكَاثُرِ', 'Competition', 'Meccan', 30],
  ['Al-Asr', 3, 'سُورَةُ العَصۡرِ', 'The Declining Day', 'Meccan', 30],
  ['Al-Humazah', 9, 'سُورَةُ الهُمَزَةِ', 'The Traducer', 'Meccan', 30],
  ['Al-Fil', 5, 'سُورَةُ الفِيلِ', 'The Elephant', 'Meccan', 30],
  ['Quraysh', 4, 'سُورَةُ قُرَيۡشٍ', 'Quraysh', 'Meccan', 30],
  ["Al-Ma'un", 7, 'سُورَةُ المَاعُونِ', 'Almsgiving', 'Meccan', 30],
  ['Al-Kawthar', 3, 'سُورَةُ الكَوۡثَرِ', 'Abundance', 'Meccan', 30],
  ['Al-Kafirun', 6, 'سُورَةُ الكَافِرُونَ', 'The Disbelievers', 'Meccan', 30],
  ['An-Nasr', 3, 'سُورَةُ النَّصۡرِ', 'Divine Support', 'Medinan', 30],
  ['Al-Masad', 5, 'سُورَةُ المَسَدِ', 'The Palm Fibre', 'Meccan', 30],
  ['Al-Ikhlas', 4, 'سُورَةُ الإِخۡلَاصِ', 'Sincerity', 'Meccan', 30],
  ['Al-Falaq', 5, 'سُورَةُ الفَلَقِ', 'The Dawn', 'Meccan', 30],
  ['An-Nas', 6, 'سُورَةُ النَّاسِ', 'Mankind', 'Meccan', 30],
];

export const TOTAL_SURAHS = RAW.length; // 114
export const TOTAL_AYAHS = RAW.reduce((sum, [, count]) => sum + count, 0); // 6236
export const TOTAL_JUZ = 30;

export const SURAHS = Object.freeze(
  RAW.map(([name, ayahCount, arabicName, englishNameTranslation, revelationType, juzStart], i) =>
    Object.freeze({
      number: i + 1,
      name,
      englishName: name,
      arabicName,
      englishNameTranslation,
      revelationType,
      ayahCount,
      juzStart,
    }),
  ),
);

export const QURAN_RECITERS = Object.freeze([
  { id: 'ar.alafasy', name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي' },
  { id: 'ar.husary', name: 'Mahmoud Khalil Al-Husary', arabicName: 'محمود خليل الحصري' },
  { id: 'ar.abdulbasitmurattal', name: 'Abdul Basit (Murattal)', arabicName: 'عبد الباسط عبد الصمد' },
  { id: 'ar.minshawi', name: 'Mohamed Siddiq Al-Minshawi', arabicName: 'محمد صديق المنشاوي' },
  { id: 'ar.mahermuaiqly', name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي' },
  { id: 'ar.abdurrahmaansudais', name: 'Abdurrahman As-Sudais', arabicName: 'عبد الرحمن السديس' },
]);

export const QURAN_TRANSLATIONS = Object.freeze([
  { id: 'en.sahih', name: 'Saheeh International', arabicName: 'صحيح إنترناشونال' },
  { id: 'en.yusufali', name: 'Yusuf Ali', arabicName: 'يوسف علي' },
  { id: 'en.asad', name: 'Muhammad Asad', arabicName: 'محمد أسد' },
]);

export const QURAN_TAFSIRS = Object.freeze([
  { id: 'ar.muyassar', name: 'Al-Tafsir Al-Muyassar', arabicName: 'التفسير الميسر' },
  { id: 'ar.jalalayn', name: 'Tafsir Al-Jalalayn', arabicName: 'تفسير الجلالين' },
]);

export const getSurah = (number) => SURAHS[number - 1] ?? null;

/** Returns an error message, or null when the range is valid for that surah. */
export const validateAyahRange = (surahNumber, fromAyah, toAyah) => {
  const surah = getSurah(surahNumber);
  if (!surah) return `Surah number must be between 1 and ${TOTAL_SURAHS}`;
  if (fromAyah < 1 || toAyah < 1) return 'Ayah numbers start at 1';
  if (fromAyah > toAyah) return 'fromAyah must be less than or equal to toAyah';
  if (toAyah > surah.ayahCount) return `${surah.name} has only ${surah.ayahCount} ayat`;
  return null;
};
