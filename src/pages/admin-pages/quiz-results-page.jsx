import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import AdminLayout from '../../components/admin-components/admin-layout';
import Avatar from '../../components/common/avatar';
import EmptyState from '../../components/common/empty-state';
import SearchInput from '../../components/common/search-input';
import useAxios from '../../hooks/useAxios';
import useTranslation from '../../hooks/useTranslation';
import AdminBreadcrumb from '../../components/admin-components/admin-breadcrumb';
import { crumbsState, incomingCrumbs } from '../../utils/admin-trail';
import { rankAttempts } from '../../utils/attempt-score';
import { getErrorMessage } from '../../utils/form-helpers';
import { ADMIN_DASHBOARD_PATH, adminQuizPath, adminQuizResultsPath, adminUserPath, quizPath } from '../../utils/routes';
import { CheckIcon, CloseIcon, GlobeIcon, MinusIcon } from '../../assets/icons';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;
const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' };

function StatCard({ label, value }) {
    return (
        <div className="card p-5 text-center">
            <p className="text-2xl font-bold leading-none text-primary">{value}</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
        </div>
    );
}

// Each question of one attempt: what the user answered and the right answer
function AnswerList({ details = [] }) {
    const { t, n } = useTranslation();
    return (
        <ol className="space-y-2">
            {details.map((detail, index) => {
                const skipped = !detail.submitted_answer;
                const tone = detail.is_correct ? 'border-success bg-success-light/40' : skipped ? 'border-amber-300 bg-amber-50' : 'border-danger bg-danger-light/40';
                return (
                    <li key={detail.question_id} className={`rounded-lg border-l-4 px-3 py-2 ${tone}`}>
                        <p className="font-semibold text-primary">{n(index + 1)}. {detail.question}</p>
                        <p className="mt-1 text-sm">
                            <span className={detail.is_correct ? 'text-success' : skipped ? 'text-amber-700' : 'text-danger'}>
                                {detail.is_correct ? <CheckIcon /> : skipped ? <MinusIcon /> : <CloseIcon />} {skipped ? t('admin.results.notAnswered') : detail.submitted_answer}
                            </span>
                            {!detail.is_correct && (
                                <span className="ml-3 text-muted">{t('admin.results.correctAnswer')}: <span className="font-semibold text-success">{detail.correct_answer}</span></span>
                            )}
                        </p>
                    </li>
                );
            })}
        </ol>
    );
}

