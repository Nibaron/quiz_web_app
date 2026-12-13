import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import AdminLayout from '../../components/admin-components/admin-layout';
import Avatar from '../../components/common/avatar';
import EmptyState from '../../components/common/empty-state';
import SearchInput from '../../components/common/search-input';
import useAxios from '../../hooks/useAxios';
import useTranslation from '../../hooks/useTranslation';
import { getErrorMessage } from '../../utils/form-helpers';
import { adminUserPath } from '../../utils/routes';
import { UiIcon } from '../../assets/icons';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;

const SORTS = {
    newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    name: (a, b) => a.full_name.localeCompare(b.full_name),
    quizzes: (a, b) => b.stats.quizzes_taken - a.stats.quizzes_taken,
    score: (a, b) => b.stats.average_percent - a.stats.average_percent,
};

function StatCard({ icon, label, value }) {
    return (
        <div className="card flex items-center gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-xl text-secondary" aria-hidden="true"><UiIcon name={icon} /></span>
            <div>
                <p className="text-2xl font-bold leading-none text-primary">{value}</p>
                <p className="mt-1 text-sm text-muted">{label}</p>
            </div>
        </div>
    );
}

export default function UsersPage() {
    const { api } = useAxios();
    const { t, n, locale } = useTranslation();
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    const [sort, setSort] = useState('newest');

    useEffect(() => {
        const load = async () => {
            try {
                const response = await api.get(`${BASE_URL}/admin/users`);
                setUsers(response?.data?.data ?? []);
            } catch (err) {
                setError(err);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [api]);

    const learners = useMemo(() => users.filter(user => user.role === 'user'), [users]);
    const stats = useMemo(() => {
        const active = learners.filter(user => user.stats.quizzes_taken > 0);
        return {
            users: learners.length,
            active: active.length,
            attempts: learners.reduce((sum, user) => sum + user.stats.quizzes_taken, 0),
            average: active.length
                ? Math.round(active.reduce((sum, user) => sum + user.stats.average_percent, 0) / active.length)
                : 0,
        };
    }, [learners]);

    const visibleUsers = useMemo(() => {
        const term = search.trim().toLowerCase();
        return users
            .filter(user => !term || user.full_name.toLowerCase().includes(term) || user.email.toLowerCase().includes(term))
            .sort(SORTS[sort]);
    }, [users, search, sort]);

    const formatDate = (value) => (value ? new Date(value).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' }) : null);

    return (
        <AdminLayout title={t('admin.users.title')} subtitle={t('admin.users.subtitle')}>
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon="team" label={t('admin.users.statUsers')} value={loading ? '–' : n(stats.users)} />
                <StatCard icon="fire" label={t('admin.users.statActive')} value={loading ? '–' : n(stats.active)} />
                <StatCard icon="form" label={t('admin.users.statAttempts')} value={loading ? '–' : n(stats.attempts)} />
                <StatCard icon="target" label={t('admin.users.statAverage')} value={loading ? '–' : `${n(stats.average)}%`} />
            </div>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <SearchInput value={search} onChange={setSearch} placeholder={t('admin.users.search')} label={t('admin.users.searchLabel')} />
                <label className="flex items-center gap-2 text-sm text-muted">
                    {t('admin.users.sortLabel')}
                    <select
                        value={sort}
                        onChange={e => setSort(e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-foreground focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                    >
                        <option value="newest">{t('admin.users.sortNewest')}</option>
                        <option value="name">{t('admin.users.sortName')}</option>
                        <option value="quizzes">{t('admin.users.sortQuizzes')}</option>
                        <option value="score">{t('admin.users.sortScore')}</option>
                    </select>
                </label>
            </div>

            {loading ? (
                <div className="card space-y-3 p-4 animate-pulse" aria-hidden="true">
                    {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-14 rounded-lg bg-gray-100" />)}
                </div>
            ) : error ? (
                <div className="card p-6">
                    <EmptyState icon="warning" title={t('admin.users.loadError')} message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))} />
                </div>
            ) : visibleUsers.length === 0 ? (
                <div className="card p-6">
                    <EmptyState icon="search" title={t('admin.users.emptyTitle')} message={t('admin.users.emptyText')} />
                </div>
            ) : (
                <div className="card overflow-x-auto">
                    <table className="w-full min-w-[46rem] text-left text-sm">
                        <thead className="border-b border-gray-100 text-xs uppercase tracking-wide text-muted">
                            <tr>
                                <th className="px-5 py-3 font-semibold">{t('admin.users.colUser')}</th>
                                <th className="px-5 py-3 font-semibold">{t('admin.users.colJoined')}</th>
                                <th className="px-5 py-3 text-center font-semibold">{t('admin.users.colQuizzes')}</th>
                                <th className="px-5 py-3 font-semibold">{t('admin.users.colAverage')}</th>
                                <th className="px-5 py-3 font-semibold">{t('admin.users.colLast')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visibleUsers.map(user => (
                                <tr
                                    key={user.id}
                                    onClick={() => navigate(adminUserPath(user.slug || user.id))}
                                    onKeyDown={e => { if (e.key === 'Enter') navigate(adminUserPath(user.slug || user.id)); }}
                                    tabIndex={0}
                                    className="cursor-pointer border-b border-gray-50 transition-colors last:border-0 hover:bg-primary-50/60 focus:bg-primary-50 focus:outline-none"
                                >
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <Avatar name={user.full_name} src={user.avatar} size="md" />
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold text-primary">
                                                    {user.full_name}
                                                    {user.role === 'admin' && <span className="badge ml-2 bg-secondary text-white">{t('admin.users.roleAdmin')}</span>}
                                                </p>
                                                <p className="truncate text-xs text-muted">{user.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(user.createdAt)}</td>
                                    <td className="px-5 py-3 text-center font-semibold text-primary">{n(user.stats.quizzes_taken)}</td>
                                    <td className="px-5 py-3">
                                        {user.stats.quizzes_taken > 0 ? (
                                            <div className="flex items-center gap-2">
                                                <div className="h-1.5 w-20 overflow-hidden rounded-full bg-gray-100">
                                                    <div className="h-full rounded-full bg-secondary" style={{ width: `${user.stats.average_percent}%` }} />
                                                </div>
                                                <span className="font-semibold text-primary">{n(user.stats.average_percent)}%</span>
                                            </div>
                                        ) : <span className="text-muted">–</span>}
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-3 text-muted">
                                        {formatDate(user.stats.last_activity) ?? t('admin.users.never')}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AdminLayout>
    );
}
