import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Spin } from 'antd';

import Header from '../components/layouts/header';
import Footer from '../components/layouts/footer';
import Breadcrumb from '../components/common/breadcrumb';
import Avatar from '../components/common/avatar';
import AuthInput, { FormAlert, SubmitButton } from '../components/auth/auth-input';
import { useAuth } from '../hooks/useAuth';
import useAxios from '../hooks/useAxios';
import useTranslation from '../hooks/useTranslation';
import { BANNER_CLASS } from '../utils/category-theme';
import { getErrorMessage, inputClass } from '../utils/form-helpers';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, resizeImageToDataUrl } from '../utils/resize-image';
import { CameraIcon, LoadingIcon } from '../assets/icons';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;
const FLASH_MS = 3_000;

// A message that disappears by itself after a few seconds
function useFlash() {
    const [flash, setFlash] = useState(null);
    useEffect(() => {
        if (!flash) return;
        const timer = setTimeout(() => setFlash(null), FLASH_MS);
        return () => clearTimeout(timer);
    }, [flash]);
    return [flash, setFlash];
}


/* ---------- Profile picture ---------- */

function PictureCard({ user, onUpdated }) {
    const { t } = useTranslation();
    const { api } = useAxios();
    const fileRef = useRef(null);
    const [busy, setBusy] = useState(null); // 'upload' | 'remove' | null
    const [flash, setFlash] = useFlash();

    const handleFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = ''; // allow choosing the same file again
        if (!file) return;

        if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return setFlash({ type: 'error', text: t('profile.invalidType') });
        if (file.size > MAX_IMAGE_BYTES) return setFlash({ type: 'error', text: t('profile.tooLarge') });

        setBusy('upload');
        try {
            let avatar;
            try {
                avatar = await resizeImageToDataUrl(file);
            } catch {
                setFlash({ type: 'error', text: t('profile.readFailed') });
                return;
            }
            const response = await api.put(`${BASE_URL}/users/me/avatar`, { avatar });
            onUpdated(response.data.data);
            setFlash({ type: 'success', text: t('profile.pictureUpdated') });
        } catch (error) {
            setFlash({ type: 'error', text: getErrorMessage(error, t('profile.pictureFailed'), t('common.networkError')) });
        } finally {
            setBusy(null);
        }
    };

    const removePicture = async () => {
        setBusy('remove');
        try {
            const response = await api.delete(`${BASE_URL}/users/me/avatar`);
            onUpdated(response.data.data);
            setFlash({ type: 'success', text: t('profile.pictureRemoved') });
        } catch (error) {
            setFlash({ type: 'error', text: getErrorMessage(error, t('profile.pictureFailed'), t('common.networkError')) });
        } finally {
            setBusy(null);
        }
    };

    return (
        <section className="card p-6">
            <h2 className="text-lg font-semibold text-primary">{t('profile.pictureTitle')}</h2>

            <div className="mt-5 flex flex-col items-center text-center">
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={Boolean(busy)}
                    className="group relative rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-secondary/40"
                    aria-label={user?.avatar ? t('profile.change') : t('profile.upload')}
                >
                    <Avatar name={user?.full_name} src={user?.avatar} size="2xl" className="ring-4 ring-primary-50" />
                    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-primary/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <CameraIcon />
                    </span>
                    {busy && (
                        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-white/70">
                            <Spin />
                        </span>
                    )}
                </button>

                <input
                    ref={fileRef}
                    type="file"
                    accept={ACCEPTED_IMAGE_TYPES.join(',')}
                    className="hidden"
                    onChange={handleFile}
                />

                <div className="mt-5 flex flex-wrap justify-center gap-2">
                    <button type="button" className="btn-primary" onClick={() => fileRef.current?.click()} disabled={Boolean(busy)}>
                        <CameraIcon />
                        {busy === 'upload' ? t('profile.uploading') : user?.avatar ? t('profile.change') : t('profile.upload')}
                    </button>
                    {user?.avatar && (
                        <button type="button" className="btn text-danger hover:bg-danger-light" onClick={removePicture} disabled={Boolean(busy)}>
                            {busy === 'remove' ? t('profile.removing') : t('profile.remove')}
                        </button>
                    )}
                </div>
                <p className="mt-3 text-xs text-muted">{t('profile.pictureHint')}</p>
            </div>

            {flash && <div className="mt-4"><FormAlert type={flash.type}>{flash.text}</FormAlert></div>}
        </section>
    );
}

