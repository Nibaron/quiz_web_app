// "correct" | "wrong" | "skipped" for one answered question
export const getQuestionStatus = (answer, submittedAnswer) => {
    if (!submittedAnswer) return 'skipped';
    return answer === submittedAnswer ? 'correct' : 'wrong';
};
