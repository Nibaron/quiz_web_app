import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import EmptyState from '../components/common/empty-state';
import ConfirmDialog from '../components/common/confirm-dialog';
import useAxios from '../hooks/useAxios';
import { initialState, QuizReducer } from '../reducers/attend-quiz-reducer';
import { actions } from '../actions';
import useQuizRoute from '../hooks/useQuizRoute';
import Breadcrumb from '../components/common/breadcrumb';
import useTranslation from '../hooks/useTranslation';
import { getErrorMessage } from '../utils/form-helpers';
import { categoryText } from '../utils/category-theme';
import { useAuth } from '../hooks/useAuth';
import { adminQuizPath, adminQuizResultsPath } from '../utils/routes';
import { ArrowLeftIcon, ChevronRightIcon } from '../assets/icons';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/* ---------- Small building blocks ---------- */

function OptionCard({ letter, text, selected, onSelect }) {
    return (
        <button
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={onSelect}
            className={`group flex w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-lg transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 ${selected
                ? 'border-secondary bg-primary-50 shadow-sm'
                : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-50/50'
                }`}
        >
            <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition-colors ${selected
                    ? 'bg-secondary text-white'
                    : 'bg-primary-100 text-primary group-hover:bg-primary-200'
                    }`}
                aria-hidden="true"
            >
                {letter}
            </span>
            <span className={`flex-1 ${selected ? 'font-semibold text-primary' : 'text-foreground'}`}>{text}</span>
            <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${selected ? 'border-secondary' : 'border-gray-300'}`}
                aria-hidden="true"
            >
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-secondary" />}
            </span>
        </button>
    );
}

function QuestionNavigator({ questions, answers, currentIndex, onJump }) {
    const { t, n } = useTranslation();
    return (
        <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 lg:grid-cols-5 xl:grid-cols-6">
            {questions.map((question, idx) => {
                const answered = Boolean(answers[question.id]);
                const current = idx === currentIndex;
                return (
                    <button
                        key={question.id}
                        type="button"
                        onClick={() => onJump(idx)}
                        aria-label={t(answered ? 'quiz.questionNumberAnswered' : 'quiz.questionNumber', { number: idx + 1 })}
                        aria-current={current ? 'step' : undefined}
                        className={`flex h-9 items-center justify-center rounded-lg text-sm font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary ${answered
                            ? 'bg-secondary text-white'
                            : 'bg-primary-50 text-primary hover:bg-primary-100'
                            } ${current ? 'ring-2 ring-primary ring-offset-2' : ''}`}
                    >
                        {n(idx + 1)}
                    </button>
                );
            })}
        </div>
    );
}

function QuizSkeleton() {
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 animate-pulse" aria-hidden="true">
            <div className="card h-80 p-6 space-y-4">
                <div className="h-7 w-3/4 rounded bg-gray-200" />
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-2/3 rounded bg-gray-100" />
                <div className="grid grid-cols-5 gap-2 pt-4">
                    {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-9 rounded-lg bg-primary-50" />)}
                </div>
            </div>
            <div className="card p-6 space-y-6 lg:col-span-2">
                <div className="h-2 w-full rounded bg-gray-100" />
                <div className="h-8 w-3/4 rounded bg-gray-200" />
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-14 rounded-xl bg-gray-100" />)}
                </div>
            </div>
        </div>
    );
}

/* ---------- Page ---------- */

