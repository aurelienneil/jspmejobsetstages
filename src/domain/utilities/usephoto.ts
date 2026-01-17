import { useState } from 'react';
import { auth, db, storage } from '@/infrastructure/firebase/config';
import { ref, uploadBytes, deleteObject, getDownloadURL } from 'firebase/storage';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';

export const usePhotoManager = () => {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadPhoto = async (file: File, field: 'profilePictureUrl' | 'coverPhotoUrl') => {
    if (!auth.currentUser) return null;
    const userId = auth.currentUser.uid;
    setUploading(true);
    setError(null);

    try {
      const storageRef = ref(storage, `users/${userId}/${field}/${file.name}`);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      await updateDoc(doc(db, 'users', userId), {
        [field]: downloadURL,
        updatedAt: Timestamp.fromDate(new Date()),
      });
      return downloadURL;
    } catch (err: any) {
      console.error('[PhotoManager] Upload error:', err);
      setError(err.message || 'Erreur lors de l’upload de la photo');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const deletePhoto = async (url: string, field: 'profilePictureUrl' | 'coverPhotoUrl') => {
    if (!auth.currentUser) return false;
    const userId = auth.currentUser.uid;
    setError(null);

    try {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef);
      await updateDoc(doc(db, 'users', userId), {
        [field]: null,
        updatedAt: Timestamp.fromDate(new Date()),
      });
      return true;
    } catch (err: any) {
      console.error('[PhotoManager] Delete error:', err);
      setError(err.message || 'Erreur lors de la suppression de la photo');
      return false;
    }
  };

  return { uploading, error, uploadPhoto, deletePhoto };
};

export function usePhotoActions() {
  const [activePhoto, setActivePhoto] = useState<"profile" | "cover" | null>(null);

  const openProfile = () => setActivePhoto("profile");
  const openCover = () => setActivePhoto("cover");
  const close = () => setActivePhoto(null);

  const isProfile = activePhoto === "profile";
  const isCover = activePhoto === "cover";

  return { isProfile, isCover, openProfile, openCover, close };
}
