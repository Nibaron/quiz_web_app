import { Link } from 'react-router-dom';
import { categoryText, getCategoryTheme } from '../../utils/category-theme';
import useTranslation from '../../hooks/useTranslation';
import { ArrowRightIcon } from '../../assets/icons';


export default function CategoryCard({ category, isGuest }) {
    const { t, n } = useTranslation();
    const theme = getCategoryTheme(category);
    const { name, description } = categoryText(category, t);
    const total = category?.quiz_count ?? 0;
    const completed = category?.completed_count ?? 0;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    const isEmpty = total === 0;

    return (
        <Link
            to={`/category/${category.slug || category.id}`}
            className="group card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
        >
            {/* Colored header with the icon */}
            <div className={`relative flex h-28 items-center justify-between overflow-hidden bg-gradient-to-br px-5 ${theme.gradient}`}>
                <div className="pointer-events-none absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/30" />
                <div className="pointer-events-none absolute -bottom-10 right-12 h-20 w-20 rounded-full bg-white/20" />

                <span
                    className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/70 text-3xl shadow-sm transition-transform duration-200 group-hover:scale-110"
                    aria-hidden="true"
                >
                    {category.icon || '📚'}
                </span>

                <span className="badge relative bg-white/90 text-primary">
                    {t('categoryCard.quizCount', { count: total })}
                </span>
            </div>

            {/* Body */}
            <div className="flex flex-1 flex-col p-5">
                <h3 className="font-display text-2xl leading-tight text-primary line-clamp-1" title={name}>
                    {name}
                </h3>
                <p className="mt-1 text-sm text-muted line-clamp-2 min-h-[2.5rem]">
                    {description || t('categoryCard.defaultDescription')}
                </p>

                <div className="mt-auto pt-4">
                    {!isGuest && !isEmpty && (
                        <div className="mb-3">
                            <div className="mb-1 flex justify-between text-xs text-muted">
                                <span>{t('categoryCard.completedOf', { completed, total })}</span>
                                <span>{n(progress)}%</span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
                                <div
                                    className={`h-full rounded-full transition-all duration-700 ${theme.bar}`}
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                        <span className="text-xs text-muted">
                            {isEmpty ? t('categoryCard.comingSoon') : progress === 100 && !isGuest ? t('categoryCard.allDone') : t('categoryCard.explore')}
                        </span>
                        <span className={`inline-flex items-center gap-1 text-sm font-semibold ${theme.text}`}>
                            {t('categoryCard.viewQuizzes')} <ArrowRightIcon className="transition-transform group-hover:translate-x-1" />
                        </span>
                    </div>
                </div>
            </div>
        </Link>
    );
}
