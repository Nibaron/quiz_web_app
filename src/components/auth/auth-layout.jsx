import { Link } from 'react-router-dom';
import Logo from '../../assets/logo.svg';
import Illustration from '../../assets/Saly-1.png';
import LanguageToggle from '../common/language-toggle';
import useTranslation from '../../hooks/useTranslation';
import { UiIcon } from '../../assets/icons';

const FEATURES = [
    { icon: 'bulb', textKey: 'auth.featureTopics' },
    { icon: 'rise', textKey: 'auth.featureProgress' },
    { icon: 'trophy', textKey: 'auth.featureLeaderboard' },
];

/**
 * Two-column layout for the login and register pages.
 * Left: light brand panel (large screens only). Right: the form.
 */
export default function AuthLayout({ title, subtitle, children, footer }) {
    const { t } = useTranslation();
    return (
        <main className="min-h-screen bg-background lg:grid lg:grid-cols-2">
            {/* Brand panel */}
            <aside className="relative hidden overflow-hidden bg-gradient-to-br from-primary-100 via-primary-200 to-primary-300 p-12 text-primary lg:flex lg:flex-col lg:justify-between">
                <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/30" />
                <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/20" />

                <Link to="/" className="relative w-fit" aria-label={t('header.goHome')}>
                    <img src={Logo} className="h-8" alt="Quizzes" />
                </Link>

                <div className="relative">
                    <img src={Illustration} alt="" className="mx-auto mb-8 max-h-72 drop-shadow-xl" />
                    <h2 className="font-display text-4xl leading-tight">{t('auth.brandTitle')}</h2>
                    <p className="mt-2 max-w-md text-primary/70">
                        {t('auth.brandText')}
                    </p>
                    <ul className="mt-6 space-y-3">
                        {FEATURES.map(feature => (
                            <li key={feature.textKey} className="flex items-center gap-3">
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/70 text-lg" aria-hidden="true">
                                    <UiIcon name={feature.icon} className="text-secondary" />
                                </span>
                                <span className="font-semibold">{t(feature.textKey)}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative text-sm text-primary/60">&copy; {new Date().getFullYear()} Quizzes</p>
            </aside>

            {/* Form */}
            <section className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
                <LanguageToggle className="absolute right-4 top-4 sm:right-8 sm:top-6" />
                <div className="w-full max-w-md">
                    <Link to="/" className="mb-8 inline-block lg:hidden" aria-label={t('header.goHome')}>
                        <img src={Logo} className="h-8" alt="Quizzes" />
                    </Link>

                    <h1 className="text-3xl font-bold text-primary sm:text-4xl">{title}</h1>
                    {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}

                    <div className="card mt-8 p-6 sm:p-8">{children}</div>

                    {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
                </div>
            </section>
        </main>
    );
}
