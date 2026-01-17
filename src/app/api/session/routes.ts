// app/api/session/route.ts
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY!)),
  });
}

export async function POST(req: Request) {
  const { idToken } = await req.json();

  try {
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 jours
    const sessionCookie = await admin.auth().createSessionCookie(idToken, { expiresIn });

    (await cookies()).set('session', sessionCookie, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: expiresIn / 1000,
      path: '/',
    });

    return NextResponse.json({ message: 'Session créée' });
  } catch (err) {
    return NextResponse.json({ error: 'Impossible de créer la session' }, { status: 401 });
  }
}
