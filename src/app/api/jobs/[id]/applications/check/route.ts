// File: /app/api/jobs/[id]/applications/check/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/infrastructure/firebase/admin'; // Assure-toi que c'est le bon chemin

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id: jobId } = await context.params;
    const userId = req.nextUrl.searchParams.get('userId');

    if (!jobId) return NextResponse.json({ error: 'Job ID manquant' }, { status: 400 });
    if (!userId) return NextResponse.json({ error: 'User ID manquant' }, { status: 400 });

    const applicationsRef = db.collection('jobs').doc(jobId).collection('applications').doc(userId);
    const appSnap = await applicationsRef.get();

    return NextResponse.json({ hasApplied: appSnap.exists });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message || 'Erreur serveur' }, { status: 500 });
  }
}
