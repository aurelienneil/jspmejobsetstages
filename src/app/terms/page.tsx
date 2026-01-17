'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';

export default function TermsPage() {
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, staggerChildren: 0.2 } },
  };

  const sectionVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <section className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4 sm:px-6 lg:px-8">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="bg-white/90 backdrop-blur-md rounded-lg shadow-xl p-6 sm:p-8 mx-auto max-w-4xl"
      >
        <div className="flex justify-center mb-6">
          <Image
            src="/logo.png"
            alt="Jobstagesetudiant"
            width={200}
            height={100}
            className="object-contain w-40 sm:w-48 md:w-56"
            priority
          />
        </div>

        <motion.h1
          variants={sectionVariants}
          className="text-2xl sm:text-3xl font-bold text-center text-gray-800 mb-6"
        >
          Conditions Générales d’Utilisation
        </motion.h1>

        <motion.p variants={sectionVariants} className="text-sm sm:text-base text-gray-600 mb-6">
          La consultation du site "Jobstagesetudiant" emporte adhésion aux présentes conditions générales
          d’utilisation. Chaque version actualisée des présentes CGU sera disponible en permanence sur le site
          "Jobstagesetudiant" et toute modification des CGU en vigueur entraîne automatiquement son acceptation par
          l’internaute utilisateur. Toute inscription aux services du site emporte adhésion aux présentes conditions
          d’utilisation.
        </motion.p>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">1 - Présentation de la société</h2>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" est édité par l’association : JSE (Jobs et Stages pour Etudiants), dont le siège
            est à Douala (BP : 8360 Douala), quartier Bepanda. Directeur de la publication : Arnold N.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">
            2 - Présentation du site et de son service
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" est un portail d’emploi pour étudiants : jobs de vacances, petits boulots...
            Destiné aux étudiants et aux recruteurs susceptibles de les recruter, le site publie les offres de
            particuliers et de professionnels.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            JSE via le site "Jobstagesetudiant" propose accessoirement des informations pratiques et d’actualité sous
            forme de documents téléchargeables ou non, donnés à titre informatif et non contractuel que les
            utilisateurs demeurent libres d’exploiter sous leur propre responsabilité ; à titre d’exemple,
            "Jobstagesetudiant" n’intervient donc pas dans la conclusion des contrats de travail.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Afin d’améliorer de façon constante la qualité des services mis en place pour les utilisateurs du site,
            "Jobstagesetudiant" se réserve la faculté à tout moment de modifier les éléments du contenu ou d’y ajouter
            des services et s’autorise tout développement sur les différents éléments de fonctionnement du site. Toute
            modification ou nouvelle caractéristique qui améliore ou augmente le ou les services existants sera soumise
            aux présentes conditions générales d’utilisation.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            "Jobstagesetudiant" a pris toutes mesures pour optimiser la protection des informations personnelles des
            utilisateurs mais ne peut leur garantir que ces données ne soient pas récoltées de façon frauduleuse par un
            utilisateur malveillant.
          </p>

          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">2.1 - Utilisateurs du site</h3>
          <p className="text-sm sm:text-base text-gray-600">
            Pour pouvoir utiliser les services du site, l’utilisateur doit :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>Posséder un accès au réseau Internet dont les coûts sont à sa charge.</li>
            <li>S’engager à fournir à "Jobstagesetudiant" des renseignements exacts sur son identité.</li>
            <li>Adhérer aux présentes conditions générales d’utilisation.</li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            Les informations fournies par les utilisateurs doivent se faire dans le respect des droits fondamentaux de
            la personne relative à l’informatique, aux fichiers et aux libertés.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            L’utilisateur dispose d’un droit d’accès, de rectification et de suppression des données le concernant.
            Chaque utilisateur peut exercer ce droit en utilisant le formulaire situé à l’adresse suivante :{' '}
            <Link href="/contact" className="text-blue-500 hover:underline">
              https://jobstagesetudiant.org/contact
            </Link>
            .
          </p>

          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">
            2.2 - Conditions d’accès au site par les recruteurs
          </h3>
          <p className="text-sm sm:text-base text-gray-600">
            Ont accès au site :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>
              Les recruteurs qu’ils soient particuliers, mandatés par une entreprise, représentants d’association ou
              d’institutions privées ou publiques.
            </li>
            <li>
              Les professionnels du recrutement dûment mandatés (agences d’intérim, cabinets de ressources humaines
              par exemple, etc.).
            </li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            Ils pourront déposer sur le site "Jobstagesetudiant" leurs annonces d’emploi ou de stage.
            "Jobstagesetudiant" se réserve souverainement le droit de publier ou non toute annonce proposée.
            "Jobstagesetudiant" pourra à son gré demander au recruteur de modifier, compléter ou préciser son offre
            avant publication. Néanmoins, celle-ci ne sera mise en ligne qu’après réception des modifications réalisées
            par l’annonceur sous sa responsabilité. "Jobstagesetudiant" ne sera pas tenu de motiver un éventuel refus
            de publication. Par avance, le recruteur renonce à engager quelques poursuites que ce soit contre
            "Jobstagesetudiant" pour ce motif.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Ils pourront gérer, après inscription et éventuellement souscription à une des offres commerciales sur le
            site, une ou plusieurs offres d’emploi et ce par l’intermédiaire de leur compte interne.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Tout particulier ou professionnel déposant une annonce s’engage à la supprimer dès que celle-ci n’est plus
            valable.
          </p>

          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">
            2.3 - Conditions d’accès au site par les étudiants
          </h3>
          <p className="text-sm sm:text-base text-gray-600">
            Le site est ouvert à toute personne recherchant une offre d’emploi et inscrite dans un établissement
            d’enseignement, secondaire ou supérieur. Les étudiants inscrits seront âgés d’au moins 16 ans et au plus
            de 28 ans.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Le contenu des annonces publiées, à l’exception des coordonnées du recruteur, est accessible à tous les
            visiteurs. Pour obtenir les coordonnées du recruteur, les étudiants devront remplir un formulaire
            d’inscription. Cette inscription gratuite est une condition nécessaire pour accéder à ces données.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Cependant, selon les cas, "Jobstagesetudiant" se réserve le droit de limiter temporairement l’accès aux
            coordonnées des recruteurs aux étudiants ayant souscrit à une offre commerciale.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Sous réserve de l’accord explicite de l’étudiant concerné, "Jobstagesetudiant" se réserve le droit
            d’utiliser les données concernant l’étudiant inscrit à des fins commerciales dans le respect des textes et
            lois en vigueur.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Les exigences des prestations souhaitées par les recruteurs et la qualité des candidatures des étudiants ne
            sauraient engager la responsabilité de "JSE" ou de "Jobstagesetudiant".
          </p>

          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">2.4 - Espace personnel et mot de passe</h3>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" permet :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>
              Aux étudiants, l’accès à une base de données d’offres d’emploi, de jobs, de bénévolats et de stages,
              dans tout le Cameroun.
            </li>
            <li>
              Aux recruteurs, de gérer leurs offres par l’intermédiaire d’un compte personnel protégé par un mot de
              passe.
            </li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            Chaque utilisateur est responsable du choix et de l’utilisation de son mot de passe pour l’accès à son
            espace. Il appartient à l’utilisateur de mettre en œuvre les mesures de précaution et de sécurité
            nécessaires à la protection de son mot de passe ; notamment, l’utilisateur doit impérativement préserver la
            confidentialité de son mot de passe afin d’éviter toute utilisation non autorisée par un tiers. L’utilisateur
            est informé qu’en cas de divulgation de son mot de passe à un tiers, il sera responsable de toutes les
            infractions aux présentes conditions générales d’utilisation commises par ce dernier.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            De son côté, JSE via son site "Jobstagesetudiant" s’engage à mettre tout en œuvre pour protéger la
            confidentialité des mots de passe et ne pourra être tenue pour responsable de leur utilisation frauduleuse.
          </p>

          <h3 className="text-lg sm:text-xl font-semibold text-gray-800">2.5 - Pratiques illicites</h3>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" est un outil de communication mis à la disposition du plus grand nombre et ne
            saurait cautionner toutes pratiques illicites contraires aux bonnes mœurs et à la protection des mineurs.
            JSE, via son site, a mis tout en œuvre pour que l’utilisateur ne puisse proposer :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>
              Des données contraires à l’objet du site et contraires aux diverses réglementations et lois en vigueur
              concernant l’ordre public, les bonnes mœurs, l’incitation à la haine raciale, la xénophobie...
            </li>
            <li>
              Des citations à caractère diffamatoire ou injurieux portant atteinte directement ou indirectement à la
              réputation ou à l’honneur d’autrui ou à caractère pornographique ou pédophile.
            </li>
            <li>
              Des incitations au suicide et des incitations de regroupement d’individus sous quelque forme que ce soit
              en vue de commettre un crime, un délit, ou un acte de terrorisme ou faisant l’apologie des crimes de
              guerre ou contre l’humanité.
            </li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            Dans la mesure où la loi le lui permet, JSE se réserve la possibilité de poursuivre les auteurs de pratiques
            illicites faites au mépris du respect des lois et règlements et/ou contraires à l’objet du site.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">3 - Disponibilité du service</h2>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" propose un service disponible 7 jours sur 7 et 24 heures sur 24. JSE décline
            toute responsabilité en cas de :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>Défaillance de l’hébergeur du site.</li>
            <li>
              Indisponibilité momentanée des fonctions du site résultant notamment d’opérations de maintenance, de
              mises à niveau.
            </li>
            <li>Pour toute autre raison technique ainsi qu’en cas de force majeure ou d’événement hors du contrôle de JSE.</li>
            <li>
              D’une mauvaise utilisation par l’utilisateur, celui-ci restant seul responsable des dommages causés aux
              tiers et des conséquences des réclamations ou actions qui pourraient en découler.
            </li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            A cet effet, l’utilisateur renonce à exercer tout recours contre JSE en cas de poursuites par un tiers à son
            encontre du fait d’une mauvaise utilisation du site "Jobstagesetudiant".
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">4 - Obligations du site "Jobstagesetudiant"</h2>
          <p className="text-sm sm:text-base text-gray-600">
            JSE via son site "Jobstagesetudiant" s’oblige à traiter toute information transmise par les internautes lors
            de leur inscription dans la mesure où elle rentre dans le cadre des informations nécessaires au bon
            fonctionnement du site.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Lors de l’utilisation des fonctionnalités du site, l’utilisateur pourra être amené à divulguer des données le
            concernant tels que son nom, son prénom, son adresse électronique...
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            La collecte de ces informations permettra à JSE d’adopter un mode de gestion individualisé de ses
            utilisateurs, leur offrant ainsi une meilleure exploitation des différents services du site.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Sur la base de ces informations ainsi récoltées par le biais de formulaires, les utilisateurs donnent leur
            consentement exprès à l’éventuelle constitution d’un fichier qui sera la propriété exclusive de JSE. Le site
            "Jobstagesetudiant" mettra tout en œuvre pour maximiser la visibilité de ses annonces et notamment par des
            accords avec d’autres sites.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">5 - Limitation de responsabilité</h2>
          <p className="text-sm sm:text-base text-gray-600">
            JSE ne saurait être tenue pour responsable des conséquences liées à l’utilisation du contenu ou de tout
            autre élément du site "Jobstagesetudiant".
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" a pour objectif de permettre à l’utilisateur de prendre connaissance d’un certain
            nombre d’offres d’emploi proposées soit par des particuliers soit par des professionnels. Toutefois, JSE
            n’intervient à aucun moment dans la conclusion de contrats de travail entre étudiants et professionnels
            et/ou particuliers. En conséquence, la responsabilité de JSE ne saurait être engagée directement ou
            indirectement dans le cadre des relations qui s’établissent entre étudiants et professionnels et/ou
            particuliers et l’association JSE n’est tenue à aucune obligation notamment en vue de la conclusion de
            contrats de travail.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Aussi, JSE ne pourra être tenue pour responsable des incidents qui pourraient découler de la transmission
            des données fournies par l’utilisateur via le réseau Internet. L’utilisateur est seul responsable de la
            communication de ses données personnelles.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            La responsabilité de JSE ne pourra être engagée pour perte de données, virus, bogues informatiques ou
            dommages affectant l’ordinateur de l’utilisateur.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">6 - Propriété intellectuelle</h2>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" est un domaine exploité par JSE qui en est propriétaire. La structure et le
            contenu du site sont donc sa propriété. Toute représentation et/ou reproduction et/ou exploitation partielle
            ou totale de ce nom de domaine est donc prohibée. La structure générale du site, ainsi que les bases de
            données, les textes, graphiques et images sont la propriété de JSE. Il est interdit de procéder à une
            extraction qualitativement ou quantitativement substantielle des bases de données mises en ligne sur le
            site de "Jobstagesetudiant", ou d’utiliser ces bases de données dans un cadre anormal.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Toute représentation et/ou reproduction et/ou exploitation partielle ou totale de la structure et du contenu
            du site, par quelque procédé que ce soit, sans l’autorisation expresse et préalable de JSE est interdite et
            constituerait une contrefaçon.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            JSE étant le producteur de la base de données, constituée par le site "Jobstagesetudiant" au sens des
            dispositions incluses au Code de la Propriété Intellectuelle. Sont donc interdites :
          </p>
          <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-2">
            <li>
              Toute reproduction à des fins commerciales ou non des informations ou des petites annonces présentes
              sur le site "Jobstagesetudiant".
            </li>
            <li>
              Toute copie d’informations sur des supports de toute nature permettant de reconstituer tout ou partie
              des fichiers d’origine.
            </li>
            <li>
              Toute manœuvre tendant à intégrer tout ou partie du contenu de "Jobstagesetudiant" dans un site tiers,
              à des fins commerciales ou autres sans l’accord exprès de l’éditeur "JSE".
            </li>
          </ul>
          <p className="text-sm sm:text-base text-gray-600">
            Toute utilisation ou extraction par tout moyen du contenu de la base non expressément autorisée engage la
            responsabilité civile et/ou pénale de son auteur.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">7 - Liens vers d’autres sites</h2>
          <p className="text-sm sm:text-base text-gray-600">
            Le site "Jobstagesetudiant" propose différents liens vers d’autres sites qui peuvent intéresser ses
            visiteurs. En aucun cas le site "Jobstagesetudiant" ne peut garantir la fiabilité des informations déposées
            sur ces sites et leurs mises à jour, la qualité des offres ainsi que leur disponibilité.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            La mise en place de liens hypertextes d’un site tiers vers "Jobstagesetudiant" nécessite l’accord préalable
            de JSE.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">8 - Cookies</h2>
          <p className="text-sm sm:text-base text-gray-600">
            Un ou plusieurs "cookies" peuvent être envoyés à partir du site "Jobstagesetudiant" et placés sur le disque
            dur des ordinateurs connectés au dit site. Ces "cookies" ont pour objet d’enregistrer les informations
            saisies en ligne par les utilisateurs du site, et notamment celles relatives aux mots de passe, afin de
            préserver au mieux la sécurité des informations transmises.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            La durée de conservation des informations collectées grâce aux "cookies" est de la durée de connexion de
            l’utilisateur.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Tout utilisateur pourra s’opposer à l’enregistrement de "cookies" en modifiant les options du logiciel de
            navigation de son ordinateur. Néanmoins, dans une telle hypothèse, l’accès à certains services de
            "Jobstagesetudiant" pourra s’en trouver altéré, voire impossible.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4 mb-8">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">9 - Conditions financières</h2>
          <p className="text-sm sm:text-base text-gray-600">
            "Jobstagesetudiant" se réserve le droit de rendre payant ou non certains de ses services qu’il s’agisse de
            l’inscription au site, de la consultation des offres en exclusivité temporaire, de la publication des offres
            de stages, de jobs, de bénévolats, d’emploi ou de leur présentation ; de la participation aux conférences,
            au visite et tourisme, de la recherche des sujets de mémoires et des encadreurs. Les tarifs des services
            payants seront mentionnés avant toute consultation d’informations et peuvent être consultés avant la
            souscription.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Les règlements effectués seront sécurisés par une solution de paiement en ligne.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Tout paiement effectué sur le site est considéré comme définitif, sans possibilité de remboursement si la
            prestation proposée par "Jobstagesetudiant" a été fournie.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            "Jobstagesetudiant" se réserve le droit de procéder à des gestes commerciaux (rabais, remise, voire
            remboursements partiels) à la discrétion de "Jobstagesetudiant".
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Les étudiants inscrits comme les recruteurs renoncent par avance à tout recours fondé sur une différence de
            traitement liée à des conditions en vigueur antérieurement.
          </p>
          <p className="text-sm sm:text-base text-gray-600">
            Les annonces sont visibles en ligne sur le site "Jobstagesetudiant" et "Jobstagesetudiant" se réserve le
            droit de publier éventuellement les annonces sur tout autre site ou média de son choix.
          </p>
        </motion.section>

        <motion.section variants={sectionVariants} className="space-y-4">
          <h2 className="text-xl sm:text-2xl font-semibold text-gray-800">10 - Droit applicable</h2>
          <p className="text-sm sm:text-base text-gray-600">
            L’intégralité des dispositions des présentes conditions d’utilisation est régie par le droit camerounais. Le
            tribunal compétent en cas de litige sera le tribunal de Douala.
          </p>
        </motion.section>

        <motion.div variants={sectionVariants} className="mt-8 text-center">
          <Link href="/auth/signup" className="text-blue-500 hover:underline text-sm sm:text-base">
            Retour à l’inscription
          </Link>
        </motion.div>
      </motion.div>
    </section>
  );
}