import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import Question from '../components/common/question';
import { getQuestionStatus } from '../utils/question-status';
import { rankAttempts } from '../utils/attempt-score';
import CircularProgressBar from '../components/circular-progress-bar';
import EmptyState from '../components/common/empty-state';
import useQuizRoute from '../hooks/useQuizRoute';
import Breadcrumb from '../components/common/breadcrumb';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';
import { categoryText } from '../utils/category-theme';
import useAxios from '../hooks/useAxios';
import { useAuth } from '../hooks/useAuth';
import { BANNER_CLASS } from '../utils/category-theme';
import { adminQuizPath, adminQuizResultsPath } from '../utils/routes';
import { TrophyIcon } from '../assets/icons';

const FILTERS = [
    { key: 'all', labelKey: 'result.all' },
    { key: 'correct', labelKey: 'result.correct' },
    { key: 'wrong', labelKey: 'result.wrong' },
    { key: 'skipped', labelKey: 'result.skipped' },
];

const getMessage = (percentage) => {
    if (percentage >= 80) return { title: 'result.excellentTitle', text: 'result.excellentText' };
    if (percentage >= 50) return { title: 'result.goodTitle', text: 'result.goodText' };
    return { title: 'result.practiceTitle', text: 'result.practiceText' };
};


function StatBox({ value, label, tone = 'text-primary' }) {
    const { n } = useTranslation();
    return (
        <div className="rounded-lg bg-white/60 px-3 py-3 text-center">
            <p className={`text-2xl font-bold leading-none ${tone}`}>{n(value ?? 0)}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{label}</p>
        </div>
    );
}

function ResultSkeleton() {
    return (
        <div className="space-y-6 animate-pulse" aria-hidden="true">
            <div className="h-64 rounded-2xl bg-primary-100" />
            <div className="card p-6 space-y-4">
                <div className="h-6 w-1/3 rounded bg-gray-200" />
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-32 rounded-xl bg-gray-100" />)}
            </div>
        </div>
    );
}

