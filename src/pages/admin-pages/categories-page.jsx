import { useState } from 'react';
import AdminLayout from '../../components/admin-components/admin-layout';
import ConfirmDialog from '../../components/common/confirm-dialog';
import useAxios from '../../hooks/useAxios';
import useCategories from '../../hooks/useCategories';
import useTranslation from '../../hooks/useTranslation';
import { getErrorMessage } from '../../utils/form-helpers';

const EMPTY_FORM = { name: '', icon: '', description: '' };
const ICON_SUGGESTIONS = ['💻', '📘', '🤖', '🧮', '🌍', '🧪', '📜', '🎨', '🗣️', '⚽'];

const inputClass =
    'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary';

function CategoryForm({ initial = EMPTY_FORM, submitLabel, onSubmit, onCancel }) {
    const { t } = useTranslation();
    const [form, setForm] = useState(initial);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const update = (key) => (e) => setForm(prev => ({ ...prev, [key]: e.target.value }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) {
            setError(t('admin.categories.nameRequired'));
            return;
        }
        setSaving(true);
        setError('');
        try {
            await onSubmit({
                name: form.name.trim(),
                icon: form.icon.trim() || '📚',
                description: form.description.trim(),
            });
        } catch (err) {
            setError(getErrorMessage(err, t('common.genericError'), t('common.networkError')));
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            <div className="flex gap-3">
                <label className="w-24 shrink-0">
                    <span className="mb-1 block text-sm font-medium text-gray-700">{t('admin.categories.icon')}</span>
                    <input
                        value={form.icon}
                        onChange={update('icon')}
                        placeholder="📚"
                        maxLength={16}
                        className={`${inputClass} text-center text-xl`}
                    />
                </label>
                <label className="flex-1">
                    <span className="mb-1 block text-sm font-medium text-gray-700">{t('admin.categories.name')}</span>
                    <input
                        value={form.name}
                        onChange={update('name')}
                        placeholder={t('admin.categories.namePlaceholder')}
                        maxLength={60}
                        className={inputClass}
                    />
                </label>
            </div>

            <div className="flex flex-wrap gap-1" aria-label={t('admin.categories.iconSuggestions')}>
                {ICON_SUGGESTIONS.map(icon => (
                    <button
                        key={icon}
                        type="button"
                        onClick={() => setForm(prev => ({ ...prev, icon }))}
                        className={`h-8 w-8 rounded-md text-lg hover:bg-primary-50 ${form.icon === icon ? 'bg-primary-100 ring-1 ring-secondary' : ''}`}
                    >
                        {icon}
                    </button>
                ))}
            </div>

            <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">{t('admin.categories.description')}</span>
                <textarea
                    value={form.description}
                    onChange={update('description')}
                    rows={2}
                    maxLength={500}
                    placeholder={t('admin.categories.descriptionPlaceholder')}
                    className={inputClass}
                />
            </label>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-2">
                <button type="submit" className="btn-primary" disabled={saving}>
                    {saving ? t('common.saving') : submitLabel}
                </button>
                {onCancel && (
                    <button type="button" className="btn-outline" onClick={onCancel} disabled={saving}>
                        {t('common.cancel')}
                    </button>
                )}
            </div>
        </form>
    );
}

export default function CategoriesPage() {
    const { api } = useAxios();
    const { categories, loading, error, reload } = useCategories();
    const { t } = useTranslation();
    const [editingId, setEditingId] = useState(null);
    const [createKey, setCreateKey] = useState(0);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const baseUrl = `${import.meta.env.VITE_SERVER_BASE_URL}/admin/categories`;

    const handleCreate = async (data) => {
        await api.post(baseUrl, data);
        setCreateKey(k => k + 1); // reset the form
        reload();
    };

    const handleUpdate = async (id, data) => {
        await api.patch(`${baseUrl}/${id}`, data);
        setEditingId(null);
        reload();
    };

    const confirmDelete = async () => {
        setDeleting(true);
        setDeleteError('');
        try {
            await api.delete(`${baseUrl}/${toDelete.id}`);
            setToDelete(null);
            reload();
        } catch (err) {
            setDeleteError(getErrorMessage(err, t('admin.categories.deleteFailed'), t('common.networkError')));
        } finally {
            setDeleting(false);
        }
    };

    return (
        <AdminLayout
            title={t('admin.categories.title')}
            subtitle={t('admin.categories.subtitle')}
        >

                <div className="grid grid-cols-1 gap-8 xl:grid-cols-3">
                    {/* Create */}
                    <div className="card h-fit p-6 xl:col-span-1">
                        <h2 className="mb-4 text-lg font-semibold">{t('admin.categories.addTitle')}</h2>
                        <CategoryForm key={createKey} submitLabel={t('admin.categories.create')} onSubmit={handleCreate} />
                    </div>

                    {/* List */}
                    <div className="xl:col-span-2">

                        {loading && <p className="text-gray-500">{t('admin.categories.loading')}</p>}
                        {error && <p className="text-red-600">{t('admin.categories.loadError')}</p>}
                        {!loading && !error && categories.length === 0 && (
                            <p className="text-gray-500">{t('admin.categories.empty')}</p>
                        )}

                        <ul className="space-y-3">
                            {categories.map(category => (
                                <li key={category.id} className="card p-4">
                                    {editingId === category.id ? (
                                        <CategoryForm
                                            initial={{
                                                name: category.name ?? '',
                                                icon: category.icon ?? '',
                                                description: category.description ?? '',
                                            }}
                                            submitLabel={t('admin.categories.saveChanges')}
                                            onSubmit={(data) => handleUpdate(category.id, data)}
                                            onCancel={() => setEditingId(null)}
                                        />
                                    ) : (
                                        <div className="flex items-start gap-4">
                                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-2xl" aria-hidden="true">
                                                {category.icon || '📚'}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <h3 className="font-semibold text-lg">{category.name}</h3>
                                                <p className="text-sm text-gray-600 line-clamp-2">
                                                    {category.description || <span className="italic text-gray-400">{t('admin.categories.noDescription')}</span>}
                                                </p>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {t('admin.categories.published', { count: category.quiz_count })}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 gap-2">
                                                <button className="btn-outline !px-3 !py-1.5 text-sm" onClick={() => setEditingId(category.id)}>
                                                    {t('common.edit')}
                                                </button>
                                                <button
                                                    className="btn !px-3 !py-1.5 text-sm text-red-600 hover:bg-red-50"
                                                    onClick={() => { setDeleteError(''); setToDelete(category); }}
                                                >
                                                    {t('common.delete')}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

            <ConfirmDialog
                open={Boolean(toDelete)}
                title={t('admin.categories.deleteTitle', { name: toDelete?.name ?? '' })}
                tone="danger"
                confirmLabel={deleting ? t('common.deleting') : t('common.delete')}
                onConfirm={confirmDelete}
                onCancel={() => setToDelete(null)}
                busy={deleting}
                error={deleteError}
            >
                {toDelete?.quiz_count > 0 ? (
                    <p>{t('admin.categories.deleteMoves', { count: toDelete.quiz_count })}</p>
                ) : (
                    <p>{t('admin.categories.deleteNone')}</p>
                )}
            </ConfirmDialog>
        </AdminLayout>
    );
}
