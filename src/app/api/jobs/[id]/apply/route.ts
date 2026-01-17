  import { NextRequest, NextResponse } from 'next/server';
  import { db } from '@/infrastructure/firebase/admin';
  import { getToken } from 'next-auth/jwt';
  import { ApplicationStatus } from '@/domain/entities/Application';
  import { v4 as uuidv4 } from 'uuid';
  import { translations as appTranslations } from '@/app/translations/applications';
  import { Timestamp } from 'firebase-admin/firestore';

  const t = appTranslations.fr;

  async function getSession(req: NextRequest) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
    if (!token || !token.uid) {
      throw new Error("Utilisateur non authentifié");
    }
    return token;
  }

  export async function POST(req: NextRequest,context: { params: Promise<{ id: string }> }) {
    try {
      const token = await getSession(req);
      const { uid: userId, role: userRole } = token as { uid: string; role: string };

      if (userRole !== 'candidate') {
        return NextResponse.json({ error: t.only_candidates }, { status: 403 });
      }

      const body = await req.json();
      const { coverLetter, cvUrl, rate, comments } = body;
      const { id: jobId } = await context.params;

      if (!jobId) {
        return NextResponse.json({ error: t.job_id_missing }, { status: 400 });
      }

      if (cvUrl && !cvUrl.match(/\.(pdf)$/i)) {
        return NextResponse.json({ error: t.invalid_cv_url }, { status: 400 });
      }

      if (rate !== null && rate !== undefined) {
        if (typeof rate !== 'number' || rate < 1 || rate > 5) {
          return NextResponse.json({ error: 'La note doit être entre 1 et 5' }, { status: 400 });
        }
      }

      const jobRef = db.collection('jobs').doc(jobId);
      const jobSnap = await jobRef.get();
      if (!jobSnap.exists) {
        return NextResponse.json({ error: t.job_not_found }, { status: 404 });
      }

      const applicationsRef = jobRef.collection('applications');
      const existingAppSnap = await applicationsRef.where('candidateId', '==', userId).get();
      if (!existingAppSnap.empty) {
        return NextResponse.json({ error: t.already_applied }, { status: 400 });
      }

      const applicationId = uuidv4();
      const newApplication = {
        id: applicationId,
        jobId,
        candidateId: userId,
        status: ApplicationStatus.PENDING,
        appliedAt: Timestamp.now(),
        coverLetter: coverLetter?.trim() || null,
        cvUrl: cvUrl || null,

        
      };

      await applicationsRef.doc(applicationId).set(newApplication);

      return NextResponse.json(
        { success: true, message: t.application_created, application: newApplication },
        { status: 201 }
      );
    } catch (err: any) {
      console.error('[Apply API] Erreur:', err);
      return NextResponse.json({ error: t.server_error }, { status: 500 });
    }
  }
