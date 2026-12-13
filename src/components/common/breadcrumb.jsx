import { Fragment } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeftIcon, ChevronRightIcon } from '../../assets/icons';
import useTranslation from '../../hooks/useTranslation';

/**
 * Back button + "Home › Category › Quiz › Result" trail.
 * `items`: [{ label, to? }]. The last item is the current page (no link).
 * `onBack`: optional custom back handler (default: previous page, or home).
 */
export default function Breadcrumb({ items = [], onBack }) {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const handleBack = () => {
        if (onBack) return onBack();
        if (window.history.state?.idx > 0) navigate(-1);
        else navigate('/');
    };

    const trail = [{ label: t('common.home'), to: '/' }, ...items];

    return (
        <nav className="mb-4 flex min-w-0 items-center gap-1 text-sm text-muted" aria-label="Breadcrumb">
            <button
                type="button"
                onClick={handleBack}
                aria-label={t('common.goBack')}
                title={t('common.goBack')}
                className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-primary-100 bg-white text-primary shadow-sm transition-colors hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
            >
                <ArrowLeftIcon />
            </button>

            {trail.map((item, index) => {
                const isLast = index === trail.length - 1;
                return (
                    <Fragment key={`${item.label}-${index}`}>
                        {index > 0 && <span className="shrink-0"><ChevronRightIcon /></span>}
                        {isLast || !item.to ? (
                            <span
                                className={`max-w-[14rem] truncate ${isLast ? 'font-semibold text-primary' : ''}`}
                                aria-current={isLast ? 'page' : undefined}
                                title={item.label}
                            >
                                {item.label}
                            </span>
                        ) : (
                            <Link
                                to={item.to}
                                className="max-w-[14rem] truncate hover:text-primary hover:underline underline-offset-4"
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
