"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const en = {
  "nav.volunteer": "Volunteer",
  "nav.shelter": "Shelter",
  "nav.signin": "Sign in",
  "nav.signout": "Sign out",
  "home.weather.pre": "{now}°C in Delhi now, dropping to",
  "home.weather.post": "tonight",
  "home.title.pre": "Someone sleeping out in the ",
  "home.title.hl": "cold",
  "home.title.post": "?",
  "home.sub": "Report it in ten seconds. A volunteer nearby picks it up and gets them to the closest night shelter with a free bed.",
  "home.cta": "Report someone now",
  "home.help": "I want to help",
  "stat.open": "waiting for help",
  "stat.claimed": "volunteers on the way",
  "stat.rescued": "people sheltered today",
  "stat.beds": "free beds in {n} shelters",
  "step": "Step {n}",
  "step1.title": "Report",
  "step1.body": "Snap a photo and drop a pin. No sign up, takes ten seconds.",
  "step2.title": "A volunteer claims it",
  "step2.body": "Nearby volunteers see it on a live map. Only one can take it, so no one is left waiting twice.",
  "step3.title": "Bed booked",
  "step3.body": "They bring the person to the nearest shelter with a free bed, and you see it happen.",
  "call.pre": "If someone looks unwell or unresponsive, call",
  "call.post": "first.",
  "yours": "Your reports",
  "r.title": "Report someone in the cold",
  "r.sub": "No sign up needed. Only volunteers see the photo.",
  "r.locating": "Finding your location…",
  "r.located": "Location found",
  "r.needed": "Location needed",
  "r.accuracy": "Accurate to about {m} m",
  "r.stand": "Stand close to the person",
  "r.refresh": "Refresh",
  "r.retry": "Try again",
  "r.photo": "Add a photo",
  "r.photoHint": "Helps volunteers find the exact spot",
  "r.people": "How many people?",
  "r.peopleHint": "So the right number of beds get booked",
  "r.note": "Landmark or anything else that helps, e.g. under the flyover near gate 3",
  "r.send": "Send report",
  "r.sending": "Sending…",
  "r.call.pre": "Unresponsive or injured? Call",
  "r.sentTitle": "Report sent",
  "r.sentBody": "Volunteers nearby can see it now. You can follow what happens next.",
  "r.mergedTitle": "Already reported, thank you",
  "r.mergedBody": "Someone reported this spot in the last two hours. We added your sighting so volunteers know it's still urgent.",
  "r.follow": "Follow this report",
  "r.done": "Done",
  "r.nearest": "Nearest shelters with beds",
  "r.nearestHint": "If they can walk, you can point them to one of these.",
  "chip.elderly": "Elderly",
  "chip.child": "Child with them",
  "chip.blanket": "No blanket",
  "chip.unwell": "Looks unwell",
  "chip.woman": "Woman alone",
};

export type Key = keyof typeof en;

