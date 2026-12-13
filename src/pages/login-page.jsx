import { Link, useLocation } from "react-router-dom";
import LoginForm from "../components/auth/login-form";
import AuthLayout from "../components/auth/auth-layout";
import useTranslation from "../hooks/useTranslation";

const LoginPage = () => {
    const location = useLocation();
    const { t } = useTranslation();

    return (
        <AuthLayout
            title={t('auth.loginTitle')}
            subtitle={t('auth.loginSubtitle')}
            footer={
                <p>
                    {t('auth.noAccount')}{' '}
                    {/* Keep the page the user wanted, so sign up can lead back to it */}
                    <Link to="/register" state={location.state} className="font-semibold text-secondary hover:underline">
                        {t('auth.createOne')}
                    </Link>
                </p>
            }
        >
            <LoginForm />
        </AuthLayout>
    );
};

export default LoginPage;
