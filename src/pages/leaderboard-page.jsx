import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import Avatar from '../components/common/avatar';
import EmptyState from '../components/common/empty-state';
import useAxios from '../hooks/useAxios';
import { useAuth } from '../hooks/useAuth';
import useQuizRoute from '../hooks/useQuizRoute';
import Breadcrumb from '../components/common/breadcrumb';
import { rankAttempts } from '../utils/attempt-score';
import { BANNER_CLASS, categoryText } from '../utils/category-theme';
import { adminQuizResultsPath } from '../utils/routes';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';
import { TrophyIcon, UiIcon } from '../assets/icons';

const INITIAL_VISIBLE = 10;
const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

/* ---------- Building blocks ---------- */

function PodiumSpot({ entry, place, totalMarks, isMe }) {
    const { t, n } = useTranslation();
    // Visual order on screen is 2nd, 1st, 3rd; 1st is the tallest
    const heights = { 1: 'h-32 sm:h-40', 2: 'h-24 sm:h-28', 3: 'h-20 sm:h-24' };
    const tones = { 1: 'from-primary-200 to-primary-300', 2: 'from-primary-100 to-primary-200', 3: 'from-primary-50 to-primary-100' };

    if (!entry) return <div className="flex-1" />;

    return (
        <div className="flex flex-1 flex-col items-center">
            <div className="relative mb-2">
                <Avatar
                    name={entry.user?.full_name}
                    src={entry.user?.avatar}
                    size={place === 1 ? 'xl' : 'lg'}
                    className={`ring-4 ${isMe ? 'ring-secondary' : 'ring-white'} shadow-md`}
                />
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-2xl" aria-hidden="true">
                    {MEDALS[entry.rank] ?? ''}
                </span>
            </div>
            <p className="mt-2 max-w-full truncate px-1 text-center text-sm font-semibold text-primary sm:text-base" title={entry.user?.full_name}>
                {entry.user?.full_name}{isMe && <span className="text-secondary"> ({t('common.you')})</span>}
            </p>
            <p className="text-xs text-muted">{t('leaderboard.marks', { score: entry.score, total: totalMarks })}</p>
            <div
                className={`mt-2 flex w-full items-start justify-center rounded-t-xl bg-gradient-to-b pt-3 ${heights[place]} ${tones[place]}`}
            >
                <span className="font-display text-3xl text-primary/70 sm:text-4xl">{n(entry.rank)}</span>
            </div>
        </div>
    );
}

function RankRow({ entry, totalMarks, isMe }) {
    const { t, n } = useTranslation();
    const percentage = totalMarks > 0 ? Math.round((entry.score / totalMarks) * 100) : 0;

    return (
        <li
            className={`flex items-center gap-3 rounded-xl px-3 py-3 sm:gap-4 sm:px-4 ${isMe
                ? 'bg-primary-50 ring-2 ring-secondary'
                : 'hover:bg-primary-50/60'
                }`}
            aria-current={isMe ? 'true' : undefined}
        >
            <span className="flex w-10 shrink-0 justify-center text-lg font-bold text-primary">
                {MEDALS[entry.rank] ?? `#${n(entry.rank)}`}
            </span>
            <Avatar name={entry.user?.full_name} src={entry.user?.avatar} size="md" />
            <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-primary">
                    {entry.user?.full_name}
                    {isMe && <span className="badge ml-2 bg-secondary text-white">{t('common.you')}</span>}
                </p>
                <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 w-full max-w-[12rem] overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-secondary" style={{ width: `${percentage}%` }} />
                    </div>
                    <span className="hidden text-xs text-muted sm:inline">
                        {t('leaderboard.rowStats', { correct: entry.correct, wrong: entry.wrong })}
                    </span>
                </div>
            </div>
            <div className="shrink-0 text-right">
                <p className="text-lg font-bold leading-none text-primary">{n(entry.score)}</p>
                <p className="text-xs text-muted">/ {n(totalMarks)}</p>
            </div>
        </li>
    );
}

