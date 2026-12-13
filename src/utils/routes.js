// Single place that builds the app's URLs, so paths stay consistent everywhere.
// Quizzes without a category live under the "others" pseudo category.

export const OTHERS_SLUG = 'others';

const slugOf = (categorySlug) => encodeURIComponent(categorySlug || OTHERS_SLUG);

export const categoryPath = (categorySlug) => `/category/${slugOf(categorySlug)}`;

export const quizPath = (categorySlug, quizSlug) =>
    `${categoryPath(categorySlug)}/quiz/${encodeURIComponent(quizSlug)}`;

export const resultPath = (categorySlug, quizSlug) => `${quizPath(categorySlug, quizSlug)}/result`;

export const leaderboardPath = (categorySlug, quizSlug) => `${quizPath(categorySlug, quizSlug)}/leaderboard`;

// Short link that works without knowing the category; it redirects to the full URL
export const shortQuizPath = (quizSlug, view = '') =>
    `/quiz/${encodeURIComponent(quizSlug)}${view ? `/${view}` : ''}`;

// Builds the same kind of URL for a given view: '' (quiz), 'result' or 'leaderboard'
export const quizViewPath = (categorySlug, quizSlug, view = '') => {
    if (view === 'result') return resultPath(categorySlug, quizSlug);
    if (view === 'leaderboard') return leaderboardPath(categorySlug, quizSlug);
    return quizPath(categorySlug, quizSlug);
};

// Admin
export const ADMIN_DASHBOARD_PATH = '/admin/dashboard';
export const ADMIN_NEW_QUIZ_PATH = '/admin/quizzes/new';
export const adminQuizPath = (quizId) => `/admin/quizzes/${encodeURIComponent(quizId)}`;
export const adminQuizResultsPath = (quizId) => `${adminQuizPath(quizId)}/results`;
export const ADMIN_USERS_PATH = '/admin/users';
export const adminUserPath = (userId) => `${ADMIN_USERS_PATH}/${encodeURIComponent(userId)}`;
