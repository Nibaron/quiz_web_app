import { getQuestionStatus } from '../../utils/question-status';
import useTranslation from '../../hooks/useTranslation';
import { CheckIcon, CloseIcon } from '../../assets/icons';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const STATUS = {
    correct: { labelKey: 'review.correct', pill: 'bg-success-light text-success', border: 'border-l-success' },
    wrong: { labelKey: 'review.wrong', pill: 'bg-danger-light text-danger', border: 'border-l-danger' },
    skipped: { labelKey: 'review.skipped', pill: 'bg-amber-100 text-amber-700', border: 'border-l-amber-400' },
};



/**
 * Review card for one answered question on the result page.
 * Marks the correct option in green and the user's wrong pick in red.
 */
export default function Question({ index, title, options = [], answer, submitted_answer, marks }) {
    const { t } = useTranslation();
    const status = getQuestionStatus(answer, submitted_answer);
    const style = STATUS[status];

    return (
        <article className={`card overflow-hidden border-l-4 ${style.border}`}>
            <div className="p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold uppercase tracking-wide text-muted">{t('review.questionNumber', { number: index })}</span>
                    <div className="flex items-center gap-2">
                        {marks > 0 && (
                            <span className="text-xs text-muted">
                                {t('review.marksGot', { got: status === 'correct' ? marks : 0, count: marks })}
                            </span>
                        )}
                        <span className={`badge ${style.pill}`}>
                            {status === 'correct' && <CheckIcon />}
                            {status === 'wrong' && <CloseIcon />}
                            {t(style.labelKey)}
                        </span>
                    </div>
                </div>

                <h3 className="mb-4 text-lg font-semibold leading-snug text-primary">{title}</h3>

                <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {options.map((option, idx) => {
                        const isCorrectOption = option === answer;
                        const isUserPick = option === submitted_answer;

                        let rowClass = 'border-gray-200 bg-white text-foreground';
                        let letterClass = 'bg-primary-50 text-primary';
                        if (isCorrectOption) {
                            rowClass = 'border-success bg-success-light/60 text-success';
                            letterClass = 'bg-success text-white';
                        } else if (isUserPick) {
                            rowClass = 'border-danger bg-danger-light/60 text-danger';
                            letterClass = 'bg-danger text-white';
                        }

                        return (
                            <li key={idx} className={`flex items-center gap-3 rounded-lg border px-3 py-2 ${rowClass}`}>
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${letterClass}`}>
                                    {isCorrectOption ? <CheckIcon /> : isUserPick ? <CloseIcon /> : (OPTION_LETTERS[idx] ?? idx + 1)}
                                </span>
                                <span className={`flex-1 ${isCorrectOption || isUserPick ? 'font-semibold' : ''}`}>{option}</span>
                                {isUserPick && (
                                    <span className="shrink-0 text-xs font-semibold uppercase tracking-wide">{t('review.yourAnswer')}</span>
                                )}
                                {isCorrectOption && !isUserPick && (
                                    <span className="shrink-0 text-xs font-semibold uppercase tracking-wide">{t('review.correctAnswer')}</span>
                                )}
                            </li>
                        );
                    })}
                </ul>

                {status === 'skipped' && (
                    <p className="mt-3 text-sm text-amber-700">{t('review.notAnswered')}</p>
                )}
            </div>
        </article>
    );
}
