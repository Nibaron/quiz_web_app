import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import useAxios from '../hooks/useAxios';
import Welcome from '../components/welcome';
import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import CategoryCard from '../components/cards/category-card';
import CategoryCardSkeleton from '../components/cards/category-card-skeleton';
import EmptyState from '../components/common/empty-state';
import SearchInput from '../components/common/search-input';
import { BANNER_CLASS } from '../utils/category-theme';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';

const GRID = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function GuestBanner({ total, loading }) {
    const { t, n } = useTranslation();
    return (
        <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />

            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="font-display text-3xl">{t('home.guestTitle')}</h2>
                    <p className="mt-1 text-primary/70">
                        <Link to="/login" className="underline-offset-4 hover:text-secondary hover:underline">{t('home.guestText')}</Link>
                    </p>
                </div>
                {!loading && total > 0 && (
                    <div className="rounded-lg bg-white/60 px-5 py-3 text-center">
                        <p className="text-3xl font-bold leading-none">{n(total)}</p>
                        <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('home.quizzesAvailable')}</p>
                    </div>
                )}
            </div>
        </section>
    );
}

// Admins see the site as users do, without personal progress
function AdminBanner({ name, total, loading }) {
    const { t, n } = useTranslation();
    return (
        <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="font-display text-3xl">{t('adminView.homeTitle', { name })}</h2>
                    <p className="mt-1 text-primary/70">{t('adminView.homeText')}</p>
                </div>
                <div className="flex items-center gap-3">
                    {!loading && total > 0 && (
                        <div className="rounded-lg bg-white/60 px-5 py-3 text-center">
                            <p className="text-3xl font-bold leading-none">{n(total)}</p>
                            <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('home.quizzesAvailable')}</p>
                        </div>
                    )}
                    <Link to="/admin/dashboard" className="btn-primary">{t('adminView.openDashboard')}</Link>
                </div>
            </div>
        </section>
    );
}

const HomePage = () => {
    const { auth } = useAuth();
    const { api } = useAxios();
    const { t } = useTranslation();
    const isGuest = !auth?.user;
    const isAdmin = auth?.user?.role === 'admin';

    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [search, setSearch] = useState('');

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get(`${import.meta.env.VITE_SERVER_BASE_URL}/categories`);
                if (response.status === 200) {
                    setCategories(response?.data?.data ?? []);
                }
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        fetchCategories();
    }, [api, reloadKey]);

    const totals = useMemo(() => categories.reduce(
        (acc, category) => ({
            quizzes: acc.quizzes + (category?.quiz_count ?? 0),
            completed: acc.completed + (category?.completed_count ?? 0),
        }),
        { quizzes: 0, completed: 0 }
    ), [categories]);

    // Categories with the most quizzes come first (ties keep the server's name order)
    const sortedCategories = useMemo(
        () => [...categories].sort((a, b) => (b?.quiz_count ?? 0) - (a?.quiz_count ?? 0)),
        [categories]
    );

    const visibleCategories = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return sortedCategories;
        return sortedCategories.filter(category =>
            category?.name?.toLowerCase().includes(term) ||
            category?.description?.toLowerCase().includes(term)
        );
    }, [sortedCategories, search]);

    const renderContent = () => {
        if (loading) {
            return (
                <div className={GRID}>
                    {Array.from({ length: 4 }).map((_, idx) => <CategoryCardSkeleton key={idx} />)}
                </div>
            );
        }

        if (error) {
            return (
                <EmptyState
                    icon="warning"
                    title={t('home.loadError')}
                    message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                    action={
                        <button className="btn-primary mt-4" onClick={() => setReloadKey(k => k + 1)}>
                            {t('common.tryAgain')}
                        </button>
                    }
                />
            );
        }

        if (categories.length === 0) {
            return (
                <EmptyState
                    title={t('home.noCategoriesTitle')}
                    message={t('home.noCategoriesText')}
                />
            );
        }

        if (visibleCategories.length === 0) {
            return (
                <EmptyState
                    icon="search"
                    title={t('home.noMatchTitle')}
                    message={t('home.noMatchText')}
                    action={
                        <button className="btn-outline mt-4" onClick={() => setSearch('')}>
                            {t('common.clearSearch')}
                        </button>
                    }
                />
            );
        }

        return (
            <div className={GRID}>
                {visibleCategories.map(category => (
                    <CategoryCard key={category.id} category={category} isGuest={isGuest || isAdmin} />
                ))}
            </div>
        );
    };

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                {isGuest
                    ? <GuestBanner total={totals.quizzes} loading={loading} />
                    : isAdmin
                        ? <AdminBanner name={auth.user.full_name?.split(' ')[0]} total={totals.quizzes} loading={loading} />
                        : <Welcome total={totals.quizzes} completed={totals.completed} />}

                <section className="card p-5 sm:p-6">
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="text-2xl font-bold text-primary">{t('home.exploreTitle')}</h3>
                            <p className="text-sm text-muted">{t('home.exploreSubtitle')}</p>
                        </div>
                        <SearchInput
                            value={search}
                            onChange={setSearch}
                            placeholder={t('home.searchCategories')}
                            label={t('home.searchCategoriesLabel')}
                        />
                    </div>

                    {renderContent()}
                </section>

                <Footer />
            </div>
        </main>
    )
}

export default HomePage;
