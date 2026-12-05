/**
 * Persian names for teams. The backend only sends English names (it has no localized field,
 * whatever `accept-language` says), so a team we know is shown in Persian and any other keeps its name.
 */
const FA: Record<string, string> = {
  // England
  "Manchester United": "منچستر یونایتد", "Manchester City": "منچستر سیتی", Liverpool: "لیورپول", Arsenal: "آرسنال", Chelsea: "چلسی",
  Tottenham: "تاتنهام", "Newcastle": "نیوکاسل", "Newcastle United": "نیوکاسل", "Aston Villa": "استون ویلا", "West Ham": "وستهام",
  Everton: "اورتون", "Leicester": "لستر", "Brighton": "برایتون", Wolves: "ولورهمپتون", "Crystal Palace": "کریستال پالاس", Fulham: "فولام",
  Brentford: "برنتفورد", "Nottingham Forest": "ناتینگهام فارست", Bournemouth: "بورنموث", Leeds: "لیدز", Burnley: "برنلی", Sunderland: "ساندرلند",
  // Spain
  "Real Madrid": "رئال مادرید", Barcelona: "بارسلونا", "Atletico Madrid": "اتلتیکو مادرید", Sevilla: "سویا", "Real Betis": "رئال بتیس",
  "Real Sociedad": "رئال سوسیداد", Villarreal: "ویارئال", Valencia: "والنسیا", "Athletic Club": "اتلتیک بیلبائو", Girona: "ژیرونا",
  // Italy
  Juventus: "یوونتوس", "AC Milan": "میلان", Milan: "میلان", Inter: "اینتر", "Inter Milan": "اینتر", Napoli: "ناپولی", Roma: "رم", Lazio: "لاتزیو",
  Atalanta: "آتالانتا", Fiorentina: "فیورنتینا", Torino: "تورینو", Bologna: "بولونیا",
  // Germany
  "Bayern Munich": "بایرن مونیخ", "Borussia Dortmund": "دورتموند", "Bayer Leverkusen": "لورکوزن", "RB Leipzig": "لایپزیگ",
  "Eintracht Frankfurt": "آینتراخت فرانکفورت", "VfB Stuttgart": "اشتوتگارت", "Borussia Monchengladbach": "مونشن‌گلادباخ", "Werder Bremen": "وردر برمن",
  // France and others
  "Paris Saint Germain": "پاری سن‌ژرمن", "Paris Saint-Germain": "پاری سن‌ژرمن", PSG: "پاری سن‌ژرمن", Marseille: "مارسی", Lyon: "لیون", Monaco: "موناکو", Lille: "لیل",
  Benfica: "بنفیکا", Porto: "پورتو", "Sporting CP": "اسپورتینگ", Ajax: "آژاکس", PSV: "پی‌اس‌وی", Feyenoord: "فاینورد", Celtic: "سلتیک", Rangers: "رنجرز",
  Galatasaray: "گالاتاسرای", Fenerbahce: "فنرباغچه", Besiktas: "بشیکتاش",
  // Iran
  "Zob Ahan": "ذوب‌آهن", Malavan: "ملوان", Saipa: "سایپا", Nassaji: "نساجی", "Nassaji Mazandaran": "نساجی", Paykan: "پیکان", "Aluminium Arak": "آلومینیوم اراک",
  "Mes Rafsanjan": "مس رفسنجان", "Sanat Naft": "صنعت نفت", "Havadar": "هوادار", "Shams Azar": "شمس‌آذر", "Chadormalou": "چادرملو", "Esteghlal Khuzestan": "استقلال خوزستان",
  "Foolad Khuzestan": "فولاد خوزستان", "Mes Kerman": "مس کرمان", "Fajr Sepasi": "فجر سپاسی", "Khoshe Talaee": "خوشه طلایی", Persepolis: "پرسپولیس", Esteghlal: "استقلال", Sepahan: "سپاهان", Tractor: "تراکتور", "Tractor Sazi": "تراکتور", "Foolad": "فولاد", "Gol Gohar": "گل‌گهر",
  // National teams
  Iran: "ایران", "IR Iran": "ایران", Argentina: "آرژانتین", Brazil: "برزیل", France: "فرانسه", England: "انگلیس", Germany: "آلمان", Spain: "اسپانیا",
  Portugal: "پرتغال", Italy: "ایتالیا", Netherlands: "هلند", Belgium: "بلژیک", Croatia: "کرواسی", Uruguay: "اروگوئه", Colombia: "کلمبیا", Mexico: "مکزیک",
  USA: "آمریکا", Canada: "کانادا", Japan: "ژاپن", "South Korea": "کره جنوبی", Australia: "استرالیا", "Saudi Arabia": "عربستان", Qatar: "قطر", Iraq: "عراق",
  Morocco: "مراکش", Senegal: "سنگال", Egypt: "مصر", Tunisia: "تونس", Algeria: "الجزایر", Nigeria: "نیجریه", Turkey: "ترکیه", Switzerland: "سوئیس",
  Denmark: "دانمارک", Sweden: "سوئد", Poland: "لهستان", Serbia: "صربستان", Ukraine: "اوکراین", Scotland: "اسکاتلند", Wales: "ولز", Russia: "روسیه",
};

/** The Persian name of a team, or the name we were given when we don't know it. */
export const faTeamName = (name: string) => {
  const n = name.trim();
  // the backend writes clubs as "Sepahan FC" / "FC Porto": look the bare name up too
  return FA[n] ?? FA[n.replace(/\s+(FC|AFC|CF|SC)$/i, "").replace(/^(FC|AFC|CF|SC)\s+/i, "")] ?? name;
};
