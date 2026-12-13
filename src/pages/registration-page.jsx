import { Link, useLocation } from "react-router-dom";
import RegisterForm from "../components/auth/register-form";
import AuthLayout from "../components/auth/auth-layout";
import useTranslation from "../hooks/useTranslation";

const RegistrationPage = () => {
    const location = useLocation();
    const { t } = useTranslation();

    return (
        <AuthLayout
            title={t('auth.registerTitle')}
            subtitle={t('auth.registerSubtitle')}
            footer={
                <p>
                    {t('auth.haveAccount')}{' '}
                    <Link to="/login" state={location.state} className="font-semibold text-secondary hover:underline">
                        {t('auth.signIn')}
                    </Link>
                </p>
            }
        >
            <RegisterForm />
        </AuthLayout>
    );
}

export default RegistrationPage
