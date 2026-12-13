import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import AdminLayout from '../../components/admin-components/admin-layout';
import AdminCard from '../../components/admin-components/admin-quiz-card';
import ConfirmDialog from '../../components/common/confirm-dialog';
import EmptyState from '../../components/common/empty-state';
import SearchInput from '../../components/common/search-input';
import useAxios from '../../hooks/useAxios';
import useCategories from '../../hooks/useCategories';
import { useAuth } from '../../hooks/useAuth';
import { PlusIcon, UiIcon } from '../../assets/icons';
import { getErrorMessage } from '../../utils/form-helpers';
import { ADMIN_NEW_QUIZ_PATH } from '../../utils/routes';
import useTranslation from '../../hooks/useTranslation';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;

const STATUS_FILTERS = [
    { key: 'all', labelKey: 'admin.dashboard.filterAll' },
    { key: 'published', labelKey: 'admin.dashboard.filterPublished' },
    { key: 'draft', labelKey: 'admin.dashboard.filterDrafts' },
];

function StatCard({ label, value, icon }) {
    const { n } = useTranslation();
    return (
        <div className="card flex items-center gap-4 p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-xl text-secondary" aria-hidden="true"><UiIcon name={icon} /></span>
            <div>
                <p className="text-2xl font-bold leading-none text-primary">{typeof value === 'number' ? n(value) : value}</p>
                <p className="mt-1 text-sm text-muted">{label}</p>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { api } = useAxios();
    const { auth } = useAuth();
    const { categories } = useCategories();
    const { t, n } = useTranslation();

    const [quizzes, setQuizzes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('all');
    const [categoryFilter, setCategoryFilter] = useState('all');

    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const loadQuizzes = useCallback(async () => {
        try {
            setError(null);
            const response = await api.get(`${BASE_URL}/admin/quizzes`);
            setQuizzes(Array.isArray(response?.data) ? response.data : []);
        } catch (err) {
            setError(err);
        } finally {
            setLoading(false);
        }
    }, [api]);

    useEffect(() => { loadQuizzes(); }, [loadQuizzes]);

    const stats = useMemo(() => ({
        total: quizzes.length,
        published: quizzes.filter(q => q.status === 'published').length,
        drafts: quizzes.filter(q => q.status !== 'published').length,
        questions: quizzes.reduce((sum, q) => sum + (q.Questions?.length ?? 0), 0),
        attempts: quizzes.reduce((sum, q) => sum + Number(q.total_attempts ?? 0), 0),
    }), [quizzes]);

    const visibleQuizzes = useMemo(() => {
        const term = search.trim().toLowerCase();
        return quizzes.filter(quiz => {
            if (status === 'published' && quiz.status !== 'published') return false;
            if (status === 'draft' && quiz.status === 'published') return false;
            if (categoryFilter === 'none' && quiz.categoryId) return false;
            if (categoryFilter !== 'all' && categoryFilter !== 'none' && quiz.categoryId !== categoryFilter) return false;
            if (!term) return true;
            return quiz.title?.toLowerCase().includes(term) || quiz.description?.toLowerCase().includes(term);
        });
    }, [quizzes, search, status, categoryFilter]);

    const countFor = (key) => (key === 'published' ? stats.published : key === 'draft' ? stats.drafts : stats.total);

    // Keep the local list in sync after a quick category change on a card
    const handleCategoryChanged = (quizId, categoryId) => {
        setQuizzes(prev => prev.map(q => (q.id === quizId ? { ...q, categoryId } : q)));
    };

    const confirmDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await api.delete(`${BASE_URL}/admin/quizzes/${toDelete.id}`);
            setQuizzes(prev => prev.filter(q => q.id !== toDelete.id));
            setToDelete(null);
        } catch (err) {
            setDeleteError(getErrorMessage(err, t('admin.dashboard.deleteFailed'), t('common.networkError')));
        } finally {
            setDeleting(false);
        }
    };

    const firstName = auth?.user?.full_name?.split(' ')[0] ?? 'Admin';
    const filtersActive = search || status !== 'all' || categoryFilter !== 'all';

    return (
        <AdminLayout
            title={t('admin.dashboard.greeting', { name: firstName })}
            subtitle={t('admin.dashboard.subtitle')}
            actions={
                <Link to={ADMIN_NEW_QUIZ_PATH} className="btn-primary">
                    <PlusIcon /> {t('admin.dashboard.newQuiz')}
                </Link>
            }
        >
            {/* Stats */}
            <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <StatCard icon="form" label={t('admin.dashboard.statQuizzes')} value={loading ? '–' : stats.total} />
                <StatCard icon="rocket" label={t('admin.dashboard.statPublished')} value={loading ? '–' : stats.published} />
                <StatCard icon="question" label={t('admin.dashboard.statQuestions')} value={loading ? '–' : stats.questions} />
                <StatCard icon="team" label={t('admin.dashboard.statAttempts')} value={loading ? '–' : stats.attempts} />
            </div>

            {/* Toolbar */}
            <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex w-fit rounded-lg bg-primary-50 p-1" role="tablist" aria-label={t('admin.dashboard.filterStatusLabel')}>
                    {STATUS_FILTERS.map(({ key, labelKey }) => {
                        const active = status === key;
                        return (
                            <button
                                key={key}
                                role="tab"
                                aria-selected={active}
                                onClick={() => setStatus(key)}
                                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ${active ? 'bg-white text-primary shadow-sm' : 'text-muted hover:text-primary'}`}
                            >
                                {t(labelKey)}
                                <span className={`ml-1.5 text-xs ${active ? 'text-secondary' : 'text-muted/70'}`}>{n(countFor(key))}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <select
                        value={categoryFilter}
                        onChange={e => setCategoryFilter(e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20"
                        aria-label={t('admin.dashboard.filterCategoryLabel')}
                    >
                        <option value="all">{t('admin.dashboard.allCategories')}</option>
                        {categories.map(category => (
                            <option key={category.id} value={category.id}>{category.icon} {category.name}</option>
                        ))}
                        <option value="none">{t('admin.dashboard.noCategory')}</option>
                    </select>
                    <SearchInput value={search} onChange={setSearch} placeholder={t('admin.dashboard.search')} label={t('admin.dashboard.searchLabel')} />
                </div>
            </div>

            {/* Quizzes */}
            {loading ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card h-64 animate-pulse" />)}
                </div>
            ) : error ? (
                <div className="card p-6">
                    <EmptyState
                        icon="warning"
                        title={t('admin.dashboard.loadError')}
                        message={getErrorMessage(error, t('common.genericError'), t('common.networkError'))}
                        action={<button className="btn-primary mt-4" onClick={() => { setLoading(true); loadQuizzes(); }}>{t('common.tryAgain')}</button>}
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {!filtersActive && (
                        <Link
                            to={ADMIN_NEW_QUIZ_PATH}
                            className="group flex min-h-[16rem] flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary-200 bg-white/50 p-6 text-center transition-colors hover:border-secondary hover:bg-white"
                        >
                            <span className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-50 text-secondary transition-transform group-hover:scale-110">
                                <PlusIcon className="text-2xl" />
                            </span>
                            <span className="font-semibold text-primary">{t('admin.dashboard.createTitle')}</span>
                            <span className="mt-1 text-sm text-muted">{t('admin.dashboard.createText')}</span>
                        </Link>
                    )}

                    {visibleQuizzes.map(quiz => (
                        <AdminCard
                            key={quiz.id}
                            quiz={quiz}
                            categories={categories}
                            onDelete={(q) => { setDeleteError(''); setToDelete(q); }}
                            onCategoryChanged={handleCategoryChanged}
                        />
                    ))}

                    {filtersActive && visibleQuizzes.length === 0 && (
                        <div className="card p-6 md:col-span-2 xl:col-span-3 2xl:col-span-4">
                            <EmptyState
                                icon="search"
                                title={t('admin.dashboard.noMatchTitle')}
                                message={t('admin.dashboard.noMatchText')}
                                action={
                                    <button
                                        className="btn-outline mt-4"
                                        onClick={() => { setSearch(''); setStatus('all'); setCategoryFilter('all'); }}
                                    >
                                        {t('common.clearFilters')}
                                    </button>
                                }
                            />
                        </div>
                    )}
                </div>
            )}

            <ConfirmDialog
                open={Boolean(toDelete)}
                title={t('admin.dashboard.deleteTitle')}
                tone="danger"
                confirmLabel={deleting ? t('common.deleting') : t('common.delete')}
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
                busy={deleting}
                error={deleteError}
            >
                <p>
                    {Number(toDelete?.total_attempts ?? 0) > 0
                        ? t('admin.dashboard.deleteTextWithAttempts', {
                            title: toDelete?.title,
                            questions: toDelete?.Questions?.length ?? 0,
                            attempts: Number(toDelete?.total_attempts),
                        })
                        : t('admin.dashboard.deleteText', {
                            title: toDelete?.title,
                            questions: toDelete?.Questions?.length ?? 0,
                        })}
                </p>
            </ConfirmDialog>
        </AdminLayout>
    )
}
