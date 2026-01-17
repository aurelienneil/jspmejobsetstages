import { Role, User } from "@/domain/entities/User";


/**
 * Vérifie si un utilisateur doit être redirigé vers la page Welcome.
 */
export function needsWelcome(user: User): boolean {
  if (!user) return true

  // Infos de base
  const hasName = !!user.firstName && !!user.lastName
  const hasRole = !!user.role
  const isVerified = user.verified === true
  const hasphone=((user.phone?.length as any)>0)
  const hasinterest=(user.interests?.includes("React") as any)<3
  // Si infos générales manquantes → welcome
  if (!(hasName && hasRole && hasphone && hasinterest && isVerified)) {
    return true
  }

  // Conditions spécifiques selon le rôle
  switch (user.role) {
    case Role.CANDIDATE:
      return !(user.candidateType && user.city)

    case Role.RECRUITER:
      return !(user.isCompany && user.companyId)

    case Role.ADMIN:
      return false // admin n’a pas besoin de welcome
  }

  return true
}
