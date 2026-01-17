'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { db } from '@/infrastructure/firebase/config';
import { doc, getDoc, Timestamp, collection, getDocs } from 'firebase/firestore';
import Link from 'next/link';
import Image from 'next/image';
import { FaLinkedin, FaGithub, FaTwitter, FaFacebook, FaInstagram, FaEdit } from 'react-icons/fa';
import { useSession } from 'next-auth/react';
import { User, Role, AdminLevel, Experience, Certification, Endorsement, Recommendation, GroupMembership, NotificationPreference, EducationLevel } from '@/domain/entities/User';
import { formatGender } from '@/domain/utilities/utils';
import { usePhotoActions, usePhotoManager } from '@/domain/utilities/usephoto';
import { PhotoModal } from '@/presentation/components/PhotoModal';

interface Activity {
  id: string;
  title: string;
  date: string;
  description: string;
}
export interface Education {
  startDate: any;
  endDate: any;
  id: string;
  level: EducationLevel;
  degree: string;
  institution: string;
  fieldOfStudy: string;
  startYear?: Date;   // <-- optionnelle
  endYear?: Date;
  grade?: string;
}


export default function ProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isProfileIncomplete, setIsProfileIncomplete] = useState(false);
  const [showProfilePhotoActions, setShowProfilePhotoActions] = useState(false);
  const [showCoverPhotoActions, setShowCoverPhotoActions] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const { uploadPhoto, deletePhoto } = usePhotoManager();
  
  
  

  // Champs clés pour calculer la santé du profil
  const keyFields = [
    'firstName',
    'lastName',
    'phone',
    'city',
    'bio',
    'skills',
    'cvUrl',
    'interests',
    'languages',
    'gender',
    'nationality',
    'education',
    'experience',
    'industry',
    'companyDescription',
  ];

  useEffect(() => {
    const fetchProfile = async () => {
      if (status === 'loading') return;
      setLoading(true);
    // Sous-collection education
    try {
      const userId = (session?.user as any)?.id;
      if (!userId) {
        router.push('/auth/login');
        return;
      }
      const educationSnapshot = await getDocs(collection(db, 'users', userId, 'educations'));
const education: Education[] = educationSnapshot.docs.map(doc => {
  const data = doc.data() as Omit<Education, "id">;

      return {
        id: doc.id,
        ...data,
        startDate: data.startYear?.getDate as unknown as string,
        endDate: data.endYear?.getDate as unknown as string ,
      };
    });

    // Sous-collection experience
        const experienceSnapshot = await getDocs(collection(db, 'users', userId, 'experience'));
const experiences: Experience[] = experienceSnapshot.docs.map((doc) => {
  const data = doc.data() as any;

  return {
    id: doc.id,
    ...data,
    startDate: (data.startDate as Timestamp)?.toDate() ?? new Date(),
    endDate: (data.endDate as Timestamp)?.toDate() ?? new Date(),
    achievements: data.achievements || [],
  } as Experience;
});
        const userDoc = await getDoc(doc(db, 'users', userId));

        if (!userDoc.exists()) {
          throw new Error('Profil utilisateur non trouvé');
        }

        const userData = userDoc.data();
        const defaultUser: User = {
          id: userId,
          email: userData.email || session?.user?.email || '',
          role: userData.role || Role.CANDIDATE,
          firstName: userData.firstName || '',
          lastName: userData.lastName || '',
          pseudo: userData.pseudo || '',
          bio: userData.bio || '',
          profilePictureUrl: userData.profilePictureUrl || '',
          coverPhotoUrl: userData.coverPhotoUrl || '',
          gender: userData.gender || undefined,
          maritalStatus: userData.maritalStatus || undefined,
          birthDate: userData.birthDate ? new Date(userData.birthDate) : undefined,
          nationality: userData.nationality || '',
          phone: userData.phone || '',
          phoneCountry: userData.phoneCountry || '',
          address: userData.address || '',
          city: userData.city || '',
          neighborhood: userData.neighborhood || '',
          postalCode: userData.postalCode || '',
          country: userData.country || '',
          website: userData.website || '',
          languages: userData.languages || [],
          interests: userData.interests || [],
          candidateType: userData.candidateType || undefined,
          isCompany: userData.isCompany || false,
          companyId: userData.companyId || '',
          verified: userData.verified || false,
          isActive: userData.isActive || false,
          education,
          experience: experiences || [],
          certifications: userData.certifications || [],
          skills: userData.skills || [],
          availability: userData.availability || '',
          cvUrl: userData.cvUrl || '',
          connections: userData.connections || [],
          followers: userData.followers || [],
          following: userData.following || [],
          endorsements: userData.endorsements || [],
          recommendations: userData.recommendations || [],
          groupsJoined: userData.groupsJoined || [],
          groupsCreated: userData.groupsCreated || [],
          blockedGroups: userData.blockedGroups || [],
          groupInvitationsSent: userData.groupInvitationsSent || [],
          groupInvitationsReceived: userData.groupInvitationsReceived || [],
          conversations: userData.conversations || [],
          blockedUsers: userData.blockedUsers || [],
          privacySettings: userData.privacySettings || {
            profileVisibility: 'public',
            messaging: 'connections_only',
            searchVisibility: { pseudo: 'public', email: 'private', phone: 'private' },
          },
          notificationPreferences: userData.notificationPreferences || [],
          subscriptionStatus: userData.subscriptionStatus || { isPremium: false },
          profileCompleteness: userData.profileCompleteness || 0,
          activityLogs: userData.activityLogs || [],
          lastLoginAt: userData.lastLoginAt ? new Date(userData.lastLoginAt) : undefined,
          createdAt: userData.createdAt ? new Date(userData.createdAt) : new Date(),
          updatedAt: userData.updatedAt ? new Date(userData.updatedAt) : new Date(),
          socialLinks: userData.socialLinks || {},
          adminLevel: userData.adminLevel || undefined,
          industry: userData.industry || '',
          companyDescription: userData.companyDescription || '',
        };

        setUser(defaultUser);
        // Vérifier si le profil est incomplet
        const requiredFields = ['firstName', 'lastName', 'phone', 'city', 'gender', 'nationality'];
        const isIncomplete = requiredFields.some((field) => !userData[field]);
        setIsProfileIncomplete(isIncomplete);

        // Charger les activités depuis activityLogs
        if (userData.activityLogs && userData.activityLogs.length > 0) {
          const activityData = userData.activityLogs.map((log: any, index: number) => ({
            id: `${index}`,
            title: log.action,
            date: log.timestamp ? new Date(log.timestamp).toLocaleDateString('fr-FR') : '',
            description: log.metadata?.description || '',
          }));
          setActivities(activityData);
        } else {
          setActivities([]);
        }
      } catch (err: any) {
        console.error('[Profile] Erreur:', err);
        setError(err.message || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router, session, status]);

  // Calculer la santé du profil
  const calculateProfileHealth = () => {
    if (!user) return 0;
    const filledFields = keyFields.filter((field) => {
      const value = (user as any)[field];
      if (value === undefined || value === null) return false;
      if (Array.isArray(value)) return value.length > 0;
      if (typeof value === 'string') return value.trim() !== '';
      return !!value;
    });
    return Math.round((filledFields.length / keyFields.length) * 100);
  };

  const profileHealth = calculateProfileHealth();

  // Fonctions pour les photos
  const { isProfile, isCover, openProfile, openCover, close } = usePhotoActions();


  if (loading) {
    return (
      <section className="min-h-screen bg-gray-50 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </section>
    );
  }

  if (error || !user) {
    return (
      <section className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-md shadow-lg p-6 max-w-md w-full mx-4 text-center">
          <p className="text-red-600 mb-4">{error || 'Erreur inconnue'}</p>
          <Link
            href="/auth/login"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retour à la connexion
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-gray-50 py-0">
      <div className="container w-full  px-2">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-5xl mx-auto bg-white rounded-md shadow-lg p-3 lg:p-8"
        >
          {/* Photo de couverture */}
          <div className="relative mb-8">
            <div
              className="h-64 w-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-t-md cursor-pointer"
              style={{
                backgroundImage: `url(${user.coverPhotoUrl || '/profils/defaut/coverman1.jpg'})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
              onClick={openCover}
            >
              {uploadingCover && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                    className="w-6 h-6 border-2 border-white border-t-transparent rounded-full"
                  />
                </div>
              )}
            </div>
            <div className="absolute -bottom-12 left-6">
              <div
                className="w-32 h-32 rounded-full border-4 border-white cursor-pointer relative"
                style={{
                  backgroundImage: `url(${user.profilePictureUrl || '/profils/defaut/profilman1.jpg'})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
                onClick={openProfile}
              >
                {uploadingPhoto && (
                  <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                    />
                  </div>
                )}
                <div className="absolute -bottom-0 right-0 bg-white rounded-full p-1 border-2 border-indigo-200">
                  <FaEdit className="text-indigo-600 text-sm cursor-pointer" onClick={(e) => {
                    e.stopPropagation();
                    setShowProfilePhotoActions(true);
                  }} />
                </div>
              </div>
            </div>
          </div>

          {/* Actions pour les photos */}
          <AnimatePresence>
           {isProfile && (
        <PhotoModal
                type="profile"
                user={user}
                uploadPhoto={uploadPhoto}
                deletePhoto={deletePhoto}
                onClose={close} defaultphoto={'/profils/defaut/profilman1.jpg'}        />
      )}

      {isCover && (
        <PhotoModal
                type="cover"
                user={user}
                uploadPhoto={uploadPhoto}
                deletePhoto={deletePhoto}
                onClose={close} defaultphoto={'/profils/defaut/coverman1.jpg'}        />
      )}
          </AnimatePresence>

          {/* En-tête */}
          <div className="relative flex flex-col sm:flex-row items-center gap-4 mb-8">
            <div className="text-center sm:text-left">
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-800">
                  {user.firstName} {user.lastName}
                </h1>
                {user.verified && (
                  <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-800 text-sm font-medium rounded-full">
                    Vérifié
                  </span>
                )}
                {user.subscriptionStatus?.isPremium && (
                  <span className="inline-flex items-center px-2 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full">
                    Premium
                  </span>
                )}
              </div>
              <p className="text-gray-600 text-lg">{user.pseudo || 'Pseudo non défini'}</p>
              <p className="text-gray-600 capitalize">
                {user.role === Role.CANDIDATE ? 'Candidat' : user.role === Role.RECRUITER ? 'Recruteur' : 'Administrateur'}
              </p>
              <p className="text-gray-600 mt-2 italic">{user.bio || 'Aucune biographie définie'}</p>
            </div>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="absolute top-4 right-4"
            >
              <Link href={`/${user.role}/profile/edit`} className="text-blue-600 hover:text-blue-800">
                <FaEdit size={24} />
              </Link>
            </motion.div>
          </div>

          {/* Profil incomplet */}
          {isProfileIncomplete && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-6 rounded-md"
            >
              <p className="text-blue-700">
                Votre profil est incomplet. Ajoutez vos informations personnelles pour une meilleure expérience.
              </p>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="mt-4"
              >
                <Link
                  href={`/${user.role}/profile/edit`}
                  className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Compléter mon profil
                </Link>
              </motion.div>
            </motion.div>
          )}

          {/* Statut de vérification */}
          {!user.verified && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6 rounded-md"
            >
              <p className="text-yellow-700">
                Votre profil n’est pas vérifié. Vérifiez-le pour accéder à toutes les fonctionnalités.
              </p>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="mt-4"
              >
                <Link
                  href="/profile/verify"
                  className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Vérifier mon profil
                </Link>
              </motion.div>
            </motion.div>
          )}

          {/* Indicateur de santé du profil */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Santé du profil</h2>
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Profil {profileHealth}% complet</span>
                <span>{profileHealth >= 80 ? 'Excellent' : profileHealth >= 50 ? 'Bien' : 'À améliorer'}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-blue-600 h-2.5 rounded-full"
                  style={{ width: `${profileHealth}%` }}
                ></div>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              {profileHealth < 80 ? 'Complétez votre profil pour plus d’opportunités !' : 'Votre profil est complet et optimisé.'}
            </p>
          </motion.div>

          {/* Informations personnelles */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Informations personnelles</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p><strong>Nom :</strong> {user.lastName || 'Non défini'}</p>
                <p><strong>Prénom :</strong> {user.firstName || 'Non défini'}</p>
                <p><strong>Pseudo :</strong> {user.pseudo || 'Non défini'}</p>
                <p><strong>Email :</strong> {user.email || 'Non défini'}</p>
                <p><strong>Téléphone :</strong> {user.phone?user.phone : 'Non défini'}</p>
                <p><strong>Genre :</strong> {user.gender ? formatGender(user.gender) : 'Non défini'}</p>
                <p><strong>Nationalité :</strong> {user.nationality || 'Non défini'}</p>
              </div>
              <div>
                <p><strong>Date de naissance :</strong> {user.birthDate ? user.birthDate.toLocaleDateString('fr-FR') : 'Non défini'}</p>
                <p><strong>Statut matrimonial :</strong> {user.maritalStatus || 'Non défini'}</p>
                <p><strong>Adresse :</strong> {user.address || 'Non défini'}</p>
                <p><strong>Ville :</strong> {user.city || 'Non défini'}</p>
                <p><strong>Quartier :</strong> {user.neighborhood || 'Non défini'}</p>
                <p><strong>Code postal :</strong> {user.postalCode || 'Non défini'}</p>
                <p><strong>Pays :</strong> {user.country || 'Non défini'}</p>
              </div>
            </div>
            <p className="mt-4"><strong>Site web :</strong> {user.website ? <a href={user.website} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">{user.website}</a> : 'Non défini'}</p>
          </motion.div>

          {/* Réseau */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Réseau</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <p><strong>Connexions :</strong> {user.connections?.length || 0}</p>
              <p><strong>Abonnés :</strong> {user.followers?.length || 0}</p>
              <p><strong>Abonnements :</strong> {user.following?.length || 0}</p>
            </div>
            {user.connections && user.connections.length > 0 && (
              <div className="mt-4">
                <h3 className="text-md font-semibold text-gray-800">Connexions récentes</h3>
               
                {user.connections.length > 3 && (
                  <Link href="/profile/connections" className="text-blue-500 underline mt-2 inline-block">
                    Voir toutes les connexions
                  </Link>
                )}
              </div>
            )}
          </motion.div>

          {/* Centres d'intérêt */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Centres d'intérêt</h2>
            {user.interests && user.interests.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.interests.map((interest, index) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Aucun centre d'intérêt ajouté. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
            )}
          </motion.div>

          {/* Langues et réseaux sociaux */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Langues et réseaux sociaux</h2>
            <p><strong>Langues :</strong> {user.languages && user.languages.length > 0 ? user.languages.join(', ') : 'Aucune langue ajoutée. '} {user?.languages?.length === 0 && <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link>}</p>
            {user.socialLinks && Object.keys(user.socialLinks).length > 0 ? (
              <div className="mt-4">
                <h3 className="text-md font-semibold text-gray-800">Réseaux sociaux</h3>
                <div className="flex gap-4 text-2xl text-gray-600 mt-2">
                  {user.socialLinks.linkedin && (
                    <a href={user.socialLinks.linkedin} target="_blank" rel="noopener noreferrer">
                      <FaLinkedin />
                    </a>
                  )}
                  {user.socialLinks.github && (
                    <a href={user.socialLinks.github} target="_blank" rel="noopener noreferrer">
                      <FaGithub />
                    </a>
                  )}
                  {user.socialLinks.twitter && (
                    <a href={user.socialLinks.twitter} target="_blank" rel="noopener noreferrer">
                      <FaTwitter />
                    </a>
                  )}
                  {user.socialLinks.facebook && (
                    <a href={user.socialLinks.facebook} target="_blank" rel="noopener noreferrer">
                      <FaFacebook />
                    </a>
                  )}
                  {user.socialLinks.instagram && (
                    <a href={user.socialLinks.instagram} target="_blank" rel="noopener noreferrer">
                      <FaInstagram />
                    </a>
                  )}
                  {user.socialLinks.youtube && (
                    <a href={user.socialLinks.youtube} target="_blank" rel="noopener noreferrer">
                      <Image src="/icons/youtube.svg" alt="YouTube" width={24} height={24} />
                    </a>
                  )}
                  {user.socialLinks.portfolio && (
                    <a href={user.socialLinks.portfolio} target="_blank" rel="noopener noreferrer">
                      <Image src="/icons/portfolio.svg" alt="Portfolio" width={24} height={24} />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-gray-600">Aucun réseau social ajouté. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
            )}
          </motion.div>

          {/* Préférences de notification */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Préférences de notification</h2>
            {user.notificationPreferences && user.notificationPreferences.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {user.notificationPreferences.map((pref: NotificationPreference, index: number) => (
                  <span
                    key={index}
                    className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm"
                  >
                    {pref === NotificationPreference.EMAIL ? 'Email' :
                     pref === NotificationPreference.PUSH ? 'Push' : 'In-App'}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Aucune préférence de notification définie. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
            )}
          </motion.div>

          {/* Groupes */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Groupes</h2>
            {user.groupsJoined && user.groupsJoined.length > 0 ? (
              <div>
                <h3 className="text-md font-semibold text-gray-800">Groupes rejoints</h3>
                {user.groupsJoined.map((group: GroupMembership, index: number) => (
                  <p key={index} className="text-gray-600">
                    Groupe {group.groupId} ({group.role}) - Rejoint le {group.joinedAt.toLocaleDateString('fr-FR')}
                    {group.isBlocked && ' (Bloqué)'}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">Aucun groupe rejoint. <Link href="/groups" className="text-blue-500 underline">Découvrir les groupes</Link></p>
            )}
            {user.groupsCreated && user.groupsCreated.length > 0 && (
              <div className="mt-4">
                <h3 className="text-md font-semibold text-gray-800">Groupes créés</h3>
                {user.groupsCreated.map((groupId: string, index: number) => (
                  <p key={index} className="text-gray-600">Groupe {groupId}</p>
                ))}
              </div>
            )}
          </motion.div>

          {/* Activités */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Activités</h2>
            {activities.length > 0 ? (
              <>
                {activities.slice(0, 3).map((activity) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="border-b py-2 last:border-b-0"
                  >
                    <p className="font-medium">{activity.title}</p>
                    <p className="text-gray-600 text-sm">{activity.date}</p>
                    <p className="text-gray-600">{activity.description}</p>
                  </motion.div>
                ))}
                <div className="flex flex-col sm:flex-row gap-4 mt-4">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <Link
                      href="/profile/activity"
                      className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                    >
                      Voir toutes les activités
                    </Link>
                  </motion.div>
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    <button
                      className="inline-block px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                      onClick={() => alert('Fonctionnalité d’interaction à implémenter')}
                    >
                      Interagir
                    </button>
                  </motion.div>
                </div>
              </>
            ) : (
              <p className="text-gray-600">Aucune activité enregistrée</p>
            )}
          </motion.div>

          {/* Informations spécifiques au rôle */}
          {user.role === Role.CANDIDATE && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Profil Candidat</h2>
              <div className="space-y-6">
                {/* Type et disponibilité */}
                <div>
                  <p><strong>Type de candidat :</strong> {user.candidateType || 'Non défini'}</p>
                  <p><strong>Disponibilité :</strong> {user.availability || 'Non défini'}</p>
                  {user.cvUrl ? (
                    <p>
                      <strong>CV :</strong>{' '}
                      <a href={user.cvUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
                        Voir le CV
                      </a>
                    </p>
                  ) : (
                    <p className="text-gray-600">Aucun CV ajouté. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
                  )}
                </div>

                {/* Compétences */}
                <div>
                  <h3 className="text-md font-semibold text-gray-800 mb-2">Compétences</h3>
                  {user.skills && user.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {user.skills.map((skill, index) => (
                        <motion.span
                          key={index}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2, delay: index * 0.1 }}
                          className="px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm"
                        >
                          {skill}
                        </motion.span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">Aucune compétence ajoutée. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
                  )}
                </div>

                {/* Éducation */}
                <div>
                  <h3 className="text-md font-semibold text-gray-800 mb-2">Éducation</h3>
                  {user.education && user.education.length > 0 ? (
                    <div className="space-y-4">
                      {user.education.map((edu: any, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="font-medium">{edu.degree} - {edu.fieldOfStudy}</p>
                          <p className="text-gray-600">{edu.institution}</p>
                          <p className="text-gray-600">
                            {edu.startDate}  - {edu.endDate}
                          </p>
                          {edu.grade && <p className="text-gray-600"><strong>Mention :</strong> {edu.grade}</p>}
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">Aucune formation ajoutée. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
                  )}
                </div>

                {/* Expérience */}
                <div>
                  <h3 className="text-md font-semibold text-gray-800 mb-2">Expérience</h3>
                  {user.experience && user.experience.length > 0 ? (
                    <div className="space-y-4">
                      {user.experience.map((exp: Experience, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="font-medium">{exp.title} - {exp.company}</p>
                          <p className="text-gray-600">
                            {exp.startDate.toLocaleDateString('fr-FR')} {exp.endDate ? `- ${exp.endDate.toLocaleDateString('fr-FR')}` : ' (en cours)'}
                          </p>
                          <p className="text-gray-600">{exp.description}</p>
                          {exp.location && <p className="text-gray-600"><strong>Lieu :</strong> {exp.location}</p>}
                          {exp.achievements && exp.achievements.length > 0 && (
                            <ul className="list-disc ml-5 mt-2 text-gray-600">
                              {exp.achievements.map((ach, i) => (
                                <li key={i}>{ach}</li>
                              ))}
                            </ul>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">Aucune expérience ajoutée. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
                  )}
                </div>

                {/* Certifications */}
                <div>
                  <h3 className="text-md font-semibold text-gray-800 mb-2">Certifications</h3>
                  {user.certifications && user.certifications.length > 0 ? (
                    <div className="space-y-4">
                      {user.certifications.map((cert: Certification, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="font-medium">{cert.name} - {cert.authority}</p>
                          <p className="text-gray-600">Obtenu le {cert.date.toLocaleDateString('fr-FR')}</p>
                          {cert.expirationDate && <p className="text-gray-600"><strong>Expiration :</strong> {cert.expirationDate.toLocaleDateString('fr-FR')}</p>}
                          {cert.credentialUrl && (
                            <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
                              Voir le certificat
                            </a>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-600">Aucune certification ajoutée. <Link href={`/${user.role}/profile/edit`} className="text-blue-500 underline">Ajouter</Link></p>
                  )}
                </div>

                {/* Endossements */}
                {user.endorsements && user.endorsements.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-800 mb-2">Endossements</h3>
                    <div className="space-y-2">
                      {user.endorsements.map((endorsement: Endorsement, index: number) => (
                        <motion.p
                          key={index}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.3 }}
                          className="text-gray-600"
                        >
                          {endorsement.skill} - Endossé par {endorsement.endorserId} le {endorsement.endorsedAt.toLocaleDateString('fr-FR')}
                        </motion.p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommandations */}
                {user.recommendations && user.recommendations.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-800 mb-2">Recommandations</h3>
                    <div className="space-y-4">
                      {user.recommendations.map((rec: Recommendation, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="text-gray-600 italic">"{rec.content}"</p>
                          <p className="text-gray-500 text-sm">Par {rec.recommenderId} le {rec.recommendedAt.toLocaleDateString('fr-FR')}</p>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {user.role === Role.RECRUITER && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Recruteur</h2>
              <p><strong>Entreprise :</strong> {user.companyId || 'Non défini'}</p>
              <p><strong>Type :</strong> {user.isCompany ? 'Entreprise' : 'Particulier'}</p>
              <p><strong>Secteur :</strong> {user.industry || 'Non défini'}</p>
              <p><strong>Description :</strong> {user.companyDescription || 'Non défini'}</p>
            </motion.div>
          )}

          {user.role === Role.ADMIN && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Administrateur</h2>
              <p><strong>Niveau :</strong> {user.adminLevel === AdminLevel.SUPER_ADMIN ? 'Super Admin' : 'Modérateur'}</p>
            </motion.div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 mt-6">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link
                href={`/${user.role}/profile/edit`}
                className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                Modifier le profil
              </Link>
            </motion.div>
            {user.role === Role.CANDIDATE && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/jobs"
                  className="inline-block px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Retour aux offres
                </Link>
              </motion.div>
            )}
            {user.role === Role.RECRUITER && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/dashboard/recruiter"
                  className="inline-block px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Retour au tableau de bord
                </Link>
              </motion.div>
            )}
            {user.role === Role.ADMIN && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href="/dashboard/admin"
                  className="inline-block px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
                >
                  Retour au tableau de bord
                </Link>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}