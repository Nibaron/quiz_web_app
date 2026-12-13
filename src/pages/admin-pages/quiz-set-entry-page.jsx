import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'antd';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import AdminLayout from '../../components/admin-components/admin-layout';
import AdminQuestionCard from '../../components/admin-components/admin-question-card';
import QuestionForm from '../../components/admin-components/question-form';
import QuizDetailsForm from '../../components/admin-components/quiz-details-form';
import ConfirmDialog from '../../components/common/confirm-dialog';
import EmptyState from '../../components/common/empty-state';
import useAxios from '../../hooks/useAxios';
import AdminBreadcrumb from '../../components/admin-components/admin-breadcrumb';
import { crumbsState, incomingCrumbs } from '../../utils/admin-trail';
import { getErrorMessage } from '../../utils/form-helpers';
import { ADMIN_DASHBOARD_PATH, adminQuizPath, adminQuizResultsPath, quizPath } from '../../utils/routes';
import useTranslation from '../../hooks/useTranslation';
import { EditIcon, GlobeIcon, ResultsIcon, RocketIcon } from '../../assets/icons';

const BASE_URL = import.meta.env.VITE_SERVER_BASE_URL;

function StatusBadge({ status }) {
    const { t } = useTranslation();
    const published = status === 'published';
    return (
        <span className={`badge ${published ? 'bg-success-light text-success' : 'bg-amber-100 text-amber-700'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${published ? 'bg-success' : 'bg-amber-500'}`} />
            {published ? t('admin.published') : t('admin.draft')}
        </span>
    );
}

function EditorSkeleton() {
    return (
        <div className="space-y-6 animate-pulse" aria-hidden="true">
            <div className="card h-40" />
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="card h-96 xl:col-span-2" />
                <div className="space-y-4 xl:col-span-3">
                    {Array.from({ length: 3 }).map((_, i) => <div key={i} className="card h-36" />)}
                </div>
            </div>
        </div>
    );
}