/* ---------- Name ---------- */

function InfoCard({ user, onUpdated }) {
    const { t } = useTranslation();
    const { api } = useAxios();
    const [flash, setFlash] = useFlash();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting, isDirty },
    } = useForm({ defaultValues: { full_name: user?.full_name ?? '' } });

    // Keep the field in sync when the profile is (re)loaded
    useEffect(() => { reset({ full_name: user?.full_name ?? '' }); }, [user?.full_name, reset]);

    const submit = async ({ full_name }) => {
        try {
            const response = await api.patch(`${BASE_URL}/users/me`, { full_name: full_name.trim() });
            onUpdated(response.data.data);
            setFlash({ type: 'success', text: t('profile.nameSaved') });
        } catch (error) {
            setFlash({ type: 'error', text: getErrorMessage(error, t('profile.nameFailed'), t('common.networkError')) });
        }
    };

    return (
        <section className="card p-6">
            <h2 className="text-lg font-semibold text-primary">{t('profile.infoTitle')}</h2>
            <p className="text-sm text-muted">{t('profile.infoSubtitle')}</p>

            <form onSubmit={handleSubmit(submit)} noValidate className="mt-5 space-y-5">
                <div>
                    <label htmlFor="profile-name" className="mb-1.5 block text-sm font-semibold text-primary">{t('profile.fullName')}</label>
                    <input
                        id="profile-name"
                        autoComplete="name"
                        className={inputClass(errors.full_name)}
                        {...register('full_name', {
                            required: t('auth.nameRequired'),
                            validate: value => value.trim().length >= 2 || t('auth.nameMin'),
                        })}
                    />
                    {errors.full_name && <p role="alert" className="mt-1 text-sm text-danger">{errors.full_name.message}</p>}
                </div>

                <div>
                    <label htmlFor="profile-email" className="mb-1.5 block text-sm font-semibold text-primary">{t('profile.email')}</label>
                    <input
                        id="profile-email"
                        value={user?.email ?? ''}
                        readOnly
                        disabled
                        className={`${inputClass(false)} cursor-not-allowed bg-gray-50 text-muted`}
                    />
                    <p className="mt-1 text-xs text-muted">{t('profile.emailHint')}</p>
                </div>

                {flash && <FormAlert type={flash.type}>{flash.text}</FormAlert>}

                <button type="submit" className="btn-primary px-6" disabled={isSubmitting || !isDirty}>
                    {isSubmitting && <LoadingIcon />}
                    {isSubmitting ? t('common.saving') : t('profile.saveChanges')}
                </button>
            </form>
        </section>
    );
}

/* ---------- Password ---------- */

// The API answers in English; show these two in the current language
const PASSWORD_ERRORS = {
    'Current password is incorrect': 'profile.currentWrong',
    'New password must be different from the current one': 'profile.samePassword',
};

