// All categories share the app's light brand theme (soft lavender + violet accent),
// so category screens look the same as the rest of the app.
const BRAND_THEME = {
    gradient: 'from-primary-100 via-primary-200 to-primary-300',
    soft: 'bg-primary-50',
    text: 'text-secondary',
    bar: 'bg-secondary',
};

export const UNCATEGORIZED_ID = 'uncategorized';

// Kept as a function so a per-category theme can be added later in one place
export const getCategoryTheme = () => BRAND_THEME;

// Shared class for the big light banners (welcome, guest, category hero)
export const BANNER_CLASS =
    'relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-100 via-primary-200 to-primary-300 text-primary';

// Name and description to show for a category; the "Others" pseudo category is translated
export const categoryText = (category, t) => {
    if (category?.id === UNCATEGORIZED_ID || category?.slug === 'others') {
        return { name: t('common.others'), description: t('common.othersDescription') };
    }
    return { name: category?.name, description: category?.description };
};
