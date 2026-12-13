/**
 * Admin breadcrumbs follow the way the admin navigated. A page reads the trail
 * it was opened with (location.state.crumbs) and passes its own trail on to the
 * pages it links to, so "Quizzes › React Basics — Results › Saad Hasan" means
 * exactly the clicks that led there.
 */

// Trail this page was opened with, or the default one
export const incomingCrumbs = (location, fallback) =>
    Array.isArray(location?.state?.crumbs) && location.state.crumbs.length > 0
        ? location.state.crumbs
        : fallback;

// Link state for leaving this page: its trail, with the current page made clickable
export const crumbsState = (items, location) => ({
    crumbs: items.map((item, index) =>
        index === items.length - 1
            ? { label: item.label, to: location.pathname, state: location.state }
            : item
    ),
});
