import { useAuth } from '../hooks/useAuth';
import Avatar from './common/avatar';
import { BANNER_CLASS } from '../utils/category-theme';
import useTranslation from '../hooks/useTranslation';

function Stat({ value, label }) {
    const { n } = useTranslation();
    return (
        <div className="rounded-lg bg-white/60 px-4 py-3 text-center min-w-[6rem]">
            <p className="text-2xl font-bold leading-none">{n(value)}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-primary/60">{label}</p>
        </div>
    );
}

export default function Welcome({ total = 0, completed = 0 }) {
    const { auth } = useAuth();
    const { t, n } = useTranslation();
    const name = auth?.user?.full_name ?? '';
    const firstName = name.split(' ')[0];
    const remaining = Math.max(total - completed, 0);
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

    return (
        <section className={`${BANNER_CLASS} p-6 sm:p-8 mb-8`}>
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/30" />
            <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-white/20" />

            <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-4">
                    <Avatar name={name} src={auth?.user?.avatar} size="lg" className="ring-4 ring-white/70" />
                    <div>
                        <p className="text-primary/70">{t('welcome.back')}</p>
                        <h2 className="font-display text-3xl sm:text-4xl leading-tight">{firstName || name}</h2>
                        <p className="mt-1 text-sm text-primary/70">
                            {remaining > 0
                                ? t('welcome.waiting', { count: remaining })
                                : t('welcome.allDone')}
                        </p>
                    </div>
                </div>

                <div className="flex flex-col gap-3 md:items-end">
                    <div className="flex gap-3">
                        <Stat value={total} label={t('welcome.quizzes')} />
                        <Stat value={completed} label={t('welcome.completed')} />
                        <Stat value={remaining} label={t('welcome.remaining')} />
                    </div>
                    <div className="w-full md:w-72">
                        <div className="flex justify-between text-xs text-primary/70 mb-1">
                            <span>{t('welcome.progress')}</span>
                            <span>{n(progress)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/70 overflow-hidden">
                            <div
                                className="h-full rounded-full bg-secondary transition-all duration-700"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
