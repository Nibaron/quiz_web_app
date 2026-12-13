// Readable message from an axios error
// Pass t('common.networkError') as networkMessage to show it in the user's language
export const getErrorMessage = (error, fallback, networkMessage = 'Cannot reach the server. Please check your connection and try again.') => {
    if (!error?.response) return networkMessage;
    return error.response.data?.message || fallback;
};

// Classes for a text input / select / textarea, red when it has an error
export const inputClass = (hasError) =>
    `w-full rounded-lg border bg-white px-3 py-2.5 text-foreground placeholder:text-gray-400 focus:outline-none focus:ring-2 ${hasError
        ? 'border-danger focus:border-danger focus:ring-danger/20'
        : 'border-gray-200 focus:border-secondary focus:ring-secondary/20'
    }`;

export const EMAIL_PATTERN = {
    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    message: 'Enter a valid email address',
};

/**
 * Where to go after login: the page the user tried to open, or a sensible default.
 * Only same-app paths are accepted (no external redirects).
 */
export const getRedirectTarget = (from, role) => {
    const path = from?.pathname;
    if (typeof path === 'string' && path.startsWith('/') && !path.startsWith('//')
        && path !== '/login' && path !== '/register') {
        return `${path}${from.search ?? ''}${from.hash ?? ''}`;
    }
    return role === 'admin' ? '/admin/dashboard' : '/';
};