function PasswordCard() {
    const { t } = useTranslation();
    const { api } = useAxios();
    const [flash, setFlash] = useFlash();
    const {
        register,
        handleSubmit,
        watch,
        reset,
        setError,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' } });
    const newPassword = watch('newPassword');

    const submit = async ({ currentPassword, newPassword: next }) => {
        try {
            await api.patch(`${BASE_URL}/users/me/password`, { currentPassword, newPassword: next });
            reset();
            setFlash({ type: 'success', text: t('profile.passwordUpdated') });
        } catch (error) {
            const key = PASSWORD_ERRORS[error?.response?.data?.message];
            if (key === 'profile.currentWrong') {
                setError('currentPassword', { message: t(key) });
            } else if (key) {
                setError('newPassword', { message: t(key) });
            } else {
                setFlash({ type: 'error', text: getErrorMessage(error, t('profile.passwordFailed'), t('common.networkError')) });
            }
        }
    };

    return (
        <section className="card p-6">
            <h2 className="text-lg font-semibold text-primary">{t('profile.passwordTitle')}</h2>
            <p className="text-sm text-muted">{t('profile.passwordSubtitle')}</p>

            <form onSubmit={handleSubmit(submit)} noValidate className="mt-5 space-y-5">
                {/* Hidden username helps password managers save the right account */}
                <input type="text" name="username" autoComplete="username" className="hidden" readOnly tabIndex={-1} aria-hidden="true" />

                <AuthInput
                    id="current-password"
                    label={t('profile.currentPassword')}
                    type="password"
                    autoComplete="current-password"
                    error={errors.currentPassword}
                    {...register('currentPassword', { required: t('profile.currentRequired') })}
                />
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <AuthInput
                        id="new-password"
                        label={t('profile.newPassword')}
                        type="password"
                        autoComplete="new-password"
                        hint={t('auth.passwordHint')}
                        error={errors.newPassword}
                        {...register('newPassword', {
                            required: t('auth.passwordRequired'),
                            minLength: { value: 6, message: t('auth.passwordMin') },
                        })}
                    />
                    <AuthInput
                        id="confirm-new-password"
                        label={t('profile.confirmPassword')}
                        type="password"
                        autoComplete="new-password"
                        error={errors.confirmPassword}
                        {...register('confirmPassword', {
                            required: t('auth.confirmRequired'),
                            validate: value => value === newPassword || t('auth.passwordMismatch'),
                        })}
                    />
                </div>

                {flash && <FormAlert type={flash.type}>{flash.text}</FormAlert>}

                <div className="sm:w-56">
                    <SubmitButton loading={isSubmitting} loadingText={t('common.saving')}>{t('profile.updatePassword')}</SubmitButton>
                </div>
            </form>
        </section>
    );
}

/* ---------- Page ---------- */

export default function ProfilePage() {
    const { auth, setAuth } = useAuth();
    const { api } = useAxios();
    const { t, locale } = useTranslation();
    const [profile, setProfile] = useState(auth?.user ?? null);
    const [loadError, setLoadError] = useState(null);

    // Save changes locally and in the signed-in session (header, sidebar, ...)
    const applyProfile = useCallback((updated) => {
        setProfile(prev => ({ ...prev, ...updated }));
        setAuth(prev => ({ ...prev, user: { ...prev?.user, ...updated } }));
    }, [setAuth]);

    useEffect(() => {
        const load = async () => {
            try {
                const response = await api.get(`${BASE_URL}/users/me`);
                applyProfile(response.data.data);
            } catch (error) {
                setLoadError(error);
            }
        };
        load();
    }, [api, applyProfile]);

    const isAdmin = profile?.role === 'admin';
    const memberSince = profile?.createdAt
        ? new Date(profile.createdAt).toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
        : null;

    return (
        <main className="min-h-screen bg-background">
            <Header />
            <div className="container mx-auto pb-4">
                <Breadcrumb items={[{ label: t('profile.crumb') }]} />

                {/* Summary banner */}
                <section className={`${BANNER_CLASS} mb-8 p-6 sm:p-8`}>
                    <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />
                    <div className="relative flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
                        <Avatar name={profile?.full_name} src={profile?.avatar} size="xl" className="ring-4 ring-white/70" />
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                <h1 className="font-display text-3xl leading-tight sm:text-4xl">{profile?.full_name}</h1>
                                <span className={`badge ${isAdmin ? 'bg-secondary text-white' : 'bg-white/70 text-primary'}`}>
                                    {isAdmin ? t('profile.roleAdmin') : t('profile.roleUser')}
                                </span>
                            </div>
                            <p className="mt-1 truncate text-primary/70">{profile?.email}</p>
                            {memberSince && <p className="mt-1 text-sm text-primary/60">{t('profile.memberSince', { date: memberSince })}</p>}
                        </div>
                    </div>
                </section>

                {loadError && (
                    <div className="mb-6">
                        <FormAlert>{getErrorMessage(loadError, t('profile.loadError'), t('common.networkError'))}</FormAlert>
                    </div>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <PictureCard user={profile} onUpdated={applyProfile} />
                    <div className="space-y-6 lg:col-span-2">
                        <InfoCard user={profile} onUpdated={applyProfile} />
                        <PasswordCard />
                    </div>
                </div>

                <Footer />
            </div>
        </main>
    );
}
