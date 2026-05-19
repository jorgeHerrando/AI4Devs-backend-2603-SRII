import { validateUpdateCandidateStageBody } from './stageValidator';

describe('validateUpdateCandidateStageBody', () => {
    it('accepts applicationId and currentInterviewStep', () => {
        expect(
            validateUpdateCandidateStageBody({
                applicationId: 1,
                currentInterviewStep: 2,
            })
        ).toEqual({
            applicationId: 1,
            positionId: undefined,
            currentInterviewStep: 2,
        });
    });

    it('accepts positionId and currentInterviewStep', () => {
        expect(
            validateUpdateCandidateStageBody({
                positionId: 1,
                currentInterviewStep: 2,
            })
        ).toEqual({
            applicationId: undefined,
            positionId: 1,
            currentInterviewStep: 2,
        });
    });

    it('throws when application context is missing', () => {
        expect(() => validateUpdateCandidateStageBody({ currentInterviewStep: 2 })).toThrow(
            'applicationId or positionId is required'
        );
    });

    it('throws when currentInterviewStep is missing', () => {
        expect(() => validateUpdateCandidateStageBody({ applicationId: 1 })).toThrow(
            'currentInterviewStep is required'
        );
    });

    it('throws when currentInterviewStep is invalid', () => {
        expect(() =>
            validateUpdateCandidateStageBody({ applicationId: 1, currentInterviewStep: 0 })
        ).toThrow('Invalid currentInterviewStep');
    });
});
