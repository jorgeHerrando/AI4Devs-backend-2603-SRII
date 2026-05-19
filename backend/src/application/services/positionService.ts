import { Application } from '../../domain/models/Application';
import { Position } from '../../domain/models/Position';
import { calculateAverageScore } from '../utils/averageScore';

export interface PositionCandidateItem {
    applicationId: number;
    candidateId: number;
    fullName: string;
    currentInterviewStep: {
        id: number;
        name: string;
        orderIndex: number;
    };
    averageScore: number | null;
    applicationDate: string;
}

export async function getCandidatesForPosition(
    positionId: number
): Promise<PositionCandidateItem[] | null> {
    const position = await Position.findOne(positionId);
    if (!position) {
        return null;
    }

    const applications = await Application.findByPositionId(positionId);

    const items: PositionCandidateItem[] = applications.map((application) => {
        const { candidate, interviewStep, interviews } = application;
        const fullName = `${candidate.firstName} ${candidate.lastName}`.trim();

        return {
            applicationId: application.id,
            candidateId: candidate.id,
            fullName,
            currentInterviewStep: {
                id: interviewStep.id,
                name: interviewStep.name,
                orderIndex: interviewStep.orderIndex,
            },
            averageScore: calculateAverageScore(interviews.map((interview) => interview.score)),
            applicationDate: application.applicationDate.toISOString(),
        };
    });

    return sortCandidatesForKanban(items);
}

function sortCandidatesForKanban(items: PositionCandidateItem[]): PositionCandidateItem[] {
    return [...items].sort((a, b) => {
        const scoreComparison = compareAverageScoreDesc(a.averageScore, b.averageScore);
        if (scoreComparison !== 0) {
            return scoreComparison;
        }

        const dateComparison =
            new Date(a.applicationDate).getTime() - new Date(b.applicationDate).getTime();
        if (dateComparison !== 0) {
            return dateComparison;
        }

        return a.fullName.localeCompare(b.fullName);
    });
}

function compareAverageScoreDesc(a: number | null, b: number | null): number {
    if (a === null && b === null) {
        return 0;
    }
    if (a === null) {
        return 1;
    }
    if (b === null) {
        return -1;
    }
    return b - a;
}