// Admin editor for one quiz: details, publish state and questions
export default function QuizSetEntryPage() {
    const { quizId } = useParams();
    const { api } = useAxios();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);

    const [editingDetails, setEditingDetails] = useState(false);
    const [editingQuestionId, setEditingQuestionId] = useState(null);
    const [newFormKey, setNewFormKey] = useState(0);

    const [publishing, setPublishing] = useState(false);
    const [actionError, setActionError] = useState('');
    // { type: 'question' | 'quiz', question? }
    const [confirm, setConfirm] = useState(null);
    const [confirmBusy, setConfirmBusy] = useState(false);
    const [confirmError, setConfirmError] = useState('');

    const loadQuiz = useCallback(async () => {
        const response = await api.get(`${BASE_URL}/admin/quizzes/${quizId}`);
        setQuiz(response?.data?.data ?? null);
    }, [api, quizId]);

    // Show the readable slug in the URL (also after the title, and so the slug, changed)
    useEffect(() => {
        if (quiz?.slug && quiz.slug !== quizId) {
            navigate(adminQuizPath(quiz.slug), { replace: true, state: location.state });
        }
    }, [quiz?.slug, quizId, navigate, location.state]);

    useEffect(() => {
        const run = async () => {
            try {
                setLoading(true);
                setLoadError(null);
                await loadQuiz();
            } catch (error) {
                setLoadError(error);
            } finally {
                setLoading(false);
            }
        };
        run();
    }, [loadQuiz]);

    const questions = quiz?.Questions ?? [];
    const questionCount = questions.length;
    const totalMarks = questions.reduce((sum, q) => sum + (q.marks || 0), 0);
    const isPublished = quiz?.status === 'published';
    const attempts = Number(quiz?.total_attempts ?? 0);
    const editingQuestion = questions.find(q => q.id === editingQuestionId) ?? null;

    /* ---------- Actions ---------- */

    const saveDetails = async (values) => {
        await api.patch(`${BASE_URL}/admin/quizzes/${quiz.id}`, values);
        await loadQuiz();
        setEditingDetails(false);
    };

    const setStatus = async (status) => {
        await api.patch(`${BASE_URL}/admin/quizzes/${quiz.id}`, { status });
    };

    const togglePublish = async () => {
        setPublishing(true);
        setActionError('');
        try {
            await setStatus(isPublished ? 'draft' : 'published');
            await loadQuiz();
        } catch (error) {
            setActionError(getErrorMessage(error, t('admin.editor.statusFailed'), t('common.networkError')));
        } finally {
            setPublishing(false);
        }
    };

    const addQuestion = async (payload) => {
        await api.post(`${BASE_URL}/admin/quizzes/${quiz.id}/questions`, payload);
        await loadQuiz();
        setNewFormKey(k => k + 1); // fresh empty form
    };

    const updateQuestion = async (payload) => {
        await api.patch(`${BASE_URL}/admin/questions/${editingQuestionId}`, payload);
        await loadQuiz();
        setEditingQuestionId(null);
    };

    const runConfirm = async () => {
        setConfirmBusy(true);
        setConfirmError('');
        try {
            if (confirm.type === 'question') {
                await api.delete(`${BASE_URL}/admin/questions/${confirm.question.id}`);
                // A published quiz must not stay live without questions
                if (isPublished && questionCount === 1) await setStatus('draft');
                if (editingQuestionId === confirm.question.id) setEditingQuestionId(null);
                await loadQuiz();
            } else {
                await api.delete(`${BASE_URL}/admin/quizzes/${quiz.id}`);
                navigate(ADMIN_DASHBOARD_PATH, { replace: true });
                return;
            }
            setConfirm(null);
        } catch (error) {
            setConfirmError(getErrorMessage(error, t('common.genericError'), t('common.networkError')));
        } finally {
            setConfirmBusy(false);
        }
    };

    /* ---------- Render ---------- */

    if (loading) {
        return <AdminLayout><EditorSkeleton /></AdminLayout>;
    }

    if (loadError || !quiz) {
        const notFound = loadError?.response?.status === 404;
        return (
            <AdminLayout>
                <div className="card p-6">
                    <EmptyState
                        icon={notFound ? 'compass' : 'warning'}
                        title={notFound ? t('admin.editor.notFoundTitle') : t('admin.editor.loadError')}
                        message={notFound ? t('admin.editor.notFoundText') : getErrorMessage(loadError, t('common.genericError'), t('common.networkError'))}
                        action={<Link to={ADMIN_DASHBOARD_PATH} className="btn-primary mt-4">{t('admin.editor.backToQuizzes')}</Link>}
                    />
                </div>
            </AdminLayout>
        );
    }

    const trail = [
        ...incomingCrumbs(location, [{ label: t('admin.editor.crumbQuizzes'), to: ADMIN_DASHBOARD_PATH }]),
        { label: quiz.title },
    ];

    return (
        <AdminLayout>
            <AdminBreadcrumb items={trail} />

            {/* Quiz header */}
            <section className="card mb-6 p-5 sm:p-6">
                {editingDetails ? (
                    <>
                        <h2 className="mb-4 text-lg font-semibold text-primary">{t('admin.editor.editDetailsTitle')}</h2>
                        <QuizDetailsForm
                            initialValues={{ title: quiz.title, description: quiz.description, categoryId: quiz.categoryId }}
                            submitLabel={t('admin.editor.saveDetails')}
                            onSubmit={saveDetails}
                            onCancel={() => setEditingDetails(false)}
                        />
                    </>
                ) : (
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                        <div className="min-w-0">
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <StatusBadge status={quiz.status} />
                                <span className="badge bg-primary-50 text-primary">
                                    {quiz.Category ? `${quiz.Category.icon ?? ''} ${quiz.Category.name}` : `🗂️ ${t('admin.others')}`}
                                </span>
                            </div>
                            <h1 className="text-2xl font-bold text-primary sm:text-3xl">{quiz.title}</h1>
                            {quiz.description && <p className="mt-1 max-w-2xl text-muted">{quiz.description}</p>}
                            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted">
                                <span>{t('admin.questions', { count: questionCount })}</span>
                                <span>{t('admin.totalMarks', { count: totalMarks })}</span>
                                <span>{t('admin.attempts', { count: attempts })}</span>
                            </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2">
                            <Link to={adminQuizResultsPath(quiz.slug || quiz.id)} state={crumbsState(trail, location)} className="btn-outline">
                                <ResultsIcon /> {t('admin.editor.results')}
                            </Link>
                            <button type="button" className="btn-outline" onClick={() => setEditingDetails(true)}>
                                <EditIcon /> {t('admin.editor.editDetails')}
                            </button>
                            {isPublished && quiz.slug && (
                                <Link
                                    to={quizPath(quiz.Category?.slug, quiz.slug)}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn-outline"
                                >
                                    <GlobeIcon /> {t('admin.editor.viewLive')}
                                </Link>
                            )}
                            <button
                                type="button"
                                className={isPublished ? 'btn-outline' : 'btn-secondary'}
                                onClick={togglePublish}
                                disabled={publishing || (!isPublished && questionCount === 0)}
                                title={!isPublished && questionCount === 0 ? t('admin.editor.addFirst') : undefined}
                            >
                                {publishing ? t('common.saving') : isPublished ? t('admin.editor.unpublish') : <><RocketIcon /> {t('admin.editor.publish')}</>}
                            </button>
                            <button
                                type="button"
                                className="btn text-danger hover:bg-danger-light"
                                onClick={() => { setConfirmError(''); setConfirm({ type: 'quiz' }); }}
                            >
                                {t('admin.editor.deleteQuiz')}
                            </button>
                        </div>
                    </div>
                )}

                {actionError && <Alert className="mt-4" type="error" showIcon title={actionError} />}
                {!isPublished && questionCount === 0 && !editingDetails && (
                    <Alert className="mt-4" type="warning" showIcon title={t('admin.editor.draftHint')} />
                )}
                {attempts > 0 && !editingDetails && (
                    <Alert className="mt-4" type="info" showIcon title={t('admin.editor.attemptsWarning', { count: attempts })} />
                )}
            </section>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                {/* Question form */}
                <section className="card h-fit p-5 sm:p-6 xl:sticky xl:top-6 xl:col-span-2">
                    <h2 className="mb-4 text-lg font-semibold text-primary">
                        {editingQuestion
                            ? t('admin.editor.editQuestionTitle', { number: questions.indexOf(editingQuestion) + 1 })
                            : t('admin.editor.addQuestionTitle')}
                    </h2>
                    {editingQuestion ? (
                        <QuestionForm
                            key={`edit-${editingQuestion.id}`}
                            question={editingQuestion}
                            onSubmit={updateQuestion}
                            onCancel={() => setEditingQuestionId(null)}
                        />
                    ) : (
                        <QuestionForm key={`new-${newFormKey}`} question={null} onSubmit={addQuestion} />
                    )}
                </section>

                {/* Question list */}
                <section className="xl:col-span-3">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-primary">{t('admin.editor.questionsTitle')}</h2>
                        <span className="text-sm text-muted">{t('admin.editor.totalCount', { count: questionCount })}</span>
                    </div>

                    {questionCount === 0 ? (
                        <div className="card p-6">
                            <EmptyState
                                icon="edit"
                                title={t('admin.editor.noQuestionsTitle')}
                                message={t('admin.editor.noQuestionsText')}
                            />
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {questions.map((question, index) => (
                                <AdminQuestionCard
                                    key={question.id}
                                    index={index + 1}
                                    questionData={question}
                                    isEditing={question.id === editingQuestionId}
                                    onEdit={() => {
                                        setEditingQuestionId(question.id);
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    onDelete={() => { setConfirmError(''); setConfirm({ type: 'question', question }); }}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </div>

            <ConfirmDialog
                open={Boolean(confirm)}
                title={confirm?.type === 'quiz' ? t('admin.editor.deleteQuizTitle') : t('admin.editor.deleteQuestionTitle')}
                confirmLabel={confirmBusy ? t('common.deleting') : t('common.delete')}
                tone="danger"
                onConfirm={runConfirm}
                onCancel={() => setConfirm(null)}
                busy={confirmBusy}
                error={confirmError}
            >
                {confirm?.type === 'quiz' ? (
                    <p>
                        {attempts > 0
                            ? t('admin.dashboard.deleteTextWithAttempts', { title: quiz.title, questions: questionCount, attempts })
                            : t('admin.dashboard.deleteText', { title: quiz.title, questions: questionCount })}
                    </p>
                ) : (
                    <p>
                        {t('admin.editor.deleteQuestionText', { question: confirm?.question?.question ?? '' })}
                        {isPublished && questionCount === 1 && ` ${t('admin.editor.lastQuestionNote')}`}
                    </p>
                )}
            </ConfirmDialog>
        </AdminLayout>
    );
}
