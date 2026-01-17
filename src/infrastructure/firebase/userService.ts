import { auth, db, storage } from '@/infrastructure/firebase/config';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytes, deleteObject, getDownloadURL } from 'firebase/storage';
import { User } from '@/domain/entities/User';

interface UpdateProfileData {
  [key: string]: any;
}

export const updateUserProfile = async (userId: string, data: UpdateProfileData): Promise<void> => {
  console.log('[userService] Mise à jour du profil pour UID:', userId, 'Données:', data);
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      ...data,
      updatedAt: Timestamp.fromDate(new Date()),
    });
    console.log('[userService] Profil mis à jour avec succès');
  } catch (err) {
    console.error('[userService] Erreur lors de la mise à jour:', err);
    throw new Error('Échec de la mise à jour du profil');
  }
};

export const updatePersonalInfo = async (
  userId: string,
  data: Partial<Pick<User, 'firstName' | 'lastName' | 'city' | 'neighborhood' | 'phone' | 'bio'|'gender'|'nationality'|'phoneCountry'>>
): Promise<void> => {
  await updateUserProfile(userId, data);
};

export const updateInterests = async (userId: string, interests: string[]): Promise<void> => {
  await updateUserProfile(userId, { interests });
};

export const updateLanguages = async (userId: string, languages: string[]): Promise<void> => {
  await updateUserProfile(userId, { languages });
};

export const updateSocialLinks = async (
  userId: string,
  socialLinks: Partial<User['socialLinks']>
): Promise<void> => {
  await updateUserProfile(userId, { socialLinks });
};

export const updateCandidateInfo = async (
  userId: string,
  data: Partial<Pick<User, 'candidateType' | 'availability' | 'skills'>>
): Promise<void> => {
  await updateUserProfile(userId, data);
};

export const uploadCV = async (userId: string, file: File): Promise<string> => {
  console.log('[userService] Upload du CV pour UID:', userId, 'Fichier:', file.name);
  try {
    const storageRef = ref(storage, `users/${userId}/cv/${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    console.log('[userService] CV uploadé, URL:', downloadURL);
    await updateUserProfile(userId, { cvUrl: downloadURL });
    return downloadURL;
  } catch (err) {
    console.error('[userService] Erreur lors de l’upload du CV:', err);
    throw new Error('Échec de l’upload du CV');
  }
};

export const uploadPhoto = async (userId: string, file: File, type: 'profile' | 'cover'): Promise<string> => {
  console.log('[userService] Upload de la photo pour UID:', userId, 'Type:', type, 'Fichier:', file.name);
  try {
    const storageRef = ref(storage, `users/${userId}/${type}/${file.name}`);
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    console.log('[userService] Photo uploadée, URL:', downloadURL);
    const field = type === 'profile' ? 'profilePictureUrl' : 'coverPhotoUrl';
    await updateUserProfile(userId, { [field]: downloadURL });
    return downloadURL;
  } catch (err) {
    console.error('[userService] Erreur lors de l’upload de la photo:', err);
    throw new Error('Échec de l’upload de la photo');
  }
};

export const deletePhoto = async (userId: string, type: 'profile' | 'cover'): Promise<void> => {
  if (!auth.currentUser) return;
  const userDoc = await getDoc(doc(db, 'users', userId));
  if (!userDoc.exists()) return;
  const userData = userDoc.data() as User;
  const field = type === 'profile' ? 'profilePictureUrl' : 'coverPhotoUrl';
  const photoUrl = userData[field];
  if (!photoUrl) return;
  try {
    const storageRef = ref(storage, photoUrl);
    await deleteObject(storageRef);
    await updateUserProfile(userId, { [field]: null });
    console.log('[userService] Photo supprimée avec succès');
  } catch (err) {
    console.error('[userService] Erreur lors de la suppression de la photo:', err);
    throw new Error('Échec de la suppression de la photo');
  }
};