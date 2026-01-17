import { Gender } from "../entities/User";

export const formatGender = (gender?: Gender) => {
  switch (gender) {
    case Gender.MALE:
      return 'Homme';
    case Gender.FEMALE:
      return 'Femme';
    case Gender.PREFER_NOT_TO_SAY:
      return 'Préfère ne pas dire';
    default:
      return 'Non défini';
  }
};


export function previewMessage(message: string, maxLength: number = 30): string {
  if (message.length <= maxLength) {
    return message;
  }
  return message.slice(0, maxLength) + "…"; // ajoute "…" si trop long
}