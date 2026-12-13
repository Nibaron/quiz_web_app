import { Link, useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin-components/admin-layout';
import QuizDetailsForm from '../../components/admin-components/quiz-details-form';
import useAxios from '../../hooks/useAxios';
import { ArrowLeftIcon } from '../../assets/icons';
import { ADMIN_DASHBOARD_PATH, adminQuizPath } from '../../utils/routes';
import useTranslation from '../../hooks/useTranslation';

const STEPS = [
    { title: 'admin.createQuiz.step1Title', text: 'admin.createQuiz.step1Text' },
    { title: 'admin.createQuiz.step2Title', text: 'admin.createQuiz.step2Text' },
    { title: 'admin.createQuiz.step3Title', text: 'admin.createQuiz.step3Text' },
];

// Step 1 of creating a quiz: its details. Questions are added on the next page.
export default function QuizSetPage() {
    const { api } = useAxios();
    const navigate = useNavigate();
    const { t, n } = useTranslation();

    const createQuiz = async (values) => {
        const response = await api.post(`${import.meta.env.VITE_SERVER_BASE_URL}/admin/quizzes`, values);
        navigate(adminQuizPath(response?.data?.data?.slug || response?.data?.data?.id), { replace: true });
    };

    return (
        <AdminLayout
            title={t('admin.createQuiz.title')}
            subtitle={t('admin.createQuiz.subtitle')}
            actions={
                <Link to={ADMIN_DASHBOARD_PATH} className="btn-outline">
                    <ArrowLeftIcon /> {t('admin.createQuiz.back')}
                </Link>
            }
        >
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <section className="card p-6 sm:p-8 xl:col-span-2">
                    <QuizDetailsForm submitLabel={t('admin.createQuiz.submit')} onSubmit={createQuiz} />
                </section>

                <aside className="card h-fit p-6">
                    <h2 className="mb-4 font-semibold text-primary">{t('admin.createQuiz.howItWorks')}</h2>
                    <ol className="space-y-4">
                        {STEPS.map((step, index) => (
                            <li key={step.title} className="flex gap-3">
                                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${index === 0 ? 'bg-secondary text-white' : 'bg-primary-50 text-primary'}`}>
                                    {n(index + 1)}
                                </span>
                                <div>
                                    <p className="font-semibold text-primary">{t(step.title)}</p>
                                    <p className="text-sm text-muted">{t(step.text)}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </aside>
            </div>
        </AdminLayout>
    )
}
