import { useForm } from 'react-hook-form';
import { Alert } from 'antd';
import { Link } from 'react-router-dom';
import useCategories from '../../hooks/useCategories';
import { getErrorMessage, inputClass } from '../../utils/form-helpers';
import useTranslation from '../../hooks/useTranslation';
import { LoadingIcon } from '../../assets/icons';

/**
 * Title, description and category of a quiz. Used to create a quiz and to edit its details.
 * `onSubmit(values)` must return a promise; its error message is shown in the form.
 */
export default function QuizDetailsForm({ initialValues, submitLabel, onSubmit, onCancel }) {
    const { categories, loading: categoriesLoading } = useCategories();
    const { t } = useTranslation();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
    } = useForm({
        defaultValues: {
            title: initialValues?.title ?? '',
            description: initialValues?.description ?? '',
            categoryId: initialValues?.categoryId ?? '',
        },
    });

    const submit = async (values) => {
        try {
            await onSubmit({
                title: values.title.trim(),
                description: values.description.trim(),
                categoryId: values.categoryId || null,
            });
        } catch (error) {
            console.error(error);
            setError('root.server', { message: getErrorMessage(error, t('admin.detailsForm.saveFailed'), t('common.networkError')) });
        }
    };

    return (
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
            {errors.root?.server && <Alert type="error" showIcon title={errors.root.server.message} />}

            <div>
                <label htmlFor="quiz-title" className="mb-1.5 block text-sm font-semibold text-primary">{t('admin.detailsForm.title')}</label>
                <input
                    id="quiz-title"
                    className={inputClass(errors.title)}
                    placeholder={t('admin.detailsForm.titlePlaceholder')}
                    autoFocus
                    {...register('title', {
                        required: t('admin.detailsForm.titleRequired'),
                        validate: value => value.trim().length >= 3 || t('admin.detailsForm.titleMin'),
                    })}
                />
                {errors.title && <p role="alert" className="mt-1 text-sm text-danger">{errors.title.message}</p>}
            </div>

            <div>
                <label htmlFor="quiz-description" className="mb-1.5 block text-sm font-semibold text-primary">{t('admin.detailsForm.description')}</label>
                <textarea
                    id="quiz-description"
                    rows={4}
                    className={inputClass(errors.description)}
                    placeholder={t('admin.detailsForm.descriptionPlaceholder')}
                    {...register('description', { required: t('admin.detailsForm.descriptionRequired') })}
                />
                {errors.description && <p role="alert" className="mt-1 text-sm text-danger">{errors.description.message}</p>}
            </div>

            <div>
                <label htmlFor="quiz-category" className="mb-1.5 block text-sm font-semibold text-primary">{t('admin.detailsForm.category')}</label>
                <select
                    id="quiz-category"
                    className={inputClass(false)}
                    disabled={categoriesLoading}
                    {...register('categoryId')}
                >
                    <option value="">{t('admin.detailsForm.noCategory')}</option>
                    {categories.map(category => (
                        <option key={category.id} value={category.id}>
                            {category.icon} {category.name}
                        </option>
                    ))}
                </select>
                <p className="mt-1 text-xs text-muted">
                    {t('admin.detailsForm.needNew')} <Link to="/admin/categories" className="font-semibold text-secondary hover:underline">{t('admin.detailsForm.manageCategories')}</Link>
                </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="btn-primary px-6" disabled={isSubmitting}>
                    {isSubmitting && <LoadingIcon />}
                    {isSubmitting ? t('common.saving') : submitLabel}
                </button>
                {onCancel && (
                    <button type="button" className="btn-outline" onClick={onCancel} disabled={isSubmitting}>
                        {t('common.cancel')}
                    </button>
                )}
            </div>
        </form>
    );
}
