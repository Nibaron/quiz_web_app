import { useEffect, useMemo, useState } from 'react';
import { App } from 'antd';

import QuizCard from './cards/quiz-card';
import QuizCardSkeleton from './cards/quiz-card-skeleton';
import EmptyState from './common/empty-state';
import SearchInput from './common/search-input';
import AlphabetIndex from './common/alphabet-index';
import useAxios from '../hooks/useAxios';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';
import { FAVORITES_KEY, OTHER_KEY, groupElementId, groupQuizzes, indexLetters } from '../utils/quiz-index';
import { HeartFilledIcon } from '../assets/icons';

const FILTERS = [
    { key: 'all', labelKey: 'quizBrowser.all' },
    { key: 'pending', labelKey: 'quizBrowser.notAttempted' },
    { key: 'completed', labelKey: 'quizBrowser.completed' },
];

const GRID = 'grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

// The letter bar appears once a list is long enough to need it
const MIN_QUIZZES_FOR_INDEX = 6;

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
    const { t, n, lang } = useTranslation();
    const { api } = useAxios();
    const { message } = App.useApp();
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const canSave = !isGuest && !isAdmin;

    // Saved quiz ids, updated right away when the heart is pressed
    const [favoriteIds, setFavoriteIds] = useState(() => new Set());
    useEffect(() => {
        setFavoriteIds(new Set(quizzes.filter(quiz => quiz?.is_favorite).map(quiz => quiz.id)));
    }, [quizzes]);

    const allQuizzes = useMemo(
        () => quizzes.map(quiz => ({ ...quiz, is_favorite: favoriteIds.has(quiz?.id) })),
        [quizzes, favoriteIds]
    );

    const setFavorite = (id, saved) => setFavoriteIds(prev => {
        const next = new Set(prev);
        if (saved) next.add(id); else next.delete(id);
        return next;
    });

    const toggleFavorite = async (quiz) => {
        const saved = !favoriteIds.has(quiz.id);
        setFavorite(quiz.id, saved);
        try {
            const url = `${import.meta.env.VITE_SERVER_BASE_URL}/quizzes/${encodeURIComponent(quiz.slug || quiz.id)}/favorite`;
            await (saved ? api.put(url) : api.delete(url));
        } catch {
            setFavorite(quiz.id, !saved);
            message.error(t('quizCard.saveError'));
        }
    };

    const completedCount = useMemo(
        () => quizzes.filter(quiz => quiz?.is_attempted).length,
        [quizzes]
    );

    const visibleQuizzes = useMemo(() => {
        const term = search.trim().toLowerCase();
        return allQuizzes.filter(quiz => {
            if (filter === 'completed' && !quiz?.is_attempted) return false;
            if (filter === 'pending' && quiz?.is_attempted) return false;
            if (!term) return true;
            return (
                quiz?.title?.toLowerCase().includes(term) ||
                quiz?.description?.toLowerCase().includes(term)
            );
        });
    }, [allQuizzes, filter, search]);

    const groups = useMemo(() => groupQuizzes(visibleQuizzes, lang), [visibleQuizzes, lang]);
    const showIndex = !loading && !error && visibleQuizzes.length >= MIN_QUIZZES_FOR_INDEX;
    const indexBarLetters = useMemo(
        () => (groups[0]?.key === FAVORITES_KEY ? [FAVORITES_KEY, ...indexLetters(lang)] : indexLetters(lang)),
        [groups, lang]
    );
    const availableLetters = useMemo(() => new Set(groups.map(group => group.key)), [groups]);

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

        const groupTitle = (key) => {
            if (key === FAVORITES_KEY) {
                return <><HeartFilledIcon className="text-rose-500" /> {t('quizBrowser.saved')}</>;
            }
            return key === OTHER_KEY ? t('quizBrowser.other') : key;
        };

        return (
            <div className="space-y-8">
                {groups.map(group => (
                    <section key={group.key} id={groupElementId(group.key)} className="scroll-mt-24">
                        <h4 className="mb-3 flex items-center gap-2 border-b border-primary-100 pb-1 font-display text-xl text-primary">
                            {groupTitle(group.key)}
                            <span className="text-xs font-normal text-muted">{n(group.quizzes.length)}</span>
                        </h4>
                        <div className={GRID}>
                            {group.quizzes.map(quiz => (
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
                                    isFavorite={quiz?.is_favorite}
                                    onToggleFavorite={canSave ? () => toggleFavorite(quiz) : undefined}
                                />
                            ))}
                        </div>
                    </section>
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

            {/* The letter bar sits beside the list and stays in view while the list scrolls */}
            <div className="flex gap-2 sm:gap-3">
                <div className="min-w-0 flex-1">{renderContent()}</div>
                {showIndex && (
                    <AlphabetIndex
                        letters={indexBarLetters}
                        available={availableLetters}
                        label={t('quizBrowser.indexLabel')}
                    />
                )}
            </div>
        </section>
    );
}
