import { useCallback, useEffect, useMemo, useState } from 'react';
import { LanguageContext } from './context';
import { DEFAULT_LANGUAGE, DICTIONARIES, formatNumber, LANGUAGES, ordinal, STORAGE_KEY, translate } from './translate';

const readSavedLanguage = () => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return LANGUAGES.includes(saved) ? saved : DEFAULT_LANGUAGE;
};

/**
 * Holds the current UI language (saved in localStorage) and gives
 * t(), n() and ordinal() to the app through useTranslation().
 */
export default function LanguageProvider({ children }) {
    const [lang, setLangState] = useState(readSavedLanguage);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, lang);
        document.documentElement.lang = lang;

        // Keep document title and description metadata aligned with the active language
        const { appTitle, appDescription } = DICTIONARIES[lang].meta;
        if (appTitle) document.title = appTitle;
        const descMeta = document.querySelector('meta[name="description"]');
        if (descMeta && appDescription) descMeta.setAttribute('content', appDescription);
    }, [lang]);

    const setLang = useCallback((next) => {
        if (LANGUAGES.includes(next)) setLangState(next);
    }, []);

    const value = useMemo(() => ({
        lang,
        setLang,
        languages: LANGUAGES.map(code => ({ code, ...DICTIONARIES[code].meta })),
        locale: DICTIONARIES[lang].meta.numberLocale,
        t: (key, vars) => translate(lang, key, vars),
        n: (number) => formatNumber(lang, number),
        ordinal: (rank) => ordinal(lang, rank),
    }), [lang, setLang]);

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