export default function ResultPage() {
    const { quizKey, paths, syncUrl } = useQuizRoute('result');
    const { t, n } = useTranslation();
    const { api } = useAxios();
    const { auth } = useAuth();
    const navigate = useNavigate();

    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filter, setFilter] = useState('all');

    const userId = auth?.user?.id;
    const hasQuizKey = typeof quizKey === 'string' && quizKey.length > 0;

    useEffect(() => {
        if (!hasQuizKey) {
            setLoading(false);
            return;
        }
        const fetchResultData = async () => {
            try {
                setLoading(true);
                setError(null);
                const baseUrl = import.meta.env.VITE_SERVER_BASE_URL;
                const [attemptsResponse, quizResponse] = await Promise.all([
                    api.get(`${baseUrl}/quizzes/${quizKey}/attempts`),
                    api.get(`${baseUrl}/quizzes/${quizKey}`),
                ]);

                const attemptsData = attemptsResponse?.data?.data ?? {};
                const quizData = quizResponse?.data?.data ?? {};
                const attempts = attemptsData.attempts ?? [];
                const userAttempt = attempts.find(attempt => attempt?.user?.id === userId);

                syncUrl(attemptsData.quiz ?? quizData);

                if (!userAttempt) {
                    setResult({ notAttempted: true, quiz: attemptsData.quiz ?? quizData });
                    return;
                }

                const submitted = Object.fromEntries(
                    (userAttempt.submitted_answers ?? []).map(item => [item.question_id, item.answer])
                );
                const questions = (quizData.questions ?? []).map(question => ({
                    ...question,
                    submittedAnswer: submitted[question.id] || null,
                    status: getQuestionStatus(question.correctAnswer, submitted[question.id]),
                }));

                const count = (status) => questions.filter(q => q.status === status).length;
                const marks = questions
                    .filter(q => q.status === 'correct')
                    .reduce((sum, q) => sum + (q.marks || 0), 0);

                // Same ranking as the leaderboard (equal scores share a rank)
                const myRank = rankAttempts(attempts).find(attempt => attempt?.user?.id === userId)?.rank;

                setResult({
                    quiz: attemptsData.quiz,
                    stats: attemptsData.stats,
                    questions,
                    marks,
                    correct: count('correct'),
                    wrong: count('wrong'),
                    skipped: count('skipped'),
                    rank: myRank,
                    participants: attempts.length,
                });
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };

        fetchResultData();
        // syncUrl is left out on purpose: fixing the URL must not reload the result
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [quizKey, hasQuizKey, api, userId]);

    const totalMarks = result?.quiz?.total_marks ?? 0;
    const percentage = totalMarks > 0 ? (result?.marks / totalMarks) * 100 : 0;
    const message = getMessage(percentage);

    const visibleQuestions = useMemo(() => {
        const questions = result?.questions ?? [];
        return filter === 'all' ? questions : questions.filter(q => q.status === filter);
    }, [result, filter]);

    const countFor = (key) => (key === 'all' ? result?.questions?.length ?? 0 : result?.[key] ?? 0);

    const goToLeaderboard = () => navigate(paths.leaderboard);

    const renderBody = () => {
        if (!hasQuizKey) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="compass"
                        title={t('quiz.noQuizTitle')}
                        message={t('result.noQuizText')}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.browseCategories')}</Link>}
                    />
                </div>
            );
        }

        if (loading) return <ResultSkeleton />;

        if (error) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="warning"
                        title={t('result.loadError')}
                        message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.backToHome')}</Link>}
                    />
                </div>
            );
        }

        if (result?.notAttempted && auth?.user?.role === 'admin' && result?.quiz?.id) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="shield"
                        title={t('adminView.quizTitle')}
                        message={t('adminView.quizText')}
                        action={
                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                                <Link to={adminQuizResultsPath(result.quiz.slug || result.quiz.id)} className="btn-primary">{t('adminView.viewResults')}</Link>
                                <Link to={adminQuizPath(result.quiz.slug || result.quiz.id)} className="btn-outline">{t('adminView.manageQuiz')}</Link>
                            </div>
                        }
                    />
                </div>
            );
        }

        if (result?.notAttempted) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="form"
                        title={t('result.notTakenTitle')}
                        message={t('result.notTakenText')}
                        action={<Link to={paths.quiz} className="btn-primary mt-4">{t('result.startQuiz')}</Link>}
                    />
                </div>
            );
        }

        return (
            <>
                {/* Score summary */}
                <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
                    <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />
                    <div className="pointer-events-none absolute -bottom-20 left-1/4 h-48 w-48 rounded-full bg-white/20" />

                    <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
                            <CircularProgressBar percentage={percentage} label={t('result.score')} formatNumber={n} />
                            <div>
                                <p className="text-sm font-semibold uppercase tracking-wide text-primary/60">{result?.quiz?.title}</p>
                                <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t(message.title)}</h1>
                                <p className="mt-1 text-primary/70">{t(message.text)}</p>
                                <p className="mt-3 text-lg">
                                    {t('result.scored', { marks: result?.marks ?? 0, total: totalMarks })}
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col gap-4 lg:w-[26rem]">
                            <div className="grid grid-cols-4 gap-2">
                                <StatBox value={result?.questions?.length ?? 0} label={t('result.total')} />
                                <StatBox value={result?.correct} label={t('result.correct')} tone="text-success" />
                                <StatBox value={result?.wrong} label={t('result.wrong')} tone="text-danger" />
                                <StatBox value={result?.skipped} label={t('result.skipped')} tone="text-amber-600" />
                            </div>

                            <div className="flex items-center justify-between rounded-lg bg-white/60 px-4 py-3 text-sm">
                                <span className="font-semibold">
                                    {t('result.rank', { rank: result?.rank ?? 0, total: result?.participants ?? 0 })}
                                </span>
                                {result?.stats?.average_score !== undefined && (
                                    <span className="text-primary/70">
                                        {t('result.average', { average: Math.round(Number(result.stats.average_score)), total: totalMarks })}
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-col gap-2 sm:flex-row">
                                <button type="button" className="btn-primary flex-1" onClick={goToLeaderboard}>
                                    <TrophyIcon /> {t('result.viewLeaderboard')}
                                </button>
                                <Link to={paths.category} className="btn-outline flex-1 bg-white/60">
                                    {t('result.browseMore')}
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Answer review */}
                <section className="card p-5 sm:p-6">
                    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-2xl font-bold text-primary">{t('result.reviewTitle')}</h2>
                            <p className="text-sm text-muted">{t('result.reviewSubtitle')}</p>
                        </div>

                        <div className="flex overflow-x-auto rounded-lg bg-primary-50 p-1" role="tablist" aria-label={t('result.filterLabel')}>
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
                                        <span className={`ml-1.5 text-xs ${active ? 'text-secondary' : 'text-muted/70'}`}>{n(countFor(key))}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {visibleQuestions.length === 0 ? (
                        <EmptyState
                            icon={filter === 'wrong' ? 'target' : 'inbox'}
                            title={filter === 'wrong' ? t('result.noWrongTitle') : t('result.nothingTitle')}
                            message={t('result.tryAnotherFilter')}
                        />
                    ) : (
                        <div className="space-y-4">
                            {visibleQuestions.map(question => (
                                <Question
                                    key={question.id}
                                    index={result.questions.indexOf(question) + 1}
                                    title={question.question}
                                    options={question.options}
                                    answer={question.correctAnswer}
                                    submitted_answer={question.submittedAnswer}
                                    marks={question.marks}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </>
        );
    };

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                <Breadcrumb
                    items={[
                        { label: result?.quiz?.category ? categoryText(result.quiz.category, t).name : t('common.category'), to: paths.category },
                        { label: result?.quiz?.title ?? t('common.quiz') },
                        { label: t('result.crumb') },
                    ]}
                />

                {renderBody()}

                <Footer />
            </div>
        </main>
    );
}
