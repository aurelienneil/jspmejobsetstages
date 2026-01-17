// @ts-nocheck

import { NextRequest, NextResponse } from 'next/server';
import  auth, { Session }  from 'next-auth'; // Utiliser 'auth' pour Next.js 13+ avec next-auth v5
// Si next-auth v4, utiliser : import { getServerSession } from 'next-auth/next';
// et importer votre configuration next-auth : import { authOptions } from '@/pages/api/auth/[...nextauth]';

export async function verifyToken(req: NextRequest): Promise<Session | NextResponse<{ error: string }>> {
  // Utiliser auth (ou getServerSession pour next-auth v4)
  const session = await auth(req); // Pour next-auth v5
  // Si next-auth v4, utiliser : const session = await getServerSession(req, authOptions);

  if (!session || !session.user?.id) {
    return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });
  }

  return session as Session;
}