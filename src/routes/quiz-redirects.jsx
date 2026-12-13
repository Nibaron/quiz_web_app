import { useContext } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { QuizIdContext } from '../context';
import { ADMIN_DASHBOARD_PATH, adminQuizPath, OTHERS_SLUG, quizViewPath } from '../utils/routes';

const VIEWS = ['result', 'leaderboard'];

/**
 * Short link: /quiz/:quizId[/result|/leaderboard].
 * Sends the user to the full URL; the page then corrects the category slug
 * once it knows the quiz's real category.
 */
export function ShortQuizRedirect() {
    const { quizId, view } = useParams();
    const safeView = VIEWS.includes(view) ? view : '';
    return <Navigate to={quizViewPath(OTHERS_SLUG, quizId, safeView)} replace />;
}

/**
 * Old links (/quiz_page, /result_page, /leaderboard_page) used the quiz id saved
 * in local storage. Keep them working by redirecting to the new URL.
 */
export function LegacyQuizRedirect({ view = '' }) {
    const { quizId } = useContext(QuizIdContext);
    if (typeof quizId !== 'string' || !quizId) return <Navigate to="/" replace />;
    return <Navigate to={quizViewPath(OTHERS_SLUG, quizId, view)} replace />;
}

// Old admin editor URL (/admin/quiz_set_entry_page) -> /admin/quizzes/:quizId
export function LegacyAdminQuizRedirect() {
    const { quizId } = useContext(QuizIdContext);
    if (typeof quizId !== 'string' || !quizId) return <Navigate to={ADMIN_DASHBOARD_PATH} replace />;
    return <Navigate to={adminQuizPath(quizId)} replace />;
}
