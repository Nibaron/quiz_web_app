import { useState } from 'react';
import { Link } from 'react-router-dom';
import useAxios from '../../hooks/useAxios';
import { adminQuizPath, adminQuizResultsPath } from '../../utils/routes';
import { getErrorMessage } from '../../utils/form-helpers';
import useTranslation from '../../hooks/useTranslation';

/**
 * Quiz card on the admin dashboard: status, counts, quick category change and actions.
 */
export default function AdminCard({ quiz, categories = [], onDelete, onCategoryChanged }) {
    const { api } = useAxios();
    const { t, locale } = useTranslation();
    const [selectedCategory, setSelectedCategory] = useState(quiz.categoryId ?? '');
    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState('');

    const questionCount = quiz.Questions?.length ?? 0;
    const attempts = Number(quiz.total_attempts ?? 0);
    const isPublished = quiz.status === 'published';

    const handleCategoryChange = async (e) => {
        const nextValue = e.target.value;
        const previousValue = selectedCategory;
        setSelectedCategory(nextValue);
        setSaving(true);
        setSaveError('');
        try {
            await api.patch(`${import.meta.env.VITE_SERVER_BASE_URL}/admin/quizzes/${quiz.id}`, {
                categoryId: nextValue || null,
            });
            onCategoryChanged?.(quiz.id, nextValue || null);
        } catch (err) {
            console.error('Error updating quiz category:', err);
            setSelectedCategory(previousValue);
            setSaveError(getErrorMessage(err, t('admin.quizCard.updateFailed'), t('common.networkError')));
        } finally {
            setSaving(false);
        }
    };

    return (
        <article className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-card-hover">
            <Link to={adminQuizPath(quiz.slug || quiz.id)} className="flex flex-1 flex-col p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-secondary">
                <div className="mb-3 flex items-center justify-between gap-2">
                    <span className={`badge ${isPublished ? 'bg-success-light text-success' : 'bg-amber-100 text-amber-700'}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${isPublished ? 'bg-success' : 'bg-amber-500'}`} />
                        {isPublished ? t('admin.published') : t('admin.draft')}
                    </span>
                    <span className="text-xs text-muted">
                        {new Date(quiz.createdAt ?? quiz.created_at).toLocaleDateString(locale)}
                    </span>
                </div>

                <h3 className="line-clamp-1 text-lg font-semibold text-primary group-hover:text-secondary" title={quiz.title}>
                    {quiz.title}
                </h3>
                <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-muted">{quiz.description}</p>

                <div className="mt-4 flex gap-4 text-sm text-muted">
                    <span>{t('admin.questions', { count: questionCount })}</span>
                    <span>{t('admin.attempts', { count: attempts })}</span>
                </div>
            </Link>

            <div className="border-t border-gray-100 px-5 py-3">
                <label className="block">
                    <span className="mb-1 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted">
                        {t('admin.quizCard.category')}
                        {saving && <span className="font-normal normal-case">{t('common.saving')}</span>}
                    </span>
                    <select
                        value={selectedCategory}
                        onChange={handleCategoryChange}
                        disabled={saving}
                        className="w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-sm focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:opacity-60"
                    >
                        <option value="">{t('admin.quizCard.noCategory')}</option>
                        {categories.map(category => (
                            <option key={category.id} value={category.id}>
                                {category.icon} {category.name}
                            </option>
                        ))}
                    </select>
                </label>
                {saveError && <p className="mt-1 text-xs text-danger">{saveError}</p>}
            </div>

            <div className="flex border-t border-gray-100 bg-primary-50/40">
                <Link to={adminQuizPath(quiz.slug || quiz.id)} className="flex-1 py-2.5 text-center text-sm font-semibold text-primary hover:bg-primary-50">
                    {t('admin.quizCard.manage')}
                </Link>
                <Link to={adminQuizResultsPath(quiz.slug || quiz.id)} className="border-l border-gray-100 px-4 py-2.5 text-sm font-semibold text-secondary hover:bg-primary-50">
                    {t('admin.quizCard.results')}
                </Link>
                <button
                    type="button"
                    onClick={() => onDelete(quiz)}
                    className="border-l border-gray-100 px-4 py-2.5 text-sm font-semibold text-danger hover:bg-danger-light"
                >
                    {t('common.delete')}
                </button>
            </div>
        </article>
    );
}
