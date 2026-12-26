import React, { createContext, useContext, useEffect, useState } from "react";
import { AppTranslation } from "./types";
import { TRANSLATIONS_CORE } from "./translationsCore";
import { TRANSLATIONS_WORLD_A } from "./translationsWorldA";
import { TRANSLATIONS_WORLD_B } from "./translationsWorldB";

export const ALL_TRANSLATIONS: Record<string, AppTranslation> = {
  ...TRANSLATIONS_CORE,
  ...TRANSLATIONS_WORLD_A,
  ...TRANSLATIONS_WORLD_B,
};

export const APP_LANG_STORAGE_KEY = "guard_app_lang";

interface LanguageContextValue {
  lang: string;
  setAppLang: (code: string) => void;
  t: AppTranslation;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "ar",
  setAppLang: () => {},
  t: TRANSLATIONS_CORE.ar,
});

function readInitialLang(): string {
  try {
    const saved = localStorage.getItem(APP_LANG_STORAGE_KEY);
    if (saved && ALL_TRANSLATIONS[saved]) return saved;
    const rawProfile = localStorage.getItem("guard_offline_user_profile");
    if (rawProfile) {
      const parsed = JSON.parse(rawProfile);
      if (parsed?.language && ALL_TRANSLATIONS[parsed.language]) {
        return parsed.language;
      }
    }
  } catch {}
  return "ar";
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<string>(readInitialLang);

  const t = ALL_TRANSLATIONS[lang] || TRANSLATIONS_CORE.ar;

  const setAppLang = (code: string) => {
    const valid = ALL_TRANSLATIONS[code] ? code : "ar";
    setLangState(valid);
    try {
      localStorage.setItem(APP_LANG_STORAGE_KEY, valid);
    } catch {}
  };

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dir = t.dir;
      document.documentElement.lang = lang;
    }
  }, [lang, t.dir]);

  return (
    <LanguageContext.Provider value={{ lang, setAppLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
