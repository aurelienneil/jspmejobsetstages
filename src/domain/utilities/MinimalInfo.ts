import { MinimalUserInfo, Role } from "../entities/User"


/* ================== Helper pour vérifier la complétude ================== */
export function isMinimalInfoComplete(user: MinimalUserInfo): boolean {
  // Exemple de logique : 
  // On exige un prénom, un nom, un rôle et au moins un type de candidat si role = CANDIDATE
  if (!user.firstName || !user.lastName || !user.role) return false

  if (user.role === Role.CANDIDATE && !user.candidateType) return false

  // Tu peux adapter les conditions ici
  return true
}
