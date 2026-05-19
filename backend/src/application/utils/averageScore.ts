/**
 * Computes arithmetic mean of interview scores (BR-1.5, BR-1.7, BR-1.8).
 * Returns null when no non-null scores exist.
 */
export function calculateAverageScore(scores: (number | null | undefined)[]): number | null {
    const validScores = scores.filter((score): score is number => score != null);
    if (validScores.length === 0) {
        return null;
    }
    const mean = validScores.reduce((sum, score) => sum + score, 0) / validScores.length;
    return Math.round(mean * 10) / 10;
}
