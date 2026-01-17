// app/api/jobs/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/infrastructure/firebase/admin';
import { jobTranslations as jobTranslations } from '@/app/translations/job';

const t = jobTranslations.fr;

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> } 
) {
  try {
    const { id: jobId } = await context.params;
    if (!jobId) {
      return NextResponse.json({ error: t.job_id_missing }, { status: 400 });
    }

    const jobRef = db.collection('jobs').doc(jobId);
    const jobSnap = await jobRef.get();

    if (!jobSnap.exists) {
      return NextResponse.json({ error: t.job_not_found }, { status: 404 });
    }

    const jobData = jobSnap.data();

    return NextResponse.json(
      {
        job: {
          id: jobSnap.id,
          ...jobData,
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    console.error('[Jobs API] Erreur:', err);
    return NextResponse.json({ error: t.server_error }, { status: 500 });
  }
}
