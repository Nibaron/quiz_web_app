import { Fragment } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, ChevronRightIcon } from '../../assets/icons';
import useTranslation from '../../hooks/useTranslation';

/**
 * Back button + trail for admin pages, e.g. "Quizzes › React Basics — Results".
 * `items`: [{ label, to? }], the last one is the current page.
 * Back returns to the page the admin actually came from; when the page was opened
 * directly (no history) it goes to the previous item of the trail.
 */
export default function AdminBreadcrumb({ items = [] }) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const parent = [...items].reverse().find((item, index) => index > 0 && item.to);
    const goBack = () => {
        if (window.history.state?.idx > 0) navigate(-1);
        else navigate(parent?.to ?? '/admin/dashboard');
    };

    return (
        <nav className="mb-4 flex min-w-0 items-center gap-1 text-sm text-muted" aria-label="Breadcrumb">
            <button
                type="button"
                onClick={goBack}
                aria-label={t('common.goBack')}
                title={t('common.goBack')}
                className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary-100 bg-white text-primary shadow-sm transition-colors hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
                <ArrowLeftIcon />
            </button>

            {items.map((item, index) => {
                const isLast = index === items.length - 1;
                return (
                    <Fragment key={`${item.label}-${index}`}>
                        {index > 0 && <span className="shrink-0"><ChevronRightIcon /></span>}
                        {isLast || !item.to ? (
                            <span
                                className={`max-w-[16rem] truncate ${isLast ? 'font-semibold text-primary' : ''}`}
                                aria-current={isLast ? 'page' : undefined}
                                title={item.label}
                            >
                                {item.label}
                            </span>
                        ) : (
                            <Link
                                to={item.to}
                                state={item.state}
                                className="max-w-[16rem] truncate hover:text-primary hover:underline underline-offset-4"
                                title={item.label}
                            >
                                {item.label}
                            </Link>
                        )}
                    </Fragment>
                );
            })}
        </nav>
    );
}
