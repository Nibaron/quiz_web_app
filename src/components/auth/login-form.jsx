import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { api } from "../../API";
import AuthInput, { FormAlert, SubmitButton } from "./auth-input";
import { EMAIL_PATTERN, getErrorMessage, getRedirectTarget } from "../../utils/form-helpers";
import useTranslation from "../../hooks/useTranslation";

const LoginForm = () => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const location = useLocation();
    const { setAuth } = useAuth();

    // Set by the register page after a successful sign up
    const registeredEmail = location.state?.registered ? location.state.email : '';

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
    } = useForm({ defaultValues: { email: registeredEmail ?? '', password: '' } });

    const submitForm = async (formData) => {
        try {
            const response = await api.post(`${import.meta.env.VITE_SERVER_BASE_URL}/auth/login`, formData, { skipAuth: true });
            const { tokens, user } = response?.data?.data ?? {};
            if (!tokens) throw new Error('No token in response');

            setAuth({ user, authToken: tokens.accessToken, refreshToken: tokens.refreshToken });

            // Back to the page the user wanted, otherwise home (admins: dashboard)
            navigate(getRedirectTarget(location.state?.from, user?.role), { replace: true });
        } catch (error) {
            console.error(error);
            setError("root.server", {
                type: "server",
                message: getErrorMessage(error, t('auth.signInFailed'), t('common.networkError')),
            });
        }
    }

    return (
        <form onSubmit={handleSubmit(submitForm)} noValidate className="space-y-5">
            {registeredEmail && !errors.root?.server && (
                <FormAlert type="success">{t('auth.accountCreated')}</FormAlert>
            )}
            <FormAlert>{errors.root?.server?.message}</FormAlert>

            <AuthInput
                id="email"
                label={t('auth.email')}
                type="email"
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="email"
                autoFocus={!registeredEmail}
                error={errors.email}
                {...register("email", {
                    required: t('auth.emailRequired'),
                    pattern: { value: EMAIL_PATTERN.value, message: t('auth.emailInvalid') },
                })}
            />

            <AuthInput
                id="password"
                label={t('auth.password')}
                type="password"
                placeholder={t('auth.passwordPlaceholder')}
                autoComplete="current-password"
                autoFocus={!!registeredEmail}
                error={errors.password}
                {...register("password", { required: t('auth.passwordRequired') })}
            />

            <SubmitButton loading={isSubmitting} loadingText={t('auth.signingIn')}>{t('auth.signIn')}</SubmitButton>
        </form>
    )
}

export default LoginForm;
