import useTranslation from '../../hooks/useTranslation';
import { CheckIcon } from '../../assets/icons';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * One question in the admin editor, with its correct answer highlighted.
 */
export default function AdminQuestionCard({ index, questionData, isEditing, onEdit, onDelete }) {
    const { question, options = [], correctAnswer, marks } = questionData;
    const { t, n } = useTranslation();

    return (
        <article className={`card overflow-hidden transition-shadow ${isEditing ? 'ring-2 ring-secondary' : ''}`}>
            <div className="p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                    <h3 className="font-semibold leading-snug text-primary">
                        <span className="mr-1 text-muted">{n(index)}.</span> {question}
                    </h3>
                    {marks > 0 && (
                        <span className="badge shrink-0 bg-primary-50 text-primary">{t('admin.questionCard.marks', { count: marks })}</span>
                    )}
                </div>

                <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {options.map((option, idx) => {
                        const isCorrect = option === correctAnswer;
                        return (
                            <li
                                key={idx}
                                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${isCorrect ? 'bg-success-light/70 font-semibold text-success' : 'text-foreground'}`}
                            >
                                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded text-xs font-bold ${isCorrect ? 'bg-success text-white' : 'bg-primary-50 text-primary'}`}>
                                    {isCorrect ? <CheckIcon /> : OPTION_LETTERS[idx]}
                                </span>
                                <span className="min-w-0 break-words">{option}</span>
                            </li>
                        );
                    })}
                </ul>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 bg-primary-50/40 px-5 py-2">
                <button type="button" className="btn-ghost !px-3 !py-1.5 text-sm" onClick={onEdit}>
                    {isEditing ? t('admin.questionCard.editing') : t('common.edit')}
                </button>
                <button
                    type="button"
                    className="btn !px-3 !py-1.5 text-sm text-danger hover:bg-danger-light"
                    onClick={onDelete}
                >
                    {t('common.delete')}
                </button>
            </div>
        </article>
    )
}
