import { forwardRef, useState } from 'react';
import { Alert } from 'antd';
import useTranslation from '../../hooks/useTranslation';
import { EyeIcon, EyeOffIcon, LoadingIcon } from '../../assets/icons';


/**
 * Labeled input for the auth forms. Works with react-hook-form's `register()`.
 * `type="password"` adds a show / hide toggle.
 */
const AuthInput = forwardRef(function AuthInput({ id, label, error, hint, type = 'text', ...props }, ref) {
    const [visible, setVisible] = useState(false);
    const { t } = useTranslation();
    const isPassword = type === 'password';
    const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-primary">{label}</label>
            <div className="relative">
                <input
                    id={id}
                    ref={ref}
                    type={isPassword && visible ? 'text' : type}
                    aria-invalid={error ? 'true' : 'false'}
                    aria-describedby={describedBy}
                    className={`w-full rounded-lg border bg-white px-4 py-2.5 text-foreground placeholder:text-gray-400 focus:outline-none focus:ring-2 ${isPassword ? 'pr-11' : ''} ${error
                        ? 'border-danger focus:border-danger focus:ring-danger/20'
                        : 'border-gray-200 focus:border-secondary focus:ring-secondary/20'
                        }`}
                    {...props}
                />
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setVisible(v => !v)}
                        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                        aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
                        title={visible ? t('auth.hidePassword') : t('auth.showPassword')}
                    >
                        {visible ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                )}
            </div>
            {error ? (
                <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-danger">{error.message}</p>
            ) : hint ? (
                <p id={`${id}-hint`} className="mt-1 text-xs text-muted">{hint}</p>
            ) : null}
        </div>
    );
});

export default AuthInput;

export const SubmitButton = ({ loading, children, loadingText }) => (
    <button type="submit" className="btn-primary w-full py-3 text-base" disabled={loading}>
        {loading && <LoadingIcon />}
        {loading ? loadingText : children}
    </button>
);

// Success / error message (Ant Design Alert); renders nothing without children
export const FormAlert = ({ type = 'error', children }) => {
    if (!children) return null;
    return <Alert type={type} showIcon title={children} role={type === 'error' ? 'alert' : 'status'} />;
};
