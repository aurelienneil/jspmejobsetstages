import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/infrastructure/firebase/admin';
import { getServerSession } from 'next-auth';
import { ApplicationStatus } from '@/domain/entities/Application';
import { v4 as uuidv4 } from 'uuid';
import { translations as appTranslations } from '@/app/translations/applications';
import { authOptions } from '@/app/lib/auth';

const t = appTranslations.fr;

// Définition explicite de la signature de PATCH
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; applicationId: string }> }
): Promise<NextResponse<{ success: boolean; message?: string } | { error: string }>> {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: t.unauthorized }, { status: 401 });

    const userId = (session.user as any).id;
    const userRole = (session.user as any).role;
    if (userRole !== 'recruiter') return NextResponse.json({ error: t.only_recruiters }, { status: 403 });

    const { id: jobId, applicationId } = await context.params;
    const { status } = await req.json();

    if (![ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED].includes(status)) {
      return NextResponse.json({ error: t.status_invalid }, { status: 400 });
    }

    const jobRef = db.collection('jobs').doc(jobId);
    const jobSnap = await jobRef.get();
    if (!jobSnap.exists) return NextResponse.json({ error: t.job_not_found }, { status: 404 });

    const applicationRef = jobRef.collection('applications').doc(applicationId);
    const applicationSnap = await applicationRef.get();
    if (!applicationSnap.exists) return NextResponse.json({ error: t.application_not_found }, { status: 404 });

    const jobData = jobSnap.data();
    if (jobData?.recruiterId !== userId) return NextResponse.json({ error: t.only_recruiters }, { status: 403 });

    await applicationRef.update({ status, updatedAt: new Date().toISOString() });

    if (status === ApplicationStatus.ACCEPTED) {
      const jobInProgressId = uuidv4();
      const jobInProgress = {
        id: jobInProgressId,
        jobId,
        candidateId: applicationSnap?.data()?.candidateId,
        title: jobData?.title,
        status: 'IN_PROGRESS',
        startDate: new Date().toISOString(),
        rate: null,
        createdAt: new Date().toISOString(),
      };
      await db.collection('jobs_in_progress').doc(jobInProgressId).set(jobInProgress);
    }

    return NextResponse.json({
      success: true,
      message: status === ApplicationStatus.ACCEPTED ? t.application_accepted : t.application_rejected,
    });
  } catch (err: any) {
    console.error('[Application Status API] Erreur:', err);
    return NextResponse.json({ error: t.server_error }, { status: 500 });
  }
}
