import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import useAxios from '../hooks/useAxios';
import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import QuizBrowser from '../components/quiz-browser';
import EmptyState from '../components/common/empty-state';
import Breadcrumb from '../components/common/breadcrumb';
import { BANNER_CLASS, categoryText, getCategoryTheme } from '../utils/category-theme';
import useTranslation from '../hooks/useTranslation';

function CategoryHero({ category, loading, isGuest }) {
    const { t, n } = useTranslation();
    if (loading) {
        return <div className="mb-8 h-40 animate-pulse rounded-2xl bg-primary-100" aria-hidden="true" />;
    }

    const theme = getCategoryTheme(category);
    const total = category?.quiz_count ?? 0;
    const completed = category?.completed_count ?? 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const { name, description } = categoryText(category, t);

    return (
        <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
            <div className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/30" />
            <div className="pointer-events-none absolute -bottom-20 right-40 h-40 w-40 rounded-full bg-white/20" />

            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                    <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-4xl shadow-sm" aria-hidden="true">
                        {category?.icon || '📚'}
                    </span>
                    <div>
                        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{name}</h1>
                        {description && (
                            <p className="mt-1 max-w-xl text-primary/70">{description}</p>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-3 md:items-end">
                    <div className="flex gap-3">
                        <div className="min-w-[6rem] rounded-lg bg-white/60 px-4 py-3 text-center">
                            <p className="text-2xl font-bold leading-none">{n(total)}</p>
                            <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('categoryPage.quizzes')}</p>
                        </div>
                        {!isGuest && (
                            <div className="min-w-[6rem] rounded-lg bg-white/60 px-4 py-3 text-center">
                                <p className="text-2xl font-bold leading-none">{n(completed)}</p>
                                <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('categoryPage.completed')}</p>
                            </div>
                        )}
                    </div>
                    {!isGuest && total > 0 && (
                        <div className="w-full md:w-64">
                            <div className="mb-1 flex justify-between text-xs text-primary/70">
                                <span>{t('categoryPage.progress')}</span>
                                <span>{n(progress)}%</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/70">
                                <div className={`h-full rounded-full transition-all duration-700 ${theme.bar}`} style={{ width: `${progress}%` }} />
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function CategoryPage() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const { auth } = useAuth();
    const { api } = useAxios();
    const { t } = useTranslation();
    const isGuest = !auth?.user;
    const isAdmin = auth?.user?.role === 'admin';

    const [category, setCategory] = useState(null);
    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        const fetchCategory = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get(
                    `${import.meta.env.VITE_SERVER_BASE_URL}/categories/${encodeURIComponent(slug)}`
                );
                if (response.status === 200) {
                    const loadedCategory = response?.data?.data?.category ?? null;
                    setCategory(loadedCategory);
                    setQuizzes(response?.data?.data?.quizzes ?? []);

                    // Old links use the category id: show the readable slug instead
                    if (loadedCategory?.slug && loadedCategory.slug !== slug) {
                        navigate(`/category/${loadedCategory.slug}`, { replace: true });
                    }
                }
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        fetchCategory();
    }, [api, slug, reloadKey, navigate]);

    const notFound = error?.response?.status === 404;
    const categoryName = category ? categoryText(category, t).name : null;

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                <Breadcrumb items={[{ label: categoryName ?? (loading ? '...' : t('common.category')) }]} />

                {notFound ? (
                    <div className="card p-6">
                        <EmptyState
                            icon="compass"
                            title={t('categoryPage.notFoundTitle')}
                            message={t('categoryPage.notFoundText')}
                            action={<Link to="/" className="btn-primary mt-4">{t('categoryPage.backToCategories')}</Link>}
                        />
                    </div>
                ) : (
                    <>
                        {!error && <CategoryHero category={category} loading={loading} isGuest={isGuest || isAdmin} />}

                        <QuizBrowser
                            quizzes={quizzes}
                            loading={loading}
                            error={error}
                            onRetry={() => setReloadKey(k => k + 1)}
                            isGuest={isGuest}
                            isAdmin={isAdmin}
                            categorySlug={category?.slug ?? slug}
                            title={categoryName ? t('categoryPage.quizzesTitle', { name: categoryName }) : t('categoryPage.quizzes')}
                            subtitle={t('categoryPage.subtitle')}
                            emptyMessage={t('categoryPage.empty')}
                        />
                    </>
                )}

                <Footer />
            </div>
        </main>
    );
}