const hi: Record<Key, string> = {
  "nav.volunteer": "वॉलंटियर",
  "nav.shelter": "शेल्टर",
  "nav.signin": "साइन इन",
  "nav.signout": "साइन आउट",
  "home.weather.pre": "दिल्ली में अभी {now}°C, आज रात",
  "home.weather.post": "तक गिरेगा",
  "home.title.pre": "कोई ",
  "home.title.hl": "ठंड",
  "home.title.post": " में बाहर सो रहा है?",
  "home.sub": "दस सेकंड में रिपोर्ट करें। पास का कोई वॉलंटियर उन्हें सबसे नज़दीकी रैन बसेरे तक पहुँचाएगा जहाँ बिस्तर खाली है।",
  "home.cta": "अभी रिपोर्ट करें",
  "home.help": "वॉलंटियर बनें",
  "stat.open": "मदद का इंतज़ार",
  "stat.claimed": "वॉलंटियर रास्ते में",
  "stat.rescued": "आज शेल्टर पहुँचे",
  "stat.beds": "{n} शेल्टरों में खाली बिस्तर",
  "step": "चरण {n}",
  "step1.title": "रिपोर्ट करें",
  "step1.body": "फ़ोटो लें और लोकेशन भेजें। साइन अप की ज़रूरत नहीं, बस दस सेकंड।",
  "step2.title": "वॉलंटियर ज़िम्मेदारी लेता है",
  "step2.body": "पास के वॉलंटियर इसे लाइव मैप पर देखते हैं। इसे एक ही व्यक्ति ले सकता है, ताकि किसी को दोबारा इंतज़ार न करना पड़े।",
  "step3.title": "बिस्तर बुक",
  "step3.body": "वे उन्हें सबसे पास के खाली बिस्तर वाले शेल्टर तक ले जाते हैं, और आप यह होते हुए देखते हैं।",
  "call.pre": "अगर कोई बीमार या बेहोश लगे, तो पहले",
  "call.post": "पर कॉल करें।",
  "yours": "आपकी रिपोर्ट",
  "r.title": "ठंड में किसी की रिपोर्ट करें",
  "r.sub": "साइन अप की ज़रूरत नहीं। फ़ोटो सिर्फ़ वॉलंटियर देखते हैं।",
  "r.locating": "आपकी लोकेशन ढूँढ रहे हैं…",
  "r.located": "लोकेशन मिल गई",
  "r.needed": "लोकेशन चाहिए",
  "r.accuracy": "लगभग {m} मीटर तक सटीक",
  "r.stand": "उस व्यक्ति के पास खड़े होकर भेजें",
  "r.refresh": "फिर से",
  "r.retry": "दोबारा कोशिश करें",
  "r.photo": "फ़ोटो जोड़ें",
  "r.photoHint": "वॉलंटियर को सही जगह ढूँढने में मदद मिलती है",
  "r.people": "कितने लोग हैं?",
  "r.peopleHint": "ताकि उतने ही बिस्तर बुक हों",
  "r.note": "कोई निशानी या और जानकारी, जैसे गेट 3 के पास फ़्लाईओवर के नीचे",
  "r.send": "रिपोर्ट भेजें",
  "r.sending": "भेज रहे हैं…",
  "r.call.pre": "बेहोश या घायल? पहले",
  "r.sentTitle": "रिपोर्ट भेज दी गई",
  "r.sentBody": "पास के वॉलंटियर इसे अभी देख सकते हैं। आगे क्या होता है, आप देख सकते हैं।",
  "r.mergedTitle": "पहले ही रिपोर्ट हो चुकी है, धन्यवाद",
  "r.mergedBody": "पिछले दो घंटों में किसी ने इस जगह की रिपोर्ट की थी। हमने आपकी जानकारी जोड़ दी है ताकि वॉलंटियर जानें कि मामला अब भी ज़रूरी है।",
  "r.follow": "इस रिपोर्ट को देखें",
  "r.done": "ठीक है",
  "r.nearest": "खाली बिस्तर वाले नज़दीकी शेल्टर",
  "r.nearestHint": "अगर वे चल सकते हैं, तो उन्हें इनमें से किसी का रास्ता बता दें।",
  "chip.elderly": "बुज़ुर्ग",
  "chip.child": "साथ में बच्चा",
  "chip.blanket": "कंबल नहीं",
  "chip.unwell": "बीमार लग रहे",
  "chip.woman": "अकेली महिला",
};

type Lang = "en" | "hi";
type I18n = { lang: Lang; setLang: (l: Lang) => void; t: (k: Key, vars?: Record<string, string | number>) => string };

const I18nContext = createContext<I18n>({ lang: "en", setLang: () => {}, t: (k) => en[k] });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    if (localStorage.getItem("rb:lang") === "hi") setLangState("hi");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem("rb:lang", l);
    setLangState(l);
  }, []);

  const t = useCallback(
    (k: Key, vars: Record<string, string | number> = {}) =>
      (lang === "hi" ? hi : en)[k].replace(/\{(\w+)\}/g, (_, v) => String(vars[v] ?? "")),
    [lang],
  );

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export const useT = () => useContext(I18nContext);
