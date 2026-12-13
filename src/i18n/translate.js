import en from './en.json';
import bn from './bn.json';

export const DICTIONARIES = { en, bn };
export const LANGUAGES = Object.keys(DICTIONARIES);
export const DEFAULT_LANGUAGE = 'en';
export const STORAGE_KEY = 'lang';

const lookup = (dict, path) => path.split('.').reduce((node, part) => node?.[part], dict);

export const formatNumber = (lang, value) =>
    new Intl.NumberFormat(DICTIONARIES[lang]?.meta?.numberLocale ?? 'en-US', { useGrouping: false }).format(value);

/**
 * t('quizCard.questions', { count: 3 }) -> "3 Questions" / Bangla equivalent.
 * - Falls back to English, then to the key itself.
 * - With a numeric `count`, uses `<key>_one` or `<key>_other` when they exist.
 * - Replaces {{name}} placeholders; numbers are shown in the language's digits.
 */
export const translate = (lang, key, vars = {}) => {
    const dict = DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANGUAGE];
    const fallback = DICTIONARIES[DEFAULT_LANGUAGE];

    let path = key;
    if (typeof vars.count === 'number') {
        const plural = `${key}_${vars.count === 1 ? 'one' : 'other'}`;
        if (lookup(dict, plural) !== undefined || lookup(fallback, plural) !== undefined) path = plural;
    }

    const template = lookup(dict, path) ?? lookup(fallback, path);
    if (typeof template !== 'string') return key;

    return template.replace(/\{\{(\w+)\}\}/g, (_, name) => {
        const value = vars[name];
        if (value === undefined || value === null) return '';
        return typeof value === 'number' ? formatNumber(lang, value) : String(value);
    });
};

/** 1 -> "1st" in English, the matching suffix in other languages. */
export const ordinal = (lang, rank) => {
    if (!Number.isFinite(rank) || rank <= 0) return '-';
    const table = (DICTIONARIES[lang] ?? DICTIONARIES[DEFAULT_LANGUAGE]).ordinal ?? {};
    const number = formatNumber(lang, rank);

    if (table.teens !== undefined) {
        // English style: 11th-13th, otherwise by last digit
        if (rank % 100 >= 11 && rank % 100 <= 13) return `${number}${table.teens}`;
        return `${number}${table[rank % 10] ?? table.other}`;
    }
    return `${number}${table[rank] ?? table.other}`;
};
