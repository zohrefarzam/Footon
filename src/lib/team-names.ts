/**
 * Persian names for teams. The backend sends Persian names when it has one (the
 * app asks for `fa-IR`), and English for clubs it doesn't know yet. A Persian
 * name always wins; when the name is English we look it up here, and only keep
 * the English name when there is no Persian one.
 */
const FA: Record<string, string> = {
  // England
  "Manchester United": "منچستر یونایتد", "Manchester City": "منچستر سیتی", Liverpool: "لیورپول", Arsenal: "آرسنال", Chelsea: "چلسی",
  Tottenham: "تاتنهام", "Newcastle": "نیوکاسل", "Newcastle United": "نیوکاسل", "Aston Villa": "استون ویلا", "West Ham": "وستهام",
  Everton: "اورتون", Leicester: "لستر", Brighton: "برایتون", Wolves: "ولورهمپتون", "Crystal Palace": "کریستال پالاس", Fulham: "فولام",
  Brentford: "برنتفورد", "Nottingham Forest": "ناتینگهام فارست", Bournemouth: "بورنموث", Leeds: "لیدز", Burnley: "برنلی", Sunderland: "ساندرلند",
  "Hull City": "هال سیتی", "Sheffield Utd": "شفیلد یونایتد", "Sheffield United": "شفیلد یونایتد", Southampton: "ساوتهمپتون",
  Ipswich: "ایپسویچ", Birmingham: "بیرمنگام", Blackburn: "بلکبرن", Bolton: "بولتون", "Bristol City": "بریستول سیتی", Cardiff: "کاردیف",
  Charlton: "چارلتون", Coventry: "کاونتری", Derby: "دربی", Lincoln: "لینکلن", Middlesbrough: "میدلزبورو", Millwall: "میلوال",
  Norwich: "نوریچ", Portsmouth: "پورتسموث", Preston: "پرستون", QPR: "کویینز پارک رنجرز", "Queens Park Rangers": "کویینز پارک رنجرز",
  "Stoke City": "استوک سیتی", Swansea: "سوانزی", Watford: "واتفورد", "West Brom": "وست برومویچ", "West Bromwich Albion": "وست برومویچ",
  Wrexham: "رکسام", "Oxford United": "آکسفورد یونایتد", "Plymouth Argyle": "پلیموث آرگیل", "Luton Town": "لوتون تاون",
  "Huddersfield Town": "هادرزفیلد", "Rotherham United": "روترهام", "Peterborough United": "پیتربورو",
  // Spain
  "Real Madrid": "رئال مادرید", Barcelona: "بارسلونا", "Atletico Madrid": "اتلتیکو مادرید", Sevilla: "سویا", "Real Betis": "رئال بتیس",
  "Real Sociedad": "رئال سوسیداد", Villarreal: "ویارئال", Valencia: "والنسیا", "Athletic Club": "اتلتیک بیلبائو", Girona: "ژیرونا",
  Alaves: "آلاوس", "Celta Vigo": "سلتاویگو", "Deportivo La Coruna": "دپورتیوو لاکرونیا", Elche: "الچه", Espanyol: "اسپانیول",
  Getafe: "ختافه", Levante: "لوانته", Malaga: "مالاگا", Osasuna: "اوساسونا", "Racing Santander": "راسینگ سانتاندر",
  "Rayo Majadahonda": "رایو ماخادائوندا", "Rayo Vallecano": "رایو وایکانو", "Sporting Gijon": "اسپورتینگ خیخون", Tenerife: "تنریفه",
  Antequera: "آنتکرا", "Castellón": "کاستیون", "Las Palmas": "لاس پالماس", "Mallorca": "مایورکا", "Celta de Vigo": "سلتاویگو",
  // Italy
  Juventus: "یوونتوس", "AC Milan": "میلان", Milan: "میلان", Inter: "اینتر", "Inter Milan": "اینتر", Napoli: "ناپولی", Roma: "رم", "AS Roma": "رم", Lazio: "لاتزیو",
  Atalanta: "آتالانتا", Fiorentina: "فیورنتینا", Torino: "تورینو", Bologna: "بولونیا", Cagliari: "کالیاری", Como: "کومو",
  Frosinone: "فروزینونه", Genoa: "جنوا", Lecce: "لچه", Monza: "مونتزا", Parma: "پارما", Sassuolo: "ساسولو", Udinese: "اودینزه",
  Venezia: "ونیز", "Hellas Verona": "هلاس ورونا", Verona: "ورونا", Empoli: "امپولی", "Pisa": "پیزا", Cremonese: "کرمونزه",
  "Spezia": "اسپتزیا", Palermo: "پالرمو", Bari: "باری", Sampdoria: "سمپدوریا",
  // Germany
  "Bayern Munich": "بایرن مونیخ", "Bayern München": "بایرن مونیخ", "Borussia Dortmund": "دورتموند", "Bayer Leverkusen": "لورکوزن",
  "RB Leipzig": "لایپزیگ", "Eintracht Frankfurt": "آینتراخت فرانکفورت", "VfB Stuttgart": "اشتوتگارت",
  "Borussia Monchengladbach": "مونشن‌گلادباخ", "Borussia Mönchengladbach": "مونشن‌گلادباخ", "Werder Bremen": "وردر برمن",
  "1899 Hoffenheim": "هوفنهایم", Hoffenheim: "هوفنهایم", "TSG Hoffenheim": "هوفنهایم", "1. FC Köln": "کلن", Cologne: "کلن",
  "FC Augsburg": "آگسبورگ", Augsburg: "آگسبورگ", "FC Schalke 04": "شالکه", Schalke: "شالکه", "FSV Mainz 05": "ماینتس",
  Mainz: "ماینتس", "SC Freiburg": "فرایبورگ", Freiburg: "فرایبورگ", "SC Paderborn 07": "پادربورن", Paderborn: "پادربورن",
  "SV Elversberg": "الورسبرگ", Elversberg: "الورسبرگ", "Union Berlin": "اونیون برلین", "Hertha Berlin": "هرتا برلین",
  "VfL Wolfsburg": "وولفسبورگ", Wolfsburg: "وولفسبورگ", "FC St. Pauli": "سنت پائولی", "St. Pauli": "سنت پائولی",
  "1. FC Heidenheim": "هایدنهایم", Heidenheim: "هایدنهایم", "SV Darmstadt 98": "دارمشتات", Darmstadt: "دارمشتات",
  "Fortuna Düsseldorf": "فورتونا دوسلدورف", "Hamburger SV": "هامبورگ", Hamburg: "هامبورگ", "Hannover 96": "هانوفر",
  "1. FC Nürnberg": "نورنبرگ", Nürnberg: "نورنبرگ",
  // France and others
  "Paris Saint Germain": "پاری سن‌ژرمن", "Paris Saint-Germain": "پاری سن‌ژرمن", PSG: "پاری سن‌ژرمن", Marseille: "مارسی", Lyon: "لیون",
  Monaco: "موناکو", Lille: "لیل", Angers: "آنژه", Auxerre: "اوسر", "Estac Troyes": "تروا", Troyes: "تروا", "Le Havre": "لو آور",
  "Le Mans": "لو مان", Lorient: "لوریان", Rennes: "رن", Strasbourg: "استراسبورگ", Toulouse: "تولوز", "Paris FC": "پاریس اف‌سی",
  "Stade Brestois 29": "برست", Brest: "برست", "FC Nantes": "نانت", Nantes: "نانت", Reims: "رنس", "Stade de Reims": "رنس",
  "Saint-Etienne": "سنت‌اتین", Montpellier: "مونپلیه", Metz: "متز", Lens: "لانس", Nice: "نیس",
  Benfica: "بنفیکا", Porto: "پورتو", "Sporting CP": "اسپورتینگ", Ajax: "آژاکس", PSV: "پی‌اس‌وی", Feyenoord: "فاینورد", Celtic: "سلتیک", Rangers: "رنجرز",
  Galatasaray: "گالاتاسرای", Fenerbahce: "فنرباغچه", Besiktas: "بشیکتاش", "Sporting Braga": "براگا", Braga: "براگا",
  "AZ Alkmaar": "آلکمار", AZ: "آلکمار", Twente: "توئنته", "FC Twente": "توئنته", Utrecht: "اوترخت", "FC Utrecht": "اوترخت",
  "Club Brugge": "کلوب بروژ", Anderlecht: "اندرلخت", Genk: "خنک", Gent: "خنت", Antwerp: "آنتورپ", "Standard Liege": "استاندارد لیژ",
  // Saudi Arabia and the Gulf
  Abha: "ابها", "Al Diriyah": "الدرعیه", "Al Khaleej Saihat": "الخلیج", "Al Khaleej": "الخلیج", "Al Kholood": "الخلود",
  "Al Riyadh": "الریاض", "Al Shabab": "الشباب", "Al Taawon": "التعاون", "Al-Ahli Jeddah": "الاهلی جده", "Al Ahli": "الاهلی",
  "Al-Ettifaq": "الاتفاق", "Al-Faisaly FC": "الفیصلی", "Al-Faisaly": "الفیصلی", "Al-Fateh": "الفتح", "Al-Fayha": "الفیحا",
  "Al-Hazm": "الحزم", "Al-Hilal Saudi FC": "الهلال", "Al-Hilal": "الهلال", "Al-Ittihad FC": "الاتحاد", "Al-Ittihad": "الاتحاد",
  "Al-Nassr": "النصر", "Al-Qadisiyah FC": "القادسیه", "Al-Qadisiyah": "القادسیه", "NEOM": "نئوم", "NEOM SC": "نئوم",
  "Al-Wasl FC": "الوصل", "Al-Wasl": "الوصل", "Al Ain": "العین", "Shabab Al Ahli": "شباب الاهلی", Sharjah: "شارجه",
  "Al Jazira": "الجزیره", "Al Wahda": "الوحده", "Europa Fc": "اروپا", "Europa FC": "اروپا",
  // Iran
  "Zob Ahan": "ذوب‌آهن", "ZOB Ahan": "ذوب‌آهن", Malavan: "ملوان", Saipa: "سایپا", Nassaji: "نساجی", "Nassaji Mazandaran": "نساجی",
  Paykan: "پیکان", "Aluminium Arak": "آلومینیوم اراک", "Mes Rafsanjan": "مس رفسنجان", "Sanat Naft": "صنعت نفت", Havadar: "هوادار",
  "Shams Azar": "شمس‌آذر", "Shams Azar Qazvin": "شمس‌آذر", "Chadormalou": "چادرملو", "Chadormalu SC": "چادرملو",
  "Esteghlal Khuzestan": "استقلال خوزستان", "Foolad Khuzestan": "فولاد خوزستان", "Mes Kerman": "مس کرمان", "Fajr Sepasi": "فجر سپاسی",
  "Khoshe Talaee": "خوشه طلایی", Persepolis: "پرسپولیس", Esteghlal: "استقلال", Sepahan: "سپاهان", Tractor: "تراکتور",
  "Tractor Sazi": "تراکتور", Foolad: "فولاد", "Gol Gohar": "گل‌گهر", "Kheybar Khorramabad": "خیبر خرم‌آباد",
  "Mes Shahr-e Babak": "مس شهربابک",
  // National teams
  Iran: "ایران", "IR Iran": "ایران", Argentina: "آرژانتین", Brazil: "برزیل", France: "فرانسه", England: "انگلیس", Germany: "آلمان", Spain: "اسپانیا",
  Portugal: "پرتغال", Italy: "ایتالیا", Netherlands: "هلند", Belgium: "بلژیک", Croatia: "کرواسی", Uruguay: "اروگوئه", Colombia: "کلمبیا", Mexico: "مکزیک",
  USA: "آمریکا", Canada: "کانادا", Japan: "ژاپن", "South Korea": "کره جنوبی", Australia: "استرالیا", "Saudi Arabia": "عربستان", Qatar: "قطر", Iraq: "عراق",
  Morocco: "مراکش", Senegal: "سنگال", Egypt: "مصر", Tunisia: "تونس", Algeria: "الجزایر", Nigeria: "نیجریه", Turkey: "ترکیه", Switzerland: "سوئیس",
  Denmark: "دانمارک", Sweden: "سوئد", Poland: "لهستان", Serbia: "صربستان", Ukraine: "اوکراین", Scotland: "اسکاتلند", Wales: "ولز", Russia: "روسیه",
};

const hasPersian = (v: string) => /[\u0600-\u06FF]/.test(v);
/** Case, accents, punctuation and spacing shouldn't stop a club from matching. */
const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim();
/** The name without a club prefix/suffix ("Sepahan FC", "FC Porto"). */
const bare = (v: string) => fold(v).replace(/\s+(fc|afc|cf|sc)$/i, "").replace(/^(fc|afc|cf|sc)\s+/i, "");

const TABLE = new Map<string, string>();
for (const [en, fa] of Object.entries(FA)) {
  TABLE.set(fold(en), fa);
  const b = bare(en);
  if (!TABLE.has(b)) TABLE.set(b, fa);
}

/**
 * The Persian name of a team: a Persian name from the backend stays as it is,
 * an English one is looked up, and only an unknown club keeps its English name.
 */
export const faTeamName = (name: string) => {
  const n = name.trim();
  if (hasPersian(n)) return n;
  return TABLE.get(fold(n)) ?? TABLE.get(bare(n)) ?? n;
};
