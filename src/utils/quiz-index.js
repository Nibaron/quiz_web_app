// Alphabet index for quiz lists (like the A-Z bar in a phone's contacts app).

export const LATIN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

// Bangla alphabet in dictionary order: vowels, consonants, then ড় ঢ় য় ৎ ং ঃ ঁ
export const BANGLA_LETTERS = [
    'অ', 'আ', 'ই', 'ঈ', 'উ', 'ঊ', 'ঋ', 'এ', 'ঐ', 'ও', 'ঔ',
    'ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ', 'ট', 'ঠ', 'ড', 'ঢ', 'ণ',
    'ত', 'থ', 'দ', 'ধ', 'ন', 'প', 'ফ', 'ব', 'ভ', 'ম', 'য', 'র', 'ল', 'শ', 'ষ', 'স', 'হ',
    'ড়', 'ঢ়', 'য়', 'ৎ', 'ং', 'ঃ', 'ঁ',
];

export const FAVORITES_KEY = 'favorites';
export const OTHER_KEY = '#';

// id of a letter group in the page, used by the index bar to scroll to it
export const groupElementId = (key) => `quiz-group-${key}`;

// Index letter a title is filed under: A-Z, a Bangla letter, or "#" for digits and symbols
export const indexLetter = (title = '') => {
    const text = title.trim();
    // ড় ঢ় য় can be written as a letter plus a nukta (two characters)
    const two = text.slice(0, 2).normalize('NFC');
    if (BANGLA_LETTERS.includes(two)) return two;
    const first = text.charAt(0);
    if (BANGLA_LETTERS.includes(first)) return first;
    const upper = first.toUpperCase();
    return LATIN_LETTERS.includes(upper) ? upper : OTHER_KEY;
};

/** Letters to show in the index bar: the current language's alphabet first. */
export const indexLetters = (lang) => (
    lang === 'bn'
        ? [...BANGLA_LETTERS, ...LATIN_LETTERS, OTHER_KEY]
        : [...LATIN_LETTERS, ...BANGLA_LETTERS, OTHER_KEY]
);

/**
 * Groups quizzes for the list: saved (favorite) quizzes first, then one group per letter.
 * Titles in the current language's script come before the other script; inside a
 * group quizzes are in dictionary order.
 */
export const groupQuizzes = (quizzes, lang) => {
    const order = indexLetters(lang);
    const collator = new Intl.Collator(lang === 'bn' ? 'bn' : 'en', { numeric: true, sensitivity: 'base' });
    const byTitle = (a, b) => collator.compare(a?.title ?? '', b?.title ?? '');

    const favorites = quizzes.filter(quiz => quiz?.is_favorite).sort(byTitle);
    const groups = new Map();
    for (const quiz of quizzes) {
        if (quiz?.is_favorite) continue;
        const key = indexLetter(quiz?.title);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(quiz);
    }

    const result = favorites.length ? [{ key: FAVORITES_KEY, quizzes: favorites }] : [];
    for (const key of order) {
        if (groups.has(key)) result.push({ key, quizzes: groups.get(key).sort(byTitle) });
    }
    return result;
};