export default function QuizPage() {
    const { api } = useAxios();
    const { auth } = useAuth();
    const isAdmin = auth?.user?.role === 'admin';
    const { t, n } = useTranslation();
    const { quizKey, paths, syncUrl } = useQuizRoute();
    const navigate = useNavigate();
    const [state, dispatch] = useReducer(QuizReducer, initialState);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState('');

    const hasQuizKey = typeof quizKey === 'string' && quizKey.length > 0;

    useEffect(() => {
        if (!hasQuizKey) return;
        dispatch({ type: actions.quiz.DATA_FETCHING });
        const fetchQuiz = async () => {
            try {
                const response = await api.get(`${import.meta.env.VITE_SERVER_BASE_URL}/quizzes/${quizKey}`);
                if (response.status === 200) {
                    dispatch({ type: actions.quiz.DATA_FETCHED, data: response.data });
                    syncUrl(response.data?.data);
                }
            } catch (error) {
                console.error(error);
                dispatch({
                    type: actions.quiz.DATA_FETCH_ERROR,
                    error: error?.response?.data?.message || error.message,
                });
            }
        };
        fetchQuiz();
        // syncUrl is left out on purpose: fixing the URL must not reload the quiz
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [api, quizKey, hasQuizKey]);

    const quiz = state?.quizData?.data;
    const questions = useMemo(() => quiz?.questions ?? [], [quiz]);
    const totalQuestions = questions.length;
    const currentQuestion = questions[currentIndex];
    const selectedAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;
    const answeredCount = questions.filter(q => answers[q.id]).length;
    const unansweredCount = totalQuestions - answeredCount;
    const isLast = currentIndex === totalQuestions - 1;
    const progress = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

    const selectOption = useCallback((option) => {
        if (!currentQuestion) return;
        setAnswers(prev => ({ ...prev, [currentQuestion.id]: option }));
    }, [currentQuestion]);

    const goTo = useCallback((index) => {
        setCurrentIndex(Math.min(Math.max(index, 0), Math.max(totalQuestions - 1, 0)));
    }, [totalQuestions]);

    const goNext = useCallback(() => {
        if (!selectedAnswer) return;
        if (isLast) setConfirmOpen(true);
        else goTo(currentIndex + 1);
    }, [selectedAnswer, isLast, goTo, currentIndex]);

    const handleSubmit = async () => {
        setSubmitting(true);
        setSubmitError('');
        // Unanswered questions are sent as empty strings, the same as before
        const payload = {
            answers: Object.fromEntries(questions.map(q => [q.id, answers[q.id] ?? ''])),
        };
        try {
            const response = await api.post(
                `${import.meta.env.VITE_SERVER_BASE_URL}/quizzes/${quizKey}/attempt`,
                payload
            );
            if (response.status === 200) {
                navigate(paths.result, { replace: true });
            }
        } catch (error) {
            console.error(error);
            if (error?.response?.status === 409) {
                // Already submitted (e.g. from another tab): just show the result
                navigate(paths.result, { replace: true });
                return;
            }
            setSubmitError(getErrorMessage(error, t('quiz.submitError'), t('common.networkError')));
            setSubmitting(false);
        }
    };

    // Leaving with answers in progress asks first
    const handleExit = () => {
        if (answeredCount > 0 && !window.confirm(t('quiz.leaveConfirm'))) return;
        if (window.history.state?.idx > 0) navigate(-1);
        else navigate('/');
    };

    // Keyboard: 1-6 / A-F select, Enter = next, arrows = previous / next
    useEffect(() => {
        if (!currentQuestion || confirmOpen || isAdmin) return;
        const onKeyDown = (e) => {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA') return;

            const options = currentQuestion.options ?? [];
            const key = e.key.toUpperCase();
            const numberIndex = Number.parseInt(e.key, 10) - 1;
            const letterIndex = OPTION_LETTERS.indexOf(key);
            const optionIndex = numberIndex >= 0 ? numberIndex : letterIndex;

            if (optionIndex >= 0 && optionIndex < options.length) {
                selectOption(options[optionIndex]);
            } else if (e.key === 'Enter') {
                // Enter on an option card continues; on other buttons it keeps its normal click
                const onOption = e.target?.getAttribute?.('role') === 'radio';
                if (tag === 'BUTTON' && !onOption) return;
                e.preventDefault();
                goNext();
            } else if (e.key === 'ArrowRight') {
                if (!isLast) goTo(currentIndex + 1);
            } else if (e.key === 'ArrowLeft') {
                goTo(currentIndex - 1);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [currentQuestion, confirmOpen, isAdmin, selectOption, goNext, goTo, currentIndex, isLast]);

    /* ---------- Render states ---------- */

    const renderBody = () => {
        if (!hasQuizKey) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="compass"
                        title={t('quiz.noQuizTitle')}
                        message={t('quiz.noQuizText')}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.browseCategories')}</Link>}
                    />
                </div>
            );
        }

        if (state.loading || (!quiz && !state.error)) return <QuizSkeleton />;

        if (state.error) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="warning"
                        title={t('quiz.loadError')}
                        message={state.error}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.backToHome')}</Link>}
                    />
                </div>
            );
        }

        // Admins manage quizzes; taking one would put them on the leaderboard
        if (isAdmin && quiz?.id) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="shield"
                        title={t('adminView.quizTitle')}
                        message={t('adminView.quizText')}
                        action={
                            <div className="mt-4 flex flex-wrap justify-center gap-2">
                                <Link to={adminQuizResultsPath(quiz.slug || quiz.id)} className="btn-primary">{t('adminView.viewResults')}</Link>
                                <Link to={adminQuizPath(quiz.slug || quiz.id)} className="btn-outline">{t('adminView.manageQuiz')}</Link>
                            </div>
                        }
                    />
                </div>
            );
        }

        if (quiz?.user_attempt?.attempted) {
            return (
                <div className="card p-6">
                    <EmptyState
                        icon="check"
                        title={t('quiz.alreadyTitle')}
                        message={t('quiz.alreadyText')}
                        action={<Link to={paths.result} className="btn-primary mt-4">{t('quiz.viewResult')}</Link>}
                    />
                </div>
            );
        }

        if (totalQuestions === 0) {
            return (
                <div className="card p-6">
                    <EmptyState
                        title={t('quiz.noQuestions')}
                        action={<Link to="/" className="btn-primary mt-4">{t('common.backToHome')}</Link>}
                    />
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Left: quiz info + navigator */}
                <aside className="card h-fit p-5 sm:p-6 lg:sticky lg:top-20">
                    <h1 className="font-display text-2xl leading-tight text-primary sm:text-3xl">{quiz?.title}</h1>
                    {quiz?.description && (
                        <p className="mt-2 text-sm text-muted line-clamp-3">{quiz.description}</p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                        <span className="badge bg-primary-50 text-primary">{t('quiz.questionsBadge', { count: totalQuestions })}</span>
                        {quiz?.stats?.total_marks > 0 && (
                            <span className="badge bg-primary-50 text-primary">{t('quiz.marksBadge', { count: quiz.stats.total_marks })}</span>
                        )}
                    </div>

                    <div className="mt-6">
                        <div className="mb-1 flex justify-between text-sm">
                            <span className="font-semibold text-primary">{t('quiz.answered')}</span>
                            <span className="text-muted">{n(answeredCount)}/{n(totalQuestions)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-primary-50">
                            <div className="h-full rounded-full bg-secondary transition-all duration-500" style={{ width: `${progress}%` }} />
                        </div>
                    </div>

                    <div className="mt-6">
                        <p className="mb-2 text-sm font-semibold text-primary">{t('quiz.questions')}</p>
                        <QuestionNavigator
                            questions={questions}
                            answers={answers}
                            currentIndex={currentIndex}
                            onJump={goTo}
                        />
                        <div className="mt-3 flex gap-4 text-xs text-muted">
                            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-secondary" /> {t('quiz.legendAnswered')}</span>
                            <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-primary-50 ring-1 ring-primary-100" /> {t('quiz.legendNotAnswered')}</span>
                        </div>
                    </div>
                </aside>

                {/* Right: current question */}
                <section className="card flex flex-col p-5 sm:p-8 lg:col-span-2" aria-live="polite">
                    <div className="mb-6 flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold uppercase tracking-wide text-secondary">
                            {t('quiz.questionOf', { current: currentIndex + 1, total: totalQuestions })}
                        </span>
                        {currentQuestion?.marks > 0 && (
                            <span className="badge bg-primary-50 text-primary">
                                {t('quiz.marks', { count: currentQuestion.marks })}
                            </span>
                        )}
                    </div>

                    <h2 className="mb-6 text-2xl font-semibold leading-snug text-primary sm:text-3xl">
                        {currentQuestion?.question}
                    </h2>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2" role="radiogroup" aria-label={t('quiz.answerOptions')}>
                        {currentQuestion?.options?.map((option, idx) => (
                            <OptionCard
                                key={`${currentQuestion.id}-${idx}`}
                                letter={OPTION_LETTERS[idx] ?? idx + 1}
                                text={option}
                                selected={selectedAnswer === option}
                                onSelect={() => selectOption(option)}
                            />
                        ))}
                    </div>

                    <div className="mt-8 flex items-center justify-between gap-3 border-t border-gray-100 pt-6">
                        <button
                            type="button"
                            className="btn-outline"
                            onClick={() => goTo(currentIndex - 1)}
                            disabled={currentIndex === 0}
                        >
                            <ArrowLeftIcon /> {t('quiz.previous')}
                        </button>

                        <span className="hidden text-xs text-muted md:block">
                            {t('quiz.tip')}
                        </span>

                        {isLast ? (
                            <button
                                type="button"
                                className="btn-secondary px-6"
                                onClick={() => setConfirmOpen(true)}
                                disabled={submitting}
                            >
                                {t('quiz.submitQuiz')}
                            </button>
                        ) : (
                            <button
                                type="button"
                                className="btn-primary px-6"
                                onClick={goNext}
                                disabled={!selectedAnswer}
                                title={!selectedAnswer ? t('quiz.chooseToContinue') : undefined}
                            >
                                {t('quiz.next')} <ChevronRightIcon />
                            </button>
                        )}
                    </div>
                </section>
            </div>
        );
    };

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                <Breadcrumb
                    onBack={handleExit}
                    items={[
                        { label: quiz?.category ? categoryText(quiz.category, t).name : t('common.category'), to: paths.category },
                        { label: quiz?.title ?? t('common.quiz') },
                    ]}
                />

                {renderBody()}

                <Footer />
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title={t('quiz.submitTitle')}
                confirmLabel={submitting ? t('quiz.submitting') : t('quiz.submit')}
                cancelLabel={t('quiz.reviewAnswers')}
                onConfirm={handleSubmit}
                onCancel={() => { setConfirmOpen(false); setSubmitError(''); }}
                busy={submitting}
                error={submitError}
            >
                {unansweredCount > 0 ? (
                    <p className="text-danger">{t('quiz.unanswered', { count: unansweredCount })}</p>
                ) : (
                    <p>{t('quiz.allAnswered', { count: totalQuestions })}</p>
                )}
            </ConfirmDialog>
        </main>
    );
}
