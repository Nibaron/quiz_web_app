import { Link } from 'react-router-dom';
import Header from '../layouts/header';
import Footer from '../layouts/footer';
import Logo from '../../assets/logo.svg';
import LanguageToggle from './language-toggle';
import { UiIcon } from '../../assets/icons';

/**
 * Shared layout for 404, 403 and crash pages.
 * `code` is the big number (optional), `icon` a UiIcon name, `actions` the buttons.
 * `minimal` skips the full header (used by the error boundary, where the
 * header itself might be what crashed).
 */
export default function StatusPage({ code, icon, title, message, actions, children, minimal = false }) {
    return (
        <main className="flex min-h-screen flex-col bg-background">
            {minimal ? (
                <div className="container mx-auto flex items-center justify-between py-4">
                    <Link to="/" reloadDocument><img src={Logo} className="h-7" alt="Quizzes" /></Link>
                    <LanguageToggle />
                </div>
            ) : (
                <Header />
            )}

            <div className="container mx-auto flex flex-1 items-center justify-center py-10">
                <section className="card relative w-full max-w-xl overflow-hidden px-6 py-10 text-center sm:px-12 sm:py-14">
                    {/* Decorative blobs */}
                    <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary-100/70" />
                    <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-primary-50" />

                    <div className="relative">
                        {code && (
                            <p
                                className="select-none bg-gradient-to-br from-primary via-secondary to-primary-400 bg-clip-text font-display text-8xl leading-none text-transparent sm:text-9xl"
                                aria-hidden="true"
                            >
                                {code}
                            </p>
                        )}

                        <div
                            className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-white text-4xl shadow-card ring-4 ring-primary-50 ${code ? '-mt-4' : ''}`}
                            aria-hidden="true"
                        >
                            <span className="text-secondary">{typeof icon === 'string' ? <UiIcon name={icon} /> : icon}</span>
                        </div>

                        <h1 className="mt-6 text-2xl font-bold text-primary sm:text-3xl">{title}</h1>
                        {message && <p className="mx-auto mt-2 max-w-md text-muted">{message}</p>}

                        {children}

                        {actions && (
                            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{actions}</div>
                        )}
                    </div>
                </section>
            </div>

            {!minimal && <div className="container mx-auto"><Footer /></div>}
        </main>
    );
}