// Admin view of everyone who took one quiz
export default function QuizResultsPage() {
    const { quizId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { api } = useAxios();
    const { t, n, locale } = useTranslation();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [openId, setOpenId] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const response = await api.get(`${BASE_URL}/admin/quizzes/${encodeURIComponent(quizId)}/attempts`);
                setData(response?.data?.data ?? null);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [api, quizId]);

    const ranked = useMemo(() => rankAttempts(data?.attempts ?? []), [data]);
    const visible = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return ranked;
        return ranked.filter(entry =>
            entry.user?.full_name?.toLowerCase().includes(term) || entry.user?.email?.toLowerCase().includes(term));
    }, [ranked, search]);

    const quiz = data?.quiz;
    const totalMarks = quiz?.total_marks ?? 0;
    const formatDate = (value) => new Date(value).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });

    // Show the readable slug in the URL
    useEffect(() => {
        if (quiz?.slug && quiz.slug !== quizId) {
            navigate(adminQuizResultsPath(quiz.slug), { replace: true, state: location.state });
        }
    }, [quiz?.slug, quizId, navigate, location.state]);

    // Came here from this quiz's editor: "Quizzes › Quiz › Results".
    // Otherwise the quiz and results are one step: "Quizzes › Quiz — Results",
    // so going up leads straight back to where the admin came from.
    const incoming = incomingCrumbs(location, [{ label: t('admin.editor.crumbQuizzes'), to: ADMIN_DASHBOARD_PATH }]);
    const lastIncoming = incoming[incoming.length - 1]?.to;
    const fromEditor = quiz && [adminQuizPath(quiz.slug), adminQuizPath(quiz.id)].includes(lastIncoming);
    const trail = fromEditor
        ? [...incoming, { label: t('admin.results.crumb') }]
        : [...incoming, { label: quiz ? `${quiz.title} — ${t('admin.results.crumb')}` : t('admin.results.crumb') }];
    const breadcrumb = <AdminBreadcrumb items={trail} />;
    const leaveState = crumbsState(trail, location);

    if (loading) {
        return (
            <AdminLayout>
                {breadcrumb}
                <div className="space-y-6 animate-pulse" aria-hidden="true">
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-24" />)}</div>
                    <div className="card h-72" />
                </div>
            </AdminLayout>
        );
    }

    if (error || !quiz) {
        const notFound = error?.response?.status === 404;
        return (
            <AdminLayout>
                {breadcrumb}
                <div className="card p-6">
                    <EmptyState
                        icon={notFound ? 'compass' : 'warning'}
                        title={notFound ? t('admin.editor.notFoundTitle') : t('admin.results.loadError')}
                        message={notFound ? t('admin.editor.notFoundText') : getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                        action={<Link to={ADMIN_DASHBOARD_PATH} className="btn-primary mt-4">{t('admin.editor.backToQuizzes')}</Link>}
                    />
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            {breadcrumb}

            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    <h1 className="text-3xl font-bold text-primary">{quiz.title}</h1>
                    <p className="mt-1 text-muted">{t('admin.results.subtitle')}</p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                    <Link to={adminQuizPath(quiz.slug || quiz.id)} state={leaveState} className="btn-outline">{t('admin.results.manageQuiz')}</Link>
                    {quiz.slug && (
                        <Link to={quizPath(quiz.category?.slug, quiz.slug)} target="_blank" rel="noreferrer" className="btn-outline">
                            <GlobeIcon /> {t('admin.editor.viewLive')}
                        </Link>
                    )}
                </div>
            </div>

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label={t('admin.results.statAttempts')} value={n(data.stats.total_attempts)} />
                <StatCard label={t('admin.results.statAverage')} value={`${n(Math.round(Number(data.stats.average_score)))}/${n(totalMarks)}`} />
                <StatCard label={t('admin.results.statHighest')} value={`${n(data.stats.highest_score)}/${n(totalMarks)}`} />
                <StatCard label={t('admin.results.statLowest')} value={`${n(data.stats.lowest_score)}/${n(totalMarks)}`} />
            </div>

            {ranked.length === 0 ? (
                <div className="card p-6">
                    <EmptyState icon="flag" title={t('admin.results.emptyTitle')} message={t('admin.results.emptyText')} />
                </div>
            ) : (
                <section className="card">
                    <div className="flex justify-end border-b border-gray-100 p-4">
                        <SearchInput value={search} onChange={setSearch} placeholder={t('admin.results.search')} label={t('admin.results.searchLabel')} />
                    </div>

                    {visible.length === 0 ? (
                        <p className="p-6 text-center text-muted">{t('admin.results.noMatch')}</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[48rem] text-left text-sm">
                                <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-muted">
                                    <tr>
                                        <th className="w-16 px-5 py-3 font-semibold">{t('admin.results.colRank')}</th>
                                        <th className="px-5 py-3 font-semibold">{t('admin.results.colUser')}</th>
                                        <th className="px-5 py-3 font-semibold">{t('admin.results.colScore')}</th>
                                        <th className="px-5 py-3 font-semibold">{t('admin.results.colAnswers')}</th>
                                        <th className="px-5 py-3 font-semibold">{t('admin.results.colDate')}</th>
                                        <th className="px-5 py-3" />
                                    </tr>
                                </thead>
                                <tbody>
                                    {visible.map(entry => {
                                        const open = openId === entry.id;
                                        const percent = totalMarks > 0 ? Math.round((entry.score / totalMarks) * 100) : 0;
                                        return (
                                            <Fragment key={entry.id}>
                                                <tr className={`border-b border-gray-50 ${open ? 'bg-primary-50/60' : ''}`}>
                                                    <td className="px-5 py-3 text-center text-base font-bold text-primary">
                                                        {MEDALS[entry.rank] ?? `#${n(entry.rank)}`}
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <Link to={adminUserPath(entry.user.slug || entry.user.id)} state={leaveState} className="flex items-center gap-3 hover:underline">
                                                            <Avatar name={entry.user.full_name} src={entry.user.avatar} size="sm" />
                                                            <span className="min-w-0">
                                                                <span className="block truncate font-semibold text-primary">{entry.user.full_name}</span>
                                                                <span className="block truncate text-xs text-muted">{entry.user.email}</span>
                                                            </span>
                                                        </Link>
                                                    </td>
                                                    <td className="px-5 py-3">
                                                        <span className="font-semibold text-primary">{n(entry.score)}/{n(totalMarks)}</span>
                                                        <span className="ml-2 text-xs text-muted">{n(percent)}%</span>
                                                    </td>
                                                    <td className="px-5 py-3 text-xs text-muted">
                                                        {t('admin.results.answerStats', { correct: entry.correct, wrong: entry.wrong, skipped: entry.skipped })}
                                                    </td>
                                                    <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(entry.submitted_at)}</td>
                                                    <td className="px-5 py-3 text-right">
                                                        <button
                                                            type="button"
                                                            className="btn-ghost !px-3 !py-1.5 text-sm"
                                                            aria-expanded={open}
                                                            onClick={() => setOpenId(open ? null : entry.id)}
                                                        >
                                                            {open ? t('admin.results.hideAnswers') : t('admin.results.showAnswers')}
                                                        </button>
                                                    </td>
                                                </tr>
                                                {open && (
                                                    <tr className="border-b border-gray-100 bg-primary-50/30">
                                                        <td colSpan={6} className="px-5 py-4">
                                                            <AnswerList details={entry.answer_details} />
                                                        </td>
                                                    </tr>
                                                )}
                                            </Fragment>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </AdminLayout>
    );
}
