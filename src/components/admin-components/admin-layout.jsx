import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Sidebar from './sidebar';
import Logo from '../../assets/logo.svg';
import useTranslation from '../../hooks/useTranslation';
import { MenuIcon } from '../../assets/icons';


/**
 * Shell for every admin page: fixed sidebar on large screens,
 * top bar + slide-in drawer on small screens.
 */
export default function AdminLayout({ title, subtitle, actions, children }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const { t } = useTranslation();

    // Close the drawer when the page changes
    useEffect(() => setMenuOpen(false), [location.pathname]);

    return (
        <div className="min-h-screen bg-background">
            {/* Desktop sidebar: fixed, always top to bottom of the screen */}
            <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
                <Sidebar />
            </div>

            {/* Mobile top bar */}
            <header className="sticky top-0 z-30 flex items-center justify-between border-b border-primary-100 bg-white/80 px-4 py-3 backdrop-blur-md lg:hidden">
                <Link to="/admin/dashboard"><img src={Logo} className="h-6" alt="Quizzes" /></Link>
                <button
                    type="button"
                    className="rounded-lg p-2 text-primary hover:bg-primary-50"
                    onClick={() => setMenuOpen(true)}
                    aria-label={t('admin.openMenu')}
                >
                    <MenuIcon className="text-xl" />
                </button>
            </header>

            {/* Mobile drawer */}
            {menuOpen && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="absolute inset-0 bg-primary/40 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
                    <div className="absolute inset-y-0 left-0 shadow-xl">
                        <Sidebar onNavigate={() => setMenuOpen(false)} />
                    </div>
                </div>
            )}

            <main className="min-w-0 px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-10">
                {(title || actions) && (
                    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div className="min-w-0">
                            {title && <h1 className="text-3xl font-bold text-primary">{title}</h1>}
                            {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
                        </div>
                        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
                    </div>
                )}
                {children}
            </main>
        </div>
    );
}
