import { useCallback, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { categoryPath, leaderboardPath, quizPath, quizViewPath, resultPath } from '../utils/routes';

/**
 * Reads `/category/:slug/quiz/:quizSlug[/view]` and builds the related URLs.
 * `quizKey` is the quiz slug from the URL (old links may still carry the quiz id;
 * the API accepts both).
 *
 * `syncUrl(quiz)` replaces the URL with the canonical one when the quiz's real
 * category slug or quiz slug differs from it (e.g. the admin renamed or moved the
 * quiz, or the user opened a short /quiz/:id link).
 */
export default function useQuizRoute(view = '') {
    const { slug, quizSlug: quizKey } = useParams();
    const navigate = useNavigate();

    const syncUrl = useCallback((quiz) => {
        const categorySlug = quiz?.category?.slug ?? slug;
        const realQuizSlug = quiz?.slug ?? quizKey;
        if (categorySlug !== slug || realQuizSlug !== quizKey) {
            navigate(quizViewPath(categorySlug, realQuizSlug, view), { replace: true });
        }
    }, [slug, quizKey, view, navigate]);

    const paths = useMemo(() => ({
        category: categoryPath(slug),
        quiz: quizPath(slug, quizKey),
        result: resultPath(slug, quizKey),
        leaderboard: leaderboardPath(slug, quizKey),
    }), [slug, quizKey]);

    return { slug, quizKey, paths, syncUrl };
}
