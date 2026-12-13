import { useFieldArray, useForm } from 'react-hook-form';
import { Alert } from 'antd';
import { getErrorMessage, inputClass } from '../../utils/form-helpers';
import useTranslation from '../../hooks/useTranslation';
import { CloseIcon, LoadingIcon, PlusIcon } from '../../assets/icons';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 6;

const toFormValues = (question) => {
    const options = question?.options?.length ? question.options : ['', '', '', ''];
    const correctIndex = question ? options.findIndex(option => option === question.correctAnswer) : -1;
    return {
        question: question?.question ?? '',
        options: options.map(value => ({ value })),
        correctIndex: correctIndex >= 0 ? String(correctIndex) : '',
        marks: question?.marks ?? 5,
    };
};

/**
 * Create or edit one question. `question` = null for a new one.
 * `onSubmit(payload)` gets { question, options, correctAnswer, marks } and must return a promise.
 */
export default function QuestionForm({ question, onSubmit, onCancel }) {
    const isEditing = Boolean(question);
    const { t } = useTranslation();
    const {
        register,
        control,
        handleSubmit,
        watch,
        setValue,
        setError,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: toFormValues(question) });

    const { fields, append, remove } = useFieldArray({ control, name: 'options' });
    const correctIndex = watch('correctIndex');

    const removeOption = (index) => {
        remove(index);
        // Keep the "correct" mark on the same option after the list shifts
        const current = Number(correctIndex);
        if (correctIndex === '') return;
        if (current === index) setValue('correctIndex', '');
        else if (current > index) setValue('correctIndex', String(current - 1));
    };

    const submit = async (values) => {
        const options = values.options.map(option => option.value.trim());

        const lowered = options.map(option => option.toLowerCase());
        const duplicate = lowered.findIndex((option, i) => lowered.indexOf(option) !== i);
        if (duplicate >= 0) {
            setError(`options.${duplicate}.value`, { message: t('admin.questionForm.optionDuplicate') });
            return;
        }
        if (values.correctIndex === '') {
            setError('correctIndex', { message: t('admin.questionForm.chooseCorrect') });
            return;
        }

        try {
            await onSubmit({
                question: values.question.trim(),
                options,
                correctAnswer: options[Number(values.correctIndex)],
                marks: Number(values.marks),
            });
        } catch (error) {
            console.error(error);
            setError('root.server', { message: getErrorMessage(error, t('admin.questionForm.saveFailed'), t('common.networkError')) });
        }
    };

    return (
        <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
            {errors.root?.server && <Alert type="error" showIcon title={errors.root.server.message} />}

            <div>
                <label htmlFor="question-text" className="mb-1.5 block text-sm font-semibold text-primary">{t('admin.questionForm.question')}</label>
                <textarea
                    id="question-text"
                    rows={2}
                    className={inputClass(errors.question)}
                    placeholder={t('admin.questionForm.questionPlaceholder')}
                    {...register('question', {
                        required: t('admin.questionForm.questionRequired'),
                        validate: value => value.trim().length > 0 || t('admin.questionForm.questionRequired'),
                    })}
                />
                {errors.question && <p role="alert" className="mt-1 text-sm text-danger">{errors.question.message}</p>}
            </div>

            <fieldset>
                <legend className="mb-1.5 text-sm font-semibold text-primary">{t('admin.questionForm.options')}</legend>
                <p className="mb-3 text-xs text-muted">{t('admin.questionForm.optionsHint')}</p>

                <div className="space-y-2">
                    {fields.map((field, index) => {
                        const isCorrect = correctIndex === String(index);
                        const optionError = errors.options?.[index]?.value;
                        return (
                            <div key={field.id}>
                                <div className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 transition-colors ${isCorrect
                                    ? 'border-success bg-success-light/50'
                                    : optionError ? 'border-danger bg-white' : 'border-gray-200 bg-white'
                                    }`}>
                                    <label className="flex cursor-pointer items-center gap-2 pl-1" title={t('admin.questionForm.markCorrect')}>
                                        <input
                                            type="radio"
                                            value={String(index)}
                                            className="h-4 w-4 accent-success"
                                            aria-label={t('admin.questionForm.optionIsCorrect', { letter: OPTION_LETTERS[index] })}
                                            {...register('correctIndex')}
                                        />
                                        <span className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold ${isCorrect ? 'bg-success text-white' : 'bg-primary-50 text-primary'}`}>
                                            {OPTION_LETTERS[index]}
                                        </span>
                                    </label>
                                    <input
                                        className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-foreground placeholder:text-gray-400 focus:outline-none"
                                        placeholder={t('admin.questionForm.option', { letter: OPTION_LETTERS[index] })}
                                        aria-label={t('admin.questionForm.option', { letter: OPTION_LETTERS[index] })}
                                        {...register(`options.${index}.value`, {
                                            validate: value => value.trim().length > 0 || t('admin.questionForm.optionEmpty'),
                                        })}
                                    />
                                    {isCorrect && <span className="hidden text-xs font-semibold text-success sm:inline">{t('admin.questionForm.correct')}</span>}
                                    <button
                                        type="button"
                                        onClick={() => removeOption(index)}
                                        disabled={fields.length <= MIN_OPTIONS}
                                        className="rounded-md p-1.5 text-muted hover:bg-danger-light hover:text-danger disabled:cursor-not-allowed disabled:opacity-30"
                                        aria-label={t('admin.questionForm.removeOptionLabel', { letter: OPTION_LETTERS[index] })}
                                        title={t('admin.questionForm.removeOption')}
                                    >
                                        <CloseIcon />
                                    </button>
                                </div>
                                {optionError && <p role="alert" className="mt-1 text-sm text-danger">{optionError.message}</p>}
                            </div>
                        );
                    })}
                </div>

                {fields.length < MAX_OPTIONS && (
                    <button type="button" className="btn-ghost mt-2 text-sm" onClick={() => append({ value: '' })}>
                        <PlusIcon /> {t('admin.questionForm.addOption')}
                    </button>
                )}
                {errors.correctIndex && <p role="alert" className="mt-1 text-sm text-danger">{errors.correctIndex.message}</p>}
            </fieldset>

            <div className="w-32">
                <label htmlFor="question-marks" className="mb-1.5 block text-sm font-semibold text-primary">{t('admin.questionForm.marks')}</label>
                <input
                    id="question-marks"
                    type="number"
                    min={1}
                    max={100}
                    className={inputClass(errors.marks)}
                    {...register('marks', {
                        required: t('admin.questionForm.required'),
                        min: { value: 1, message: t('admin.questionForm.marksMin') },
                        max: { value: 100, message: t('admin.questionForm.marksMax') },
                    })}
                />
                {errors.marks && <p role="alert" className="mt-1 text-sm text-danger">{errors.marks.message}</p>}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-5">
                <button type="submit" className="btn-primary px-6" disabled={isSubmitting}>
                    {isSubmitting && <LoadingIcon />}
                    {isSubmitting ? t('common.saving') : isEditing ? t('admin.questionForm.saveChanges') : t('admin.questionForm.addQuestion')}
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
