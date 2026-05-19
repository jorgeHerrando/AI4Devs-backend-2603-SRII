import { PrismaClient } from '@prisma/client';
import { Interview } from './Interview';

const prisma = new PrismaClient();

export class Application {
    id?: number;
    positionId: number;
    candidateId: number;
    applicationDate: Date;
    currentInterviewStep: number;
    notes?: string;
    interviews: Interview[]; // Added this line

    constructor(data: any) {
        this.id = data.id;
        this.positionId = data.positionId;
        this.candidateId = data.candidateId;
        this.applicationDate = new Date(data.applicationDate);
        this.currentInterviewStep = data.currentInterviewStep;
        this.notes = data.notes;
        this.interviews = data.interviews || []; // Added this line
    }

    async save() {
        const applicationData: any = {
            positionId: this.positionId,
            candidateId: this.candidateId,
            applicationDate: this.applicationDate,
            currentInterviewStep: this.currentInterviewStep,
            notes: this.notes,
        };

        if (this.id) {
            return await prisma.application.update({
                where: { id: this.id },
                data: applicationData,
            });
        } else {
            return await prisma.application.create({
                data: applicationData,
            });
        }
    }

    static async findOne(id: number): Promise<Application | null> {
        const data = await prisma.application.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Application(data);
    }

    static async findByPositionId(positionId: number) {
        return prisma.application.findMany({
            where: { positionId },
            include: {
                candidate: {
                    select: { id: true, firstName: true, lastName: true },
                },
                interviewStep: {
                    select: { id: true, name: true, orderIndex: true },
                },
                interviews: {
                    select: { score: true },
                },
            },
            orderBy: { applicationDate: 'asc' },
        });
    }

    static async findByIdWithPosition(applicationId: number) {
        return prisma.application.findUnique({
            where: { id: applicationId },
            select: {
                id: true,
                candidateId: true,
                positionId: true,
                position: {
                    select: { interviewFlowId: true },
                },
            },
        });
    }

    static async findByCandidateAndPosition(candidateId: number, positionId: number) {
        return prisma.application.findMany({
            where: { candidateId, positionId },
            select: {
                id: true,
                candidateId: true,
                positionId: true,
                position: {
                    select: { interviewFlowId: true },
                },
            },
        });
    }

    static async updateCurrentInterviewStep(applicationId: number, currentInterviewStep: number) {
        return prisma.application.update({
            where: { id: applicationId },
            data: { currentInterviewStep },
            select: {
                id: true,
                candidateId: true,
                positionId: true,
                interviewStep: {
                    select: { id: true, name: true, orderIndex: true },
                },
            },
        });
    }
}
