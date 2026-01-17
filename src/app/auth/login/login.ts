// app/auth/login/login.ts
'use client';

import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/infrastructure/firebase/config';
import { User, Role } from '@/domain/entities/User';

export async function login(email: string, password: string): Promise<User & { role: Role }> {
  // 1. Connexion Firebase
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;

  // 2. Récupération du token Firebase
  const idToken = await user.getIdToken();

  // 3. Création de la session via API Next.js
  await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  // 4. Récupérer le profil depuis Firestore
  const userDoc = await getDoc(doc(db, 'users', user.uid));
  if (!userDoc.exists()) {
    throw new Error('Profil utilisateur non trouvé');
  }

  const data = userDoc.data();

  return {
    id: user.uid,
    email: user.email || '',
    role: data.role,
    ...data,
  } as User & { role: Role };
}
