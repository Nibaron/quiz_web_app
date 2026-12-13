import { Link, useNavigate } from "react-router-dom";
import StatusPage from "../components/common/status-page";
import useTranslation from "../hooks/useTranslation";
import { useAuth } from "../hooks/useAuth";

/**
 * Shown when a signed-in user opens a page their role cannot see (e.g. admin pages).
 * Guests are offered sign in instead.
 */
export default function UnauthorizedPage() {
    const navigate = useNavigate();
    const { t, n } = useTranslation();
    const { auth, setAuth } = useAuth();
    const isGuest = !auth?.user;

    // Sign out and go to login, so the user can continue with an account that has access
    const switchAccount = () => {
        setAuth({});
        localStorage.removeItem("auth");
        navigate("/login");
    };

    return (
        <StatusPage
            code={n(403)}
            icon="lock"
            title={t('statusPages.unauthorizedTitle')}
            message={isGuest ? t('statusPages.unauthorizedGuestText') : t('statusPages.unauthorizedText')}
            actions={
                isGuest ? (
                    <>
                        <Link to="/login" className="btn-primary px-6">{t('statusPages.signIn')}</Link>
                        <Link to="/" className="btn-outline px-6">{t('statusPages.goHome')}</Link>
                    </>
                ) : (
                    <>
                        <Link to="/" className="btn-primary px-6">{t('statusPages.goHome')}</Link>
                        <button type="button" className="btn-outline px-6" onClick={switchAccount}>
                            {t('statusPages.switchAccount')}
                        </button>
                    </>
                )
            }
        />
    );
}
