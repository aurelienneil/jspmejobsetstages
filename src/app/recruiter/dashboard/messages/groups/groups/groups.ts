import { db } from '@/infrastructure/firebase/config';
import {
  collection,
  query,
  getDocs,
  addDoc,
  doc,
  arrayUnion,
  updateDoc,
  getDoc,
} from 'firebase/firestore';
import { Group, GroupRole, GroupType, PrivacyLevel } from '@/domain/entities/User';

// 🔹 Récupérer tous les groupes
export const fetchGroupsUseCase = async (): Promise<Group[]> => {
  const groupsSnapshot = await getDocs(collection(db, 'groups'));
  return groupsSnapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate?.() ?? new Date(),
      updatedAt: data.updatedAt?.toDate?.() ?? new Date(),
    } as Group;
  });
};

// 🔹 Filtrer les groupes rejoints par l'utilisateur
export const fetchJoinedGroupsUseCase = async (
  userId: string,
  groups: Group[],
): Promise<Group[]> => {
  return groups.filter((group) => group.members.includes(userId));
};

// 🔹 Créer un groupe
export const createGroupUseCase = async (
  userId: string,
  name: string,
  description: string,
  type: GroupType,
  privacyLevel: PrivacyLevel,
): Promise<Group> => {
  const newGroupRef = await addDoc(collection(db, 'groups'), {
    name,
    description,
    type,
    ownerId: userId,
    admins: [userId],
    members: [userId],
    blockedUsers: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    privacyLevel,
    maxMembers: null,
    invitations: [],
  });

  return {
      id: newGroupRef.id,
      name,
      description,
      type,
      ownerId: userId,
      admins: [userId],
      members: [userId],
      blockedUsers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      privacyLevel,
      maxMembers: null,
      invitations: [],
  } as unknown as Group;
};

// 🔹 Rejoindre un groupe
export const joinGroupUseCase = async (userId: string, groupId: string) => {
  await updateDoc(doc(db, 'groups', groupId), {
    members: arrayUnion(userId),
  });

  await updateDoc(doc(db, 'users', userId), {
    groupsJoined: arrayUnion({
      groupId,
      role: GroupRole.MEMBER,
      joinedAt: new Date(),
      isBlocked: false,
    }),
  });
};
