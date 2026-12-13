import { useContext } from 'react';
import { LanguageContext } from '../i18n/context';

/**
 * const { t, n, ordinal, lang, setLang, locale } = useTranslation();
 * t('home.exploreTitle'), t('quizCard.questions', { count: 5 }), n(42), ordinal(2)
 */
export default function useTranslation() {
    const context = useContext(LanguageContext);
    if (!context) throw new Error('useTranslation must be used inside <LanguageProvider>');
    return context;
}
