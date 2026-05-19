export interface UpdateCandidateStageInput {
    applicationId?: number;
    positionId?: number;
    currentInterviewStep: number;
}

const isPositiveInteger = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value > 0;

export const validateUpdateCandidateStageBody = (body: unknown): UpdateCandidateStageInput => {
    if (!body || typeof body !== 'object') {
        throw new Error('applicationId or positionId is required');
    }

    const data = body as Record<string, unknown>;
    const hasApplicationId = data.applicationId != null;
    const hasPositionId = data.positionId != null;

    if (!hasApplicationId && !hasPositionId) {
        throw new Error('applicationId or positionId is required');
    }

    if (hasApplicationId && !isPositiveInteger(data.applicationId)) {
        throw new Error('Invalid applicationId');
    }

    if (hasPositionId && !isPositiveInteger(data.positionId)) {
        throw new Error('Invalid positionId');
    }

    if (data.currentInterviewStep == null) {
        throw new Error('currentInterviewStep is required');
    }

    if (!isPositiveInteger(data.currentInterviewStep)) {
        throw new Error('Invalid currentInterviewStep');
    }

    return {
        applicationId: hasApplicationId ? (data.applicationId as number) : undefined,
        positionId: hasPositionId ? (data.positionId as number) : undefined,
        currentInterviewStep: data.currentInterviewStep as number,
    };
};
