'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { db } from '@/infrastructure/firebase/config';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { FaLinkedin, FaGithub, FaTwitter, FaFacebook, FaInstagram, FaEnvelope, FaBriefcase, FaGraduationCap } from 'react-icons/fa';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import Image from 'next/image';
import { User, Role, Education, Experience, PrivacyLevel } from '@/domain/entities/User';
import { formatGender } from '@/domain/utilities/utils';
import { Timestamp } from 'firebase/firestore';
import ConnectButton from '@/presentation/components/connectButton';
import { Check } from 'lucide-react';

interface Activity {
  id: string;
  title: string;
  date: string;
  description: string;
}

export default function PublicProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { pseudo } = useParams();
  const [user, setUser] = useState<User | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPublicProfile = async () => {
      if (!pseudo || typeof pseudo !== 'string') {
        setError('Pseudo non spécifié');
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        // Rechercher l'utilisateur par pseudo, en respectant searchVisibility.pseudo
        const usersQuery = query(
          collection(db, 'users'),
          where('pseudo', '==', pseudo),
          where('privacySettings.searchVisibility.pseudo', '==', PrivacyLevel.PUBLIC)
        );
        const usersSnapshot = await getDocs(usersQuery);
        const userDoc = usersSnapshot.docs[0];

        if (!userDoc) {
          throw new Error('Utilisateur non trouvé ou profil non accessible');
        }

        const userId = userDoc.id;
        const userData = userDoc.data();

        // Charger les paramètres de confidentialité depuis settings/profile
        const settingsRef = doc(db, 'users', userId, 'settings', 'profile');
        const settingsDoc = await getDoc(settingsRef);
        const privacySettings = settingsDoc.exists()
          ? settingsDoc.data().privacySettings ?? {
              profileVisibility: PrivacyLevel.PUBLIC,
              messaging: 'everyone',
              searchVisibility: { pseudo: PrivacyLevel.PUBLIC, email: PrivacyLevel.PRIVATE, phone: PrivacyLevel.PRIVATE },
            }
          : {
              profileVisibility: PrivacyLevel.PUBLIC,
              messaging: 'everyone',
              searchVisibility: { pseudo: PrivacyLevel.PUBLIC, email: PrivacyLevel.PRIVATE, phone: PrivacyLevel.PRIVATE },
            };

        // Vérifier la visibilité du profil
        const isOwnProfile = session && (session.user as any)?.id === userId;
        const isConnected = session && Array.isArray(userData.connections) && userData.connections.includes((session.user as any).id);
        if (privacySettings.profileVisibility === PrivacyLevel.PRIVATE && !isOwnProfile) {
          throw new Error('Ce profil est privé');
        }
        if (privacySettings.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && !isOwnProfile && !isConnected) {
          throw new Error('Ce profil est réservé aux connexions');
        }

        // Charger les sous-collections education
        const educationSnapshot = await getDocs(collection(db, 'users', userId, 'educations'));
        const educations: Education[] = educationSnapshot.docs.map((doc) => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            ...data,
            startDate: data.startYear ? data.startYear : undefined,
            endDate: data.endYear ? data.endYear : undefined,
          } as Education;
        });

        // Charger les sous-collections experience
        const experienceSnapshot = await getDocs(collection(db, 'users', userId, 'experience'));
        const experiences: Experience[] = experienceSnapshot.docs.map((doc) => {
          const data = doc.data() as any;
          return {
            id: doc.id,
            ...data,
            startDate: data.startDate ? (data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(data.startDate)) : new Date(),
            endDate: data.endDate ? (data.endDate instanceof Timestamp ? data.endDate.toDate() : new Date(data.endDate)) : undefined,
            achievements: data.achievements || [],
          } as Experience;
        });

        const defaultUser: User = {
          id: userId,
          email: userData.email ?? '',
          role: userData.role ?? Role.CANDIDATE,
          firstName: userData.firstName ?? '',
          lastName: userData.lastName ?? '',
          pseudo: userData.pseudo ?? '',
          bio: userData.bio ?? '',
          profilePictureUrl: userData.profilePictureUrl ?? '',
          coverPhotoUrl: userData.coverPhotoUrl ?? '',
          gender: userData.gender ?? undefined,
          nationality: userData.nationality ?? '',
          phone: userData.phone ?? '',
          phoneCountry: userData.phoneCountry ?? '',
          city: userData.city ?? '',
          neighborhood: userData.neighborhood ?? '',
          country: userData.country ?? '',
          website: userData.website ?? '',
          languages: userData.languages ?? [],
          interests: userData.interests ?? [],
          candidateType: userData.candidateType ?? undefined,
          isCompany: userData.isCompany ?? false,
          companyId: userData.companyId ?? '',
          verified: userData.verified ?? false,
          isActive: userData.isActive ?? false,
          education: educations,
          experience: experiences,
          skills: userData.skills ?? [],
          availability: userData.availability ?? '',
          cvUrl: userData.cvUrl ?? '',
          connections: userData.connections ?? [],
          followers: userData.followers ?? [],
          following: userData.following ?? [],
          privacySettings,
          notificationPreferences: userData.notificationPreferences ?? [],
          subscriptionStatus: userData.subscriptionStatus ?? { isPremium: false },
          profileCompleteness: userData.profileCompleteness ?? 0,
          activityLogs: userData.activityLogs ?? [],
          lastLoginAt: userData.lastLoginAt ? (userData.lastLoginAt instanceof Timestamp ? userData.lastLoginAt.toDate() : new Date(userData.lastLoginAt)) : undefined,
          createdAt: userData.createdAt ? (userData.createdAt instanceof Timestamp ? userData.createdAt.toDate() : new Date(userData.createdAt)) : new Date(),
          updatedAt: userData.updatedAt ? (userData.updatedAt instanceof Timestamp ? userData.updatedAt.toDate() : new Date(userData.updatedAt)) : new Date(),
          socialLinks: userData.socialLinks ?? {},
          adminLevel: userData.adminLevel ?? undefined,
          industry: userData.industry ?? '',
          companyDescription: userData.companyDescription ?? '',
        };

        setUser(defaultUser);

        // Charger les activités publiques
        if (Array.isArray(userData.activityLogs) && userData.activityLogs.length > 0) {
          const activityData = userData.activityLogs
            .filter((log: any) => log.isPublic !== false)
            .map((log: any, index: number) => ({
              id: `${index}`,
              title: log.action ?? 'Action inconnue',
              date: log.timestamp ? (log.timestamp instanceof Timestamp ? log.timestamp.toDate().toLocaleDateString('fr-FR') : new Date(log.timestamp).toLocaleDateString('fr-FR')) : '',
              description: log.metadata?.description ?? '',
            }));
          setActivities(activityData);
        } else {
          setActivities([]);
        }
      } catch (err: any) {
        console.error('[PublicProfile] Erreur:', err);
        setError(err.message || 'Erreur lors du chargement du profil');
      } finally {
        setLoading(false);
      }
    };

    fetchPublicProfile();
  }, [pseudo, session, status]);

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
          <p className="text-red-600 mb-4">{error || 'Utilisateur non trouvé'}</p>
          <Link
            href="/"
            className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
          >
            Retour à l'accueil
          </Link>
        </div>
      </section>
    );
  }

  const isOwnProfile = session && (session.user as any)?.id === user.id;
  const isConnected = session && Array.isArray(user.connections) && user.connections.includes((session.user as any).id);
  const canMessage = 
    !(user.privacySettings?.messaging === 'connections_only' && isConnected) ;

  return (
    <section className="min-h-screen bg-gray-50 py-4">
      <div className="container mx-auto px- 2 ">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-8xl mx-auto bg-white rounded-md shadow-lg p-3"
        >
          {/* Photo de couverture */}
          <div className="relative mb-8">
            <div
              className="h-64 w-full bg-gradient-to-r from-indigo-500 to-purple-600 rounded-t-md"
              style={{
                backgroundImage: `url(${user.coverPhotoUrl || '/profils/defaut/coverman1.jpg'})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }}
            />
            <div className="absolute -bottom-12 left-6">
              <div
                className="w-32 h-32 rounded-full border-4 border-white bg-cover bg-center"
                style={{
                  backgroundImage: `url(${user.profilePictureUrl || '/profils/defaut/profilman1.jpg'})`,
                }}
              />
            </div>
          </div>

          {/* En-tête */}
          <div className="relative flex flex-col sm:flex-row items-center gap-4 mb-8">
            <div className="text-center sm:text-left">
              <div className="flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-800">
                  {(user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || isConnected)
                    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.pseudo
                    : user.pseudo || 'Anonyme'}
                </h1>
                {user.verified && (
                  <span className="inline-flex items-center px-2 py-1 bg-blue-500 text-blue-800 text-sm font-medium rounded-full">
                   <Check/>
                  </span>
                )}
                {user.subscriptionStatus?.isPremium && (
                  <span className="inline-flex items-center px-2 py-1 bg-yellow-100 text-yellow-800 text-sm font-medium rounded-full">
                    Premium
                  </span>
                )}
              </div>
              <p className="text-gray-600 text-lg">{user.pseudo || 'Non défini'}</p>
              <p className="text-gray-600 capitalize">
                {user.role === Role.CANDIDATE ? 'Candidat' : user.role === Role.RECRUITER ? 'Recruteur' : 'Administrateur'}
              </p>
              {(user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && (
                <p className="text-gray-600 mt-2 italic">{user.bio || 'Aucune biographie définie'}</p>
              )}
            </div>
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="absolute top-4 right-4 flex row "
            >
              <ConnectButton recipientId={user.id} /> 
            {!isOwnProfile && canMessage && (
                <Link
                  href={session ? `/messages?recipient=${user.id}` : '/auth/login?redirect=/messages'}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <FaEnvelope className="mr-2" /> Envoyer un message
                </Link>
            )}
            </motion.div>

          </div>

          {/* Informations personnelles */}
          {(user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Informations personnelles</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p><strong>Pseudo :</strong> {user.pseudo || 'Non défini'}</p>
                  {user.privacySettings?.searchVisibility?.email === PrivacyLevel.PUBLIC && (
                    <p><strong>Email :</strong> {user.email || 'Non défini'}</p>
                  )}
                  {user.privacySettings?.searchVisibility?.phone === PrivacyLevel.PUBLIC && (
                    <p><strong>Téléphone :</strong> {user.phoneCountry && user.phone ? `${user.phoneCountry} ${user.phone}` : 'Non défini'}</p>
                  )}
                  <p><strong>Genre :</strong> {user.gender ? formatGender(user.gender) : 'Non défini'}</p>
                  <p><strong>Nationalité :</strong> {user.nationality || 'Non défini'}</p>
                </div>
                <div>
                  <p><strong>Ville :</strong> {user.city || 'Non défini'}</p>
                  <p><strong>Quartier :</strong> {user.neighborhood || 'Non défini'}</p>
                  <p><strong>Pays :</strong> {user.country || 'Non défini'}</p>
                  {user.website && (
                    <p>
                      <strong>Site web :</strong>{' '}
                      <a href={user.website} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
                        {user.website}
                      </a>
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Réseau */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white p-6 rounded-lg shadow mb-6"
          >
            <h2 className="text-lg font-semibold text-indigo-600 mb-4">Réseau</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <p><strong>Connexions :</strong> {Array.isArray(user.connections) ? user.connections.length : 0}</p>
              <p><strong>Abonnés :</strong> {Array.isArray(user.followers) ? user.followers.length : 0}</p>
              <p><strong>Abonnements :</strong> {Array.isArray(user.following) ? user.following.length : 0}</p>
            </div>
          </motion.div>

          {/* Centres d'intérêt */}
          {(user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && Array.isArray(user.interests) && user.interests.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Centres d'intérêt</h2>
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
            </motion.div>
          )}

          {/* Langues et réseaux sociaux */}
          {(user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Langues et réseaux sociaux</h2>
              <p><strong>Langues :</strong> {Array.isArray(user.languages) && user.languages.length > 0 ? user.languages.join(', ') : 'Aucune langue ajoutée'}</p>
              {user.socialLinks && typeof user.socialLinks === 'object' && Object.keys(user.socialLinks).length > 0 && (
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
              )}
            </motion.div>
          )}

          {/* Profil Candidat */}
          {user.role === Role.CANDIDATE && (user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && (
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
                  {user.cvUrl && (
                    <p>
                      <strong>CV :</strong>{' '}
                      <a href={user.cvUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 underline">
                        Voir le CV
                      </a>
                    </p>
                  )}
                </div>

                {/* Compétences */}
                {Array.isArray(user.skills) && user.skills.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-800 mb-2">Compétences</h3>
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
                  </div>
                )}

                {/* Éducation */}
                {Array.isArray(user.education) && user.education.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-800 mb-2 flex items-center gap-2">
                      <FaGraduationCap /> Éducation
                    </h3>
                    <div className="space-y-4">
                      {user.education.map((edu: Education, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="font-medium">{edu.degree || 'Non défini'} - {edu.fieldOfStudy || 'Non défini'}</p>
                          <p className="text-gray-600">{edu.institution || 'Non défini'}</p>
                          <p className="text-gray-600">
                            {`${edu.startDate || 'Non défini'} - ${edu.endDate || 'En cours'}`}
                          </p>
                          {edu.grade && <p className="text-gray-600"><strong>Mention :</strong> {edu.grade}</p>}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Expérience */}
                {Array.isArray(user.experience) && user.experience.length > 0 && (
                  <div>
                    <h3 className="text-md font-semibold text-gray-800 mb-2 flex items-center gap-2">
                      <FaBriefcase /> Expérience
                    </h3>
                    <div className="space-y-4">
                      {user.experience.map((exp: Experience, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="border-l-4 border-indigo-200 pl-4"
                        >
                          <p className="font-medium">{exp.title || 'Non défini'} - {exp.company || 'Non défini'}</p>
                          <p className="text-gray-600">
                            {exp.startDate ? exp.startDate.toLocaleDateString('fr-FR') : 'Non défini'} {exp.endDate ? `- ${exp.endDate.toLocaleDateString('fr-FR')}` : ' (en cours)'}
                          </p>
                          <p className="text-gray-600">{exp.description || 'Aucune description'}</p>
                          {exp.location && <p className="text-gray-600"><strong>Lieu :</strong> {exp.location}</p>}
                          {Array.isArray(exp.achievements) && exp.achievements.length > 0 && (
                            <ul className="list-disc ml-5 mt-2 text-gray-600">
                              {exp.achievements.map((ach, i) => (
                                <li key={i}>{ach}</li>
                              ))}
                            </ul>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* Recruteur */}
          {user.role === Role.RECRUITER && (user.privacySettings?.profileVisibility === PrivacyLevel.PUBLIC || (user.privacySettings?.profileVisibility === PrivacyLevel.CONNECTIONS_ONLY && isConnected)) && (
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

          {/* Activités publiques */}
          {Array.isArray(activities) && activities.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="bg-white p-6 rounded-lg shadow mb-6"
            >
              <h2 className="text-lg font-semibold text-indigo-600 mb-4">Activités publiques</h2>
              <div className="space-y-4">
                {activities.slice(0, 3).map((activity) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="border-l-4 border-indigo-200 pl-4"
                  >
                    <p className="font-medium">{activity.title || 'Non défini'}</p>
                    <p className="text-gray-600 text-sm">{activity.date || 'Non défini'}</p>
                    <p className="text-gray-600">{activity.description || 'Aucune description'}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 mt-6">
            {user.role === Role.CANDIDATE && (
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  href={session ? '/jobs' : '/auth/login?redirect=/jobs'}
                  className="inline-block px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Voir les offres d'emploi
                </Link>
              </motion.div>
            )}
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Link
                href="/"
                className="inline-block px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
              >
                Retour à l'accueil
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}