/**
 * Score of one attempt from the /quizzes/:id/attempts response.
 * Answers are matched by question id (not by list position).
 */
export const scoreAttempt = (attempt) => {
    const submitted = Object.fromEntries(
        (attempt?.submitted_answers ?? []).map(item => [item.question_id, item.answer])
    );

    let score = 0;
    let correct = 0;
    let wrong = 0;
    let skipped = 0;

    (attempt?.correct_answers ?? []).forEach(item => {
        const answer = submitted[item.question_id];
        if (!answer) skipped++;
        else if (answer === item.answer) {
            correct++;
            score += item.marks || 0;
        } else wrong++;
    });

    return { score, correct, wrong, skipped };
};

/**
 * Sorts attempts by score (high first, earlier submission wins a tie in order)
 * and gives each a dense rank: equal scores share the same rank.
 */
export const rankAttempts = (attempts = []) => {
    const scored = attempts
        .map(attempt => ({ ...attempt, ...scoreAttempt(attempt) }))
        .sort((a, b) =>
            b.score - a.score ||
            new Date(a.submitted_at ?? 0) - new Date(b.submitted_at ?? 0)
        );

    let rank = 0;
    let previousScore = null;
    return scored.map(attempt => {
        if (attempt.score !== previousScore) {
            rank++;
            previousScore = attempt.score;
        }
        return { ...attempt, rank };
    });
};