function MyPositionCard({ me, participants, totalMarks, paths, isAdmin, quizId }) {
    const { t, n, ordinal } = useTranslation();
    if (!me && isAdmin) {
        return (
            <div className="card p-6 text-center">
                <p className="text-4xl text-secondary" aria-hidden="true"><UiIcon name="shield" /></p>
                <h3 className="mt-2 text-lg font-semibold text-primary">{t('adminView.positionTitle')}</h3>
                <p className="mt-1 text-sm text-muted">{t('adminView.positionText')}</p>
                {quizId && <Link to={adminQuizResultsPath(quizId)} className="btn-primary mt-4">{t('adminView.viewResults')}</Link>}
            </div>
        );
    }
    if (!me) {
        return (
            <div className="card p-6 text-center">
                <p className="text-4xl text-secondary" aria-hidden="true"><UiIcon name="form" /></p>
                <h3 className="mt-2 text-lg font-semibold text-primary">{t('leaderboard.notOnBoardTitle')}</h3>
                <p className="mt-1 text-sm text-muted">{t('leaderboard.notOnBoardText')}</p>
                <Link to={paths.quiz} className="btn-primary mt-4">{t('leaderboard.startQuiz')}</Link>
            </div>
        );
    }

    const percentage = totalMarks > 0 ? Math.round((me.score / totalMarks) * 100) : 0;
    // Share of participants with a lower or equal rank (e.g. "Top 20%")
    const topPercent = participants > 0 ? Math.max(1, Math.round((me.position / participants) * 100)) : 0;

    return (
        <div className="card p-6">
            <p className="text-sm font-semibold uppercase tracking-wide text-muted">{t('leaderboard.yourPosition')}</p>
            <div className="mt-4 flex items-center gap-4">
                <Avatar name={me.user?.full_name} src={me.user?.avatar} size="lg" className="ring-4 ring-primary-100" />
                <div>
                    <p className="font-display text-4xl leading-none text-primary">{ordinal(me.rank)}</p>
                    <p className="mt-1 text-sm text-muted">
                        {t('leaderboard.outOf', { count: participants })} · <span className="font-semibold text-secondary">{t('leaderboard.top', { percent: topPercent })}</span>
                    </p>
                </div>
            </div>

            <div className="mt-5">
                <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold text-primary">{t('leaderboard.marks', { score: me.score, total: totalMarks })}</span>
                    <span className="text-muted">{n(percentage)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-primary-50">
                    <div className="h-full rounded-full bg-secondary" style={{ width: `${percentage}%` }} />
                </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-success-light/60 py-2">
                    <p className="text-xl font-bold text-success">{n(me.correct)}</p>
                    <p className="text-xs text-muted">{t('leaderboard.correct')}</p>
                </div>
                <div className="rounded-lg bg-danger-light/60 py-2">
                    <p className="text-xl font-bold text-danger">{n(me.wrong)}</p>
                    <p className="text-xs text-muted">{t('leaderboard.wrong')}</p>
                </div>
                <div className="rounded-lg bg-amber-100/60 py-2">
                    <p className="text-xl font-bold text-amber-600">{n(me.skipped)}</p>
                    <p className="text-xs text-muted">{t('leaderboard.skipped')}</p>
                </div>
            </div>

            <Link to={paths.result} className="btn-outline mt-5 w-full">{t('leaderboard.reviewMine')}</Link>
        </div>
    );
}

function LeaderboardSkeleton() {
    return (
        <div className="space-y-6 animate-pulse" aria-hidden="true">
            <div className="h-36 rounded-2xl bg-primary-100" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="card h-80 lg:col-span-1" />
                <div className="card space-y-3 p-6 lg:col-span-2">
                    {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-gray-100" />)}
                </div>
            </div>
        </div>
    );
}

/* ---------- Page ---------- */

export default function LeaderBoardPage() {
    const { quizKey, paths, syncUrl } = useQuizRoute('leaderboard');
    const { t, n } = useTranslation();
    const { api } = useAxios();
    const { auth } = useAuth();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showAll, setShowAll] = useState(false);

    const userId = auth?.user?.id;
    const hasQuizKey = typeof quizKey === 'string' && quizKey.length > 0;

    useEffect(() => {
        if (!hasQuizKey) {
            setLoading(false);
            return;
        }
        const fetchLeaderboard = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await api.get(`${import.meta.env.VITE_SERVER_BASE_URL}/quizzes/${quizKey}/attempts`);
                setData(response?.data?.data ?? null);
                syncUrl(response?.data?.data?.quiz);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        fetchLeaderboard();
        // syncUrl is left out on purpose: fixing the URL must not reload the leaderboard
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [api, quizKey, hasQuizKey]);

    const ranked = useMemo(
        () => rankAttempts(data?.attempts ?? []).map((entry, index) => ({ ...entry, position: index + 1 })),
        [data]
    );
    const me = ranked.find(entry => entry.user?.id === userId);
    const totalMarks = data?.quiz?.total_marks ?? 0;
    const podium = ranked.slice(0, 3);
    const visible = showAll ? ranked : ranked.slice(0, INITIAL_VISIBLE);
    const meIsHidden = me && !visible.some(entry => entry.id === me.id);

    const renderBody = () => {
        if (!hasQuizKey) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="compass"
                        title={t('quiz.noQuizTitle')}
                        message={t('leaderboard.noQuizText')}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.browseCategories')}</Link>}
                    />
                </div>
            );
        }

        if (loading) return <LeaderboardSkeleton />;

        if (error) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="warning"
                        title={t('leaderboard.loadError')}
                        message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.backToHome')}</Link>}
                    />
                </div>
            );
        }

        return (
            <>
                {/* Summary banner */}
                <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
                    <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />
                    <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-wide text-primary/60"><TrophyIcon /> {t('leaderboard.label')}</p>
                            <h1 className="font-display text-3xl leading-tight sm:text-4xl">{data?.quiz?.title}</h1>
                            {data?.quiz?.description && (
                                <p className="mt-1 max-w-xl text-primary/70 line-clamp-2">{data.quiz.description}</p>
                            )}
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="min-w-[6rem] rounded-lg bg-white/60 px-4 py-3 text-center">
                                <p className="text-2xl font-bold leading-none">{n(ranked.length)}</p>
                                <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('leaderboard.players')}</p>
                            </div>
                            <div className="min-w-[6rem] rounded-lg bg-white/60 px-4 py-3 text-center">
                                <p className="text-2xl font-bold leading-none">{n(ranked[0]?.score ?? 0)}</p>
                                <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('leaderboard.topScore')}</p>
                            </div>
                            <div className="min-w-[6rem] rounded-lg bg-white/60 px-4 py-3 text-center">
                                <p className="text-2xl font-bold leading-none">{n(Math.round(Number(data?.stats?.average_score ?? 0)))}</p>
                                <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{t('leaderboard.average')}</p>
                            </div>
                        </div>
                    </div>
                </section>

                {ranked.length === 0 ? (
                    <div className="card p-6">
                        <EmptyState
                            icon="flag"
                            title={t('leaderboard.noOneTitle')}
                            message={t('leaderboard.noOneText')}
                            action={<Link to={paths.quiz} className="btn-primary mt-4">{t('leaderboard.startQuiz')}</Link>}
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        {/* Your position */}
                        <aside className="lg:sticky lg:top-20 lg:h-fit">
                            <MyPositionCard me={me} participants={ranked.length} totalMarks={totalMarks} paths={paths} isAdmin={auth?.user?.role === 'admin'} quizId={data?.quiz?.slug || data?.quiz?.id} />
                        </aside>

                        <div className="space-y-6 lg:col-span-2">
                            {/* Podium */}
                            <section className="card px-4 pt-6 sm:px-8">
                                <h2 className="mb-6 text-xl font-bold text-primary">{t('leaderboard.topPerformers')}</h2>
                                <div className="flex items-end gap-2 sm:gap-4">
                                    <PodiumSpot entry={podium[1]} place={2} totalMarks={totalMarks} isMe={podium[1]?.id === me?.id} />
                                    <PodiumSpot entry={podium[0]} place={1} totalMarks={totalMarks} isMe={podium[0]?.id === me?.id} />
                                    <PodiumSpot entry={podium[2]} place={3} totalMarks={totalMarks} isMe={podium[2]?.id === me?.id} />
                                </div>
                            </section>

                            {/* Full ranking */}
                            <section className="card p-4 sm:p-6">
                                <div className="mb-4 flex items-center justify-between">
                                    <h2 className="text-xl font-bold text-primary">{t('leaderboard.allRankings')}</h2>
                                    <span className="text-sm text-muted">{t('leaderboard.playersCount', { count: ranked.length })}</span>
                                </div>

                                <ul className="space-y-1">
                                    {visible.map(entry => (
                                        <RankRow key={entry.id} entry={entry} totalMarks={totalMarks} isMe={entry.id === me?.id} />
                                    ))}
                                </ul>

                                {meIsHidden && (
                                    <>
                                        <div className="my-2 flex items-center gap-2 px-4 text-xs text-muted">
                                            <span className="h-px flex-1 bg-gray-200" /> {t('leaderboard.yourPosition')} <span className="h-px flex-1 bg-gray-200" />
                                        </div>
                                        <ul>
                                            <RankRow entry={me} totalMarks={totalMarks} isMe />
                                        </ul>
                                    </>
                                )}

                                {ranked.length > INITIAL_VISIBLE && (
                                    <button
                                        type="button"
                                        className="btn-ghost mt-4 w-full"
                                        onClick={() => setShowAll(prev => !prev)}
                                    >
                                        {showAll ? t('leaderboard.showLess') : t('leaderboard.showAll', { count: ranked.length })}
                                    </button>
                                )}
                            </section>
                        </div>
                    </div>
                )}
            </>
        );
    };

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                <Breadcrumb
                    items={[
                        { label: data?.quiz?.category ? categoryText(data.quiz.category, t).name : t('common.category'), to: paths.category },
                        { label: data?.quiz?.title ?? t('common.quiz'), to: paths.result },
                        { label: t('leaderboard.crumb') },
                    ]}
                />

                {renderBody()}

                <Footer />
            </div>
        </main>
    );
}
