import { calculateAverageScore } from './averageScore';

describe('calculateAverageScore', () => {
    it('returns null when there are no scores', () => {
        expect(calculateAverageScore([])).toBeNull();
        expect(calculateAverageScore([null, undefined])).toBeNull();
    });

    it('returns the score when only one interview is scored', () => {
        expect(calculateAverageScore([5])).toBe(5);
        expect(calculateAverageScore([5, null])).toBe(5);
    });

    it('returns arithmetic mean rounded to one decimal', () => {
        expect(calculateAverageScore([4, 5])).toBe(4.5);
        expect(calculateAverageScore([1, 2, 3])).toBe(2);
    });
});
