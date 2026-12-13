import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import AdminLayout from '../../components/admin-components/admin-layout';
import Avatar from '../../components/common/avatar';
import EmptyState from '../../components/common/empty-state';
import useAxios from '../../hooks/useAxios';
import useTranslation from '../../hooks/useTranslation';
import AdminBreadcrumb from '../../components/admin-components/admin-breadcrumb';
import { crumbsState, incomingCrumbs } from '../../utils/admin-trail';
import { getErrorMessage } from '../../utils/form-helpers';
import { ADMIN_USERS_PATH, adminQuizResultsPath, adminUserPath } from '../../utils/routes';
import { ArrowRightIcon } from '../../assets/icons';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;

function StatCard({ label, value }) {
    return (
        <div className="card p-5 text-center">
            <p className="text-2xl font-bold leading-none text-primary">{value}</p>
            <p className="mt-1 text-sm text-muted">{label}</p>
        </div>
    );
}

// Admin view of one user: profile summary and every quiz they took
export default function UserDetailPage() {
    const { userId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { api } = useAxios();
    const { t, n, locale } = useTranslation();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const load = async () => {
            try {
                setLoading(true);
                const response = await api.get(`${BASE_URL}/admin/users/${encodeURIComponent(userId)}`);
                setData(response?.data?.data ?? null);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [api, userId]);

    const formatDate = (value) => new Date(value).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
    const user = data?.user;
    const stats = data?.stats;

    // Show the readable slug in the URL
    useEffect(() => {
        if (user?.slug && user.slug !== userId) {
            navigate(adminUserPath(user.slug), { replace: true, state: location.state });
        }
    }, [user?.slug, userId, navigate, location.state]);

    // "Users › Name", or the path the admin came by (e.g. from a quiz's results)
    const trail = [
        ...incomingCrumbs(location, [{ label: t('admin.userDetail.crumb'), to: ADMIN_USERS_PATH }]),
        { label: user?.full_name ?? '...' },
    ];
    const breadcrumb = <AdminBreadcrumb items={trail} />;

    if (loading) {
        return (
            <AdminLayout>
                {breadcrumb}
                <div className="space-y-6 animate-pulse" aria-hidden="true">
                    <div className="card h-32" />
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-24" />)}</div>
                    <div className="card h-64" />
                </div>
            </AdminLayout>
        );
    }

    if (error || !user) {
        const notFound = error?.response?.status === 404;
        return (
            <AdminLayout>
                {breadcrumb}
                <div className="card p-6">
                    <EmptyState
                        icon={notFound ? 'compass' : 'warning'}
                        title={notFound ? t('admin.userDetail.notFound') : t('admin.userDetail.loadError')}
                        message={notFound ? undefined : getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                        action={<Link to={ADMIN_USERS_PATH} className="btn-primary mt-4">{t('admin.userDetail.backToUsers')}</Link>}
                    />
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            {breadcrumb}

            <section className="card mb-6 flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
                <Avatar name={user.full_name} src={user.avatar} size="xl" className="ring-4 ring-primary-50" />
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                        <h1 className="text-2xl font-bold text-primary sm:text-3xl">{user.full_name}</h1>
                        {user.role === 'admin' && <span className="badge bg-secondary text-white">{t('admin.users.roleAdmin')}</span>}
                    </div>
                    <p className="mt-1 truncate text-muted">{user.email}</p>
                    <p className="mt-1 text-sm text-muted">{t('admin.userDetail.joined', { date: formatDate(user.createdAt) })}</p>
                </div>
            </section>

            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard label={t('admin.userDetail.statQuizzes')} value={n(stats.quizzes_taken)} />
                <StatCard label={t('admin.userDetail.statAverage')} value={`${n(stats.average_percent)}%`} />
                <StatCard label={t('admin.userDetail.statBest')} value={`${n(stats.best_percent)}%`} />
                <StatCard label={t('admin.userDetail.statTotal')} value={n(stats.total_score)} />
            </div>

            <section className="card">
                <h2 className="border-b border-gray-100 px-5 py-4 text-lg font-semibold text-primary">{t('admin.userDetail.historyTitle')}</h2>
                {data.attempts.length === 0 ? (
                    <div className="p-6">
                        <EmptyState icon="inbox" title={t('admin.userDetail.noAttemptsTitle')} message={t('admin.userDetail.noAttemptsText')} />
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[40rem] text-left text-sm">
                            <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-muted">
                                <tr>
                                    <th className="px-5 py-3 font-semibold">{t('admin.userDetail.colQuiz')}</th>
                                    <th className="px-5 py-3 font-semibold">{t('admin.userDetail.colScore')}</th>
                                    <th className="px-5 py-3 font-semibold">{t('admin.userDetail.colDate')}</th>
                                    <th className="px-5 py-3" />
                                </tr>
                            </thead>
                            <tbody>
                                {data.attempts.map(attempt => (
                                    <tr key={attempt.id} className="border-b border-gray-50 last:border-0">
                                        <td className="px-5 py-3">
                                            <p className="font-semibold text-primary">{attempt.quiz?.title ?? '–'}</p>
                                            {attempt.quiz?.category && (
                                                <p className="text-xs text-muted">{attempt.quiz.category.icon} {attempt.quiz.category.name}</p>
                                            )}
                                        </td>
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-2">
                                                <span className="font-semibold text-primary">{n(attempt.score)}/{n(attempt.total_marks)}</span>
                                                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-gray-100">
                                                    <div className="h-full rounded-full bg-secondary" style={{ width: `${attempt.percent}%` }} />
                                                </div>
                                                <span className="text-xs text-muted">{n(attempt.percent)}%</span>
                                            </div>
                                        </td>
                                        <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(attempt.submitted_at)}</td>
                                        <td className="px-5 py-3 text-right">
                                            {attempt.quiz && (
                                                <Link to={adminQuizResultsPath(attempt.quiz.slug || attempt.quiz.id)} state={crumbsState(trail, location)} className="text-sm font-semibold text-secondary hover:underline">
                                                    {t('admin.userDetail.quizResults')} <ArrowRightIcon className="text-xs" />
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </AdminLayout>
    );
}
