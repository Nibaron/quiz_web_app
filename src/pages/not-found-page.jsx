import { Link, useLocation, useNavigate } from "react-router-dom";
import StatusPage from "../components/common/status-page";
import useTranslation from '../hooks/useTranslation';
import { ArrowLeftIcon } from "../assets/icons";

const NotFoundPage = () => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { t, n } = useTranslation();

    const goBack = () => {
        if (window.history.state?.idx > 0) navigate(-1);
        else navigate('/');
    };

    return (
        <StatusPage
            code={n(404)}
            icon="compass"
            title={t('statusPages.notFoundTitle')}
            message={t('statusPages.notFoundText')}
            actions={
                <>
                    <Link to="/" className="btn-primary px-6">{t('statusPages.goHome')}</Link>
                    <button type="button" className="btn-outline px-6" onClick={goBack}>
                        <ArrowLeftIcon /> {t('statusPages.goBack')}
                    </button>
                </>
            }
        >
            <p className="mt-5 text-xs uppercase tracking-wide text-muted">{t('statusPages.requestedPath')}</p>
            <code className="mt-1 inline-block max-w-full truncate rounded-lg bg-primary-50 px-3 py-1.5 text-sm text-primary" dir="ltr">
                {pathname}
            </code>
        </StatusPage>
    );
};

export default NotFoundPage;
