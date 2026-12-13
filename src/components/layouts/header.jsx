import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import Logo from '../../assets/logo.svg';
import { useAuth } from '../../hooks/useAuth';
import Avatar from '../common/avatar';
import LanguageToggle from '../common/language-toggle';
import useTranslation from '../../hooks/useTranslation';
import { ArrowRightIcon, EyeIcon } from '../../assets/icons';

const Header = () => {
    const navigate = useNavigate();
    const { auth, setAuth } = useAuth();
    const { t } = useTranslation();
    const user = auth?.user;
    const [scrolled, setScrolled] = useState(false);

    // Show a border and shadow only after the page is scrolled
    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    const handleLogout = () => {
        setAuth({});
        localStorage.removeItem("auth");
        navigate("/login");
    }

    return (
        <header
            className={`sticky top-0 z-40 mb-6 w-full transition-all duration-200 ${scrolled
                ? 'bg-background/70 backdrop-blur-md border-b border-primary-100 shadow-sm'
                : 'bg-transparent border-b border-transparent'
                }`}
        >
            <div className="container mx-auto flex items-center justify-between gap-4 py-3">
                <Link to="/" aria-label={t('header.goHome')}>
                    <img src={Logo} className="h-7" alt="Quizzes" />
                </Link>

                {user ? (
                    <div className="flex items-center gap-2 sm:gap-4">
                        <LanguageToggle />
                        {user.role === 'admin' && (
                            <Link to="/admin/dashboard" className="btn-ghost hidden sm:inline-flex">
                                {t('header.dashboard')}
                            </Link>
                        )}

                        <Link
                            to="/profile"
                            className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors hover:bg-primary-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                            title={t('header.profile')}
                            aria-label={t('header.profile')}
                        >
                            <Avatar name={user.full_name} src={user.avatar} size="sm" />
                            <span className="hidden sm:block font-semibold text-primary max-w-[12rem] truncate">
                                {user.full_name}
                            </span>
                        </Link>

                        <button className="btn-outline" onClick={handleLogout}>
                            {t('header.logout')}
                        </button>
                    </div>
                ) : (
                    <div className="flex items-center gap-2">
                        <LanguageToggle />
                        <Link to="/login" className="btn-ghost">{t('header.login')}</Link>
                        <Link to="/register" className="btn-primary">{t('header.signUp')}</Link>
                    </div>
                )}
            </div>

            {/* Admins can browse the site but not take quizzes */}
            {user?.role === 'admin' && (
                <div className="border-t border-primary-100 bg-primary-50/90">
                    <div className="container mx-auto flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                        <span className="flex items-center gap-2 text-primary"><EyeIcon /> {t('adminView.notice')}</span>
                        <Link to="/admin/dashboard" className="font-semibold text-secondary hover:underline">
                            {t('adminView.openDashboard')} <ArrowRightIcon className="text-xs" />
                        </Link>
                    </div>
                </div>
            )}
        </header>
    );
};

export default Header;
