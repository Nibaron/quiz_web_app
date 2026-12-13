import { Link, useLocation, useNavigate } from 'react-router-dom';
import Logo from '../../assets/logo.svg';
import { useAuth } from '../../hooks/useAuth';
import Avatar from '../common/avatar';
import LanguageToggle from '../common/language-toggle';
import useTranslation from '../../hooks/useTranslation';
import { CategoriesIcon, GlobeIcon, LogoutIcon, NewQuizIcon, QuizzesIcon, UsersIcon } from '../../assets/icons';

/* ---------- Icons ---------- */

const ICONS = {
    quizzes: <QuizzesIcon className="text-lg" />,
    newQuiz: <NewQuizIcon className="text-lg" />,
    users: <UsersIcon className="text-lg" />,
    categories: <CategoriesIcon className="text-lg" />,
    site: <GlobeIcon className="text-lg" />,
    logout: <LogoutIcon className="text-lg" />,
};

const MENU = [
    // "Quizzes" also stays active on the quiz editor pages, but not on "New quiz"
    { to: '/admin/dashboard', labelKey: 'admin.navQuizzes', icon: 'quizzes', isActive: p => p.startsWith('/admin/dashboard') || (p.startsWith('/admin/quizzes') && p !== '/admin/quizzes/new') },
    { to: '/admin/quizzes/new', labelKey: 'admin.navNewQuiz', icon: 'newQuiz', isActive: p => p === '/admin/quizzes/new' },
    { to: '/admin/categories', labelKey: 'admin.navCategories', icon: 'categories', isActive: p => p.startsWith('/admin/categories') },
    { to: '/admin/users', labelKey: 'admin.navUsers', icon: 'users', isActive: p => p.startsWith('/admin/users') },
];

function NavItem({ to, label, icon, active, onClick, external }) {
    return (
        <Link
            to={to}
            onClick={onClick}
            target={external ? '_blank' : undefined}
            rel={external ? 'noreferrer' : undefined}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${active
                ? 'bg-primary-100 text-primary'
                : 'text-muted hover:bg-primary-50 hover:text-primary'
                }`}
        >
            {/* Active indicator */}
            <span className={`absolute -left-5 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-secondary transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`} />
            <span className={active ? 'text-secondary' : 'text-muted group-hover:text-secondary'}>{ICONS[icon]}</span>
            {label}
        </Link>
    );
}

/**
 * Full-height admin navigation. `onNavigate` lets the mobile drawer close after a click.
 */
export default function Sidebar({ onNavigate }) {
    const { auth, setAuth } = useAuth();
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const { t } = useTranslation();

    const handleLogout = () => {
        setAuth({});
        localStorage.removeItem("auth");
        navigate("/login");
    }

    return (
        <aside className="flex h-full w-64 flex-col overflow-y-auto border-r border-primary-100 bg-gradient-to-b from-white via-white to-primary-50 px-5 py-6">
            {/* Brand */}
            <Link to="/admin/dashboard" className="mb-8 flex items-center gap-2 px-1" onClick={onNavigate}>
                <img src={Logo} className="h-7" alt="Quizzes" />
                <span className="badge bg-secondary text-white">{t('admin.badge')}</span>
            </Link>

            {/* Main menu */}
            <nav className="flex-1" aria-label="Admin">
                <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted/70">{t('admin.menuManage')}</p>
                <ul className="space-y-1">
                    {MENU.map(item => (
                        <li key={item.to}>
                            <NavItem to={item.to} icon={item.icon} label={t(item.labelKey)} active={item.isActive(pathname)} onClick={onNavigate} />
                        </li>
                    ))}
                </ul>

                <p className="mb-2 mt-8 px-3 text-xs font-semibold uppercase tracking-wider text-muted/70">{t('admin.menuGeneral')}</p>
                <ul className="space-y-1">
                    <li>
                        <NavItem to="/" label={t('admin.navViewSite')} icon="site" external onClick={onNavigate} />
                    </li>
                    <li className="flex items-center justify-between px-3 py-2">
                        <span className="text-sm font-semibold text-muted">{t('common.language')}</span>
                        <LanguageToggle />
                    </li>
                </ul>
            </nav>

            {/* Signed-in admin */}
            <div className="mt-8 rounded-2xl border border-primary-100 bg-white p-3 shadow-sm">
                <Link
                    to="/profile"
                    onClick={onNavigate}
                    className="-m-1 flex items-center gap-3 rounded-xl p-1 transition-colors hover:bg-primary-50"
                    title={t('header.profile')}
                >
                    <Avatar name={auth?.user?.full_name} src={auth?.user?.avatar} size="md" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-primary">{auth?.user?.full_name}</p>
                        <p className="truncate text-xs text-muted">{auth?.user?.email}</p>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-primary-100 py-2 text-sm font-semibold text-muted transition-colors hover:border-danger/30 hover:bg-danger-light hover:text-danger"
                >
                    {ICONS.logout}
                    {t('admin.logout')}
                </button>
            </div>
        </aside>
    )
}
