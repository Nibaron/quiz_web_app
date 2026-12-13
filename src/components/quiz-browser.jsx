import { useMemo, useState } from 'react';

import QuizCard from './cards/quiz-card';
import QuizCardSkeleton from './cards/quiz-card-skeleton';
import EmptyState from './common/empty-state';
import SearchInput from './common/search-input';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';

const FILTERS = [
    { key: 'all', labelKey: 'quizBrowser.all' },
    { key: 'pending', labelKey: 'quizBrowser.notAttempted' },
    { key: 'completed', labelKey: 'quizBrowser.completed' },
];

const GRID = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

/**
 * Quiz list with status filter tabs, search and loading / empty / error states.
 */
export default function QuizBrowser({
    quizzes = [],
    loading,
    error,
    onRetry,
    isGuest,
    isAdmin,
    categorySlug,
    title,
    subtitle,
    emptyMessage,
}) {
    const { t, n } = useTranslation();
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');

    const completedCount = useMemo(
        () => quizzes.filter(quiz => quiz?.is_attempted).length,
        [quizzes]
    );

    const visibleQuizzes = useMemo(() => {
        const term = search.trim().toLowerCase();
        return quizzes.filter(quiz => {
            if (filter === 'completed' && !quiz?.is_attempted) return false;
            if (filter === 'pending' && quiz?.is_attempted) return false;
            if (!term) return true;
            return (
                quiz?.title?.toLowerCase().includes(term) ||
                quiz?.description?.toLowerCase().includes(term)
            );
        });
    }, [quizzes, filter, search]);

    const countFor = (key) => {
        if (key === 'completed') return completedCount;
        if (key === 'pending') return quizzes.length - completedCount;
        return quizzes.length;
    };

    const renderContent = () => {
        if (loading) {
            return (
                <div className={GRID}>
                    {Array.from({ length: 4 }).map((_, idx) => <QuizCardSkeleton key={idx} />)}
                </div>
            );
        }

        if (error) {
            return (
                <EmptyState
                    icon="warning"
                    title={t('quizBrowser.loadError')}
                    message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                    action={onRetry && (
                        <button className="btn-primary mt-4" onClick={onRetry}>{t('common.tryAgain')}</button>
                    )}
                />
            );
        }

        if (quizzes.length === 0) {
            return <EmptyState title={t('quizBrowser.noQuizzesTitle')} message={emptyMessage ?? t('quizBrowser.noQuizzesText')} />;
        }

        if (visibleQuizzes.length === 0) {
            return (
                <EmptyState
                    icon="search"
                    title={t('quizBrowser.noMatchTitle')}
                    message={t('quizBrowser.noMatchText')}
                    action={
                        <button
                            className="btn-outline mt-4"
                            onClick={() => { setSearch(''); setFilter('all'); }}
                        >
                            {t('common.clearFilters')}
                        </button>
                    }
                />
            );
        }

        return (
            <div className={GRID}>
                {visibleQuizzes.map(quiz => (
                    <QuizCard
                        key={quiz?.id}
                        id={quiz?.id}
                        slug={quiz?.slug}
                        title={quiz?.title}
                        details={quiz?.description}
                        backgroundImg={quiz?.thumbnail}
                        is_attempted={quiz?.is_attempted}
                        totalQuestions={quiz?.total_questions}
                        totalAttempts={quiz?.total_attempts}
                        isGuest={isGuest}
                        isAdmin={isAdmin}
                        categorySlug={categorySlug}
                    />
                ))}
            </div>
        );
    };

    return (
        <section className="card p-5 sm:p-6">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h3 className="text-2xl font-bold text-primary">{title ?? t('categoryPage.quizzes')}</h3>
                    {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    {!isGuest && !isAdmin && (
                        <div className="flex rounded-lg bg-primary-50 p-1" role="tablist" aria-label={t('quizBrowser.filterLabel')}>
                            {FILTERS.map(({ key, labelKey }) => {
                                const active = filter === key;
                                return (
                                    <button
                                        key={key}
                                        role="tab"
                                        aria-selected={active}
                                        onClick={() => setFilter(key)}
                                        className={`flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${active
                                            ? 'bg-white text-primary shadow-sm'
                                            : 'text-muted hover:text-primary'
                                            }`}
                                    >
                                        {t(labelKey)}
                                        {!loading && (
                                            <span className={`ml-1.5 text-xs ${active ? 'text-secondary' : 'text-muted/70'}`}>
                                                {n(countFor(key))}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    <SearchInput
                        value={search}
                        onChange={setSearch}
                        placeholder={t('quizBrowser.search')}
                        label={t('quizBrowser.searchLabel')}
                    />
                </div>
            </div>

            {renderContent()}
        </section>
    );
}
