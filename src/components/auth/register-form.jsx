import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";

import AuthInput, { FormAlert, SubmitButton } from "./auth-input";
import { api } from "../../API";
import { EMAIL_PATTERN, getErrorMessage } from "../../utils/form-helpers";
import useTranslation from "../../hooks/useTranslation";

export default function RegisterForm() {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const location = useLocation();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
        watch,
    } = useForm();

    const password = watch('password');

    const submitForm = async ({ full_name, email, password }) => {
        // confirmPassword is only checked in the form, it is not sent
        const formData = { full_name: full_name.trim(), email, password };
        try {
            await api.post(`${import.meta.env.VITE_SERVER_BASE_URL}/auth/register`, formData, { skipAuth: true });

            // Go to sign in with the email filled in, keeping the page the user wanted
            navigate("/login", {
                replace: true,
                state: { registered: true, email: formData.email, from: location.state?.from },
            });
        } catch (error) {
            console.error(error);
            const message = getErrorMessage(error, t('auth.registerFailed'), t('common.networkError'));
            if (error?.response?.status === 409) {
                setError('email', { type: 'server', message: t('auth.emailTaken') });
            } else {
                setError('root.server', { type: 'server', message });
            }
        }
    }

    return (
        <form onSubmit={handleSubmit(submitForm)} noValidate className="space-y-5">
            <FormAlert>{errors.root?.server?.message}</FormAlert>

            <AuthInput
                id="full_name"
                label={t('auth.fullName')}
                placeholder={t('auth.fullNamePlaceholder')}
                autoComplete="name"
                autoFocus
                error={errors.full_name}
                {...register("full_name", {
                    required: t('auth.nameRequired'),
                    validate: value => value.trim().length >= 2 || t('auth.nameMin'),
                })}
            />

            <AuthInput
                id="email"
                label={t('auth.email')}
                type="email"
                placeholder={t('auth.emailPlaceholder')}
                autoComplete="email"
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
                placeholder={t('auth.newPasswordPlaceholder')}
                autoComplete="new-password"
                hint={t('auth.passwordHint')}
                error={errors.password}
                {...register("password", {
                    required: t('auth.passwordRequired'),
                    minLength: { value: 6, message: t('auth.passwordMin') },
                })}
            />

            <AuthInput
                id="confirmPassword"
                label={t('auth.confirmPassword')}
                type="password"
                placeholder={t('auth.confirmPasswordPlaceholder')}
                autoComplete="new-password"
                error={errors.confirmPassword}
                {...register("confirmPassword", {
                    required: t('auth.confirmRequired'),
                    validate: value => value === password || t('auth.passwordMismatch'),
                })}
            />

            <SubmitButton loading={isSubmitting} loadingText={t('auth.creatingAccount')}>{t('auth.createAccount')}</SubmitButton>
        </form>
    )
}
