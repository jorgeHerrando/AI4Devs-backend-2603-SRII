import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';
import { UpdateCandidateStageInput } from '../stageValidator';

export interface UpdateStageResponse {
    applicationId: number;
    candidateId: number;
    positionId: number;
    currentInterviewStep: {
        id: number;
        name: string;
        orderIndex: number;
    };
    message: string;
}

export type UpdateStageFailure = {
    status: 404 | 422;
    error: string;
};

export async function updateCandidateInterviewStage(
    candidateId: number,
    input: UpdateCandidateStageInput
): Promise<UpdateStageResponse | UpdateStageFailure | 'CANDIDATE_NOT_FOUND'> {
    const candidateExists = await Candidate.exists(candidateId);
    if (!candidateExists) {
        return 'CANDIDATE_NOT_FOUND';
    }

    const application = await resolveApplication(candidateId, input);
    if (!application) {
        return { status: 404, error: 'Application not found' };
    }

    const interviewStep = await InterviewStep.findOne(input.currentInterviewStep);
    if (!interviewStep) {
        return { status: 404, error: 'Interview step not found' };
    }

    if (interviewStep.interviewFlowId !== application.position.interviewFlowId) {
        return {
            status: 422,
            error: "Interview step does not belong to this position's hiring flow",
        };
    }

    const updated = await Application.updateCurrentInterviewStep(
        application.id,
        input.currentInterviewStep
    );

    return {
        applicationId: updated.id,
        candidateId: updated.candidateId,
        positionId: updated.positionId,
        currentInterviewStep: {
            id: updated.interviewStep.id,
            name: updated.interviewStep.name,
            orderIndex: updated.interviewStep.orderIndex,
        },
        message: 'Stage updated successfully',
    };
}

async function resolveApplication(
    candidateId: number,
    input: UpdateCandidateStageInput
): Promise<{ id: number; position: { interviewFlowId: number } } | null> {
    if (input.applicationId != null) {
        const application = await Application.findByIdWithPosition(input.applicationId);
        if (!application || application.candidateId !== candidateId) {
            return null;
        }
        return application;
    }

    const applications = await Application.findByCandidateAndPosition(
        candidateId,
        input.positionId!
    );

    if (applications.length === 0) {
        return null;
    }

    if (applications.length > 1) {
        return null;
    }

    return applications[0];
}
