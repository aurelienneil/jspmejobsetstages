"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Job, JobType } from "@/domain/entities/Job";
import {
  FaMapMarkerAlt,
  FaMoneyBillWave,
  FaBriefcase,
  FaBuilding,
  FaClock,
  FaGlobe,
} from "react-icons/fa";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

interface JobCardProps {
  job?: Job | null;
  loading?: boolean;
  className?: string;
}

/**
 * JobCard
 * - affiche toutes les informations essentielles d'une annonce
 * - préserve la compatibilité avec l'ancienne structure (salary simple)
 * - supporte salaryMin/salaryMax si présents
 * - affiche un loader skeleton quand loading=true ou job absent
 * - design moderne style LinkedIn
 */
export default function JobCard({ job = null, loading = false, className = "" }: JobCardProps) {
  // Skeleton / loader
  if (loading || !job) {
    return (
      <div
        className={`p-6 bg-white rounded-lg shadow-sm border border-gray-200 animate-pulse ${className}`}
        aria-hidden
      >
        <div className="flex items-start justify-between mb-4 gap-4">
          <div className="w-12 h-12 bg-gray-200 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4" />
            <div className="h-3 bg-gray-200 rounded w-1/3" />
          </div>
        </div>

        <div className="h-3 bg-gray-200 rounded w-1/2 mb-3" />
        <div className="h-2 bg-gray-200 rounded w-full mb-2" />
        <div className="h-2 bg-gray-200 rounded w-full mb-2" />
        <div className="mt-4 flex items-center justify-between">
          <div className="h-8 w-24 bg-gray-200 rounded" />
          <div className="h-8 w-20 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  // Helpers
  const companyText = job.companyId ? `Entreprise: ${job.companyId}` : "Particulier";
  const locationText = job.location?.remote
    ? "Télétravail"
    : [job.location?.city, job.location?.neighborhood, job.location?.country]
        .filter(Boolean)
        .join(", ") || "Lieu non défini";

  // Salary formatting: support legacy `salary` or new salaryMin/salaryMax fields
  const formatSalary = (): string => {
    // if old `salary` present (number)
    const anyJob: any = job as any;
    if (typeof anyJob.salary === "number") {
      // show unit if salaryType exists
      const unit = anyJob.salaryType ? ` / ${String(anyJob.salaryType).toLowerCase()}` : "";
      return `${anyJob.salary.toLocaleString("fr-FR")} €${unit}`;
    }

    // support salaryMin / salaryMax if present
    const min = (anyJob.salaryMin as number) || null;
    const max = (anyJob.salaryMax as number) || null;
    const sType = anyJob.salaryType ? ` ${String(anyJob.salaryType).toLowerCase()}` : "";

    if (min && max) return `${min.toLocaleString("fr-FR")} - ${max.toLocaleString("fr-FR")} €${sType}`;
    if (min && !max) return `À partir de ${min.toLocaleString("fr-FR")} €${sType}`;
    if (!min && max) return `Jusqu’à ${max.toLocaleString("fr-FR")} €${sType}`;
    // fallback for volunteer / unspecified
    const isVolunteer = anyJob.jobType === JobType.VOLUNTEER || anyJob.salary === null || (!min && !max && !anyJob.salary);
    return isVolunteer ? "Bénévolat / Non rémunéré" : "Salaire non précisé";
  };

  const postedAgo = job.postedAt
    ? formatDistanceToNow(new Date(job.postedAt), { addSuffix: true, locale: fr })
    : null;

  // Determine logo / image: prefer first image in media, otherwise recruiter profile fallback
  const logoUrl =
    job.media && job.media.length > 0 && job.media[0].type === "image"
      ? job.media[0].url
      : (job.recruiterContact && (job.recruiterContact as any).logo) || "/profils/defaut/profilman1.jpg";

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className={`p-4 md:p-6 bg-white rounded-lg shadow-sm border border-gray-200 transition-all duration-200 ${className}`}
      aria-labelledby={`job-${job.id}-title`}
    >
      {/* Header */}
      <div className="flex items-start gap-4 mb-3">
        <div
          className="w-12 h-12 rounded-full bg-cover bg-center flex-shrink-0"
          style={{ backgroundImage: `url(${logoUrl || "/profils/defaut/profilman1.jpg"})` }}
          role="img"
          aria-label={companyText}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 id={`job-${job.id}-title`} className="text-lg font-semibold text-blue-700 truncate">
                {job.title}
              </h3>
              <p className="text-sm text-gray-600 truncate mt-1">{companyText}</p>
            </div>

            <div className="text-right">
              <p className="text-xs text-gray-500">{postedAgo || "Publié récemment"}</p>
              <div className="mt-2 flex items-center gap-2 justify-end">
                {job.jobType && (
                  <span
                    className={`text-xs py-0.5 px-2 rounded-full font-medium ${
                      job.jobType === JobType.INTERN || job.jobType === JobType.INTERNSHIP
                        ? "bg-yellow-100 text-yellow-800"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {job.jobType === JobType.INTERN || job.jobType === JobType.INTERNSHIP ? "Stage" : startCase(job.jobType)}
                  </span>
                )}
                {job.location?.remote && (
                  <span className="text-xs bg-blue-50 text-blue-700 py-0.5 px-2 rounded-full">Télétravail</span>
                )}
              </div>
            </div>
          </div>

          {/* location & job meta */}
          <div className="mt-3 flex items-center gap-4 text-sm text-gray-600 flex-wrap">
            <span className="flex items-center gap-1">
              <FaMapMarkerAlt className="text-gray-500" />
              <span className="truncate">{locationText}</span>
            </span>

            <span className="flex items-center gap-1">
              <FaBriefcase className="text-gray-500" />
              <span>{startCase(job.jobType || "")}</span>
            </span>

            <span className="flex items-center gap-1">
              <FaClock className="text-gray-500" />
              <span>{job.duration || "Durée non précisée"}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Description */}
      <p className="text-gray-700 text-sm mb-4 line-clamp-3">{job.description}</p>

      {/* Salary + tags + social metrics */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 text-sm text-gray-700">
          <div className="flex items-center gap-2">
            <FaMoneyBillWave className="text-green-600" />
            <span className="font-medium">{formatSalary()}</span>
          </div>
          {job.visibility && (
            <div className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-700">{String(job.visibility)}</div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* social metrics if available */}
          {job.socialMetrics && (
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <span>{job.socialMetrics.likes ?? 0} ♥</span>
              <span>{job.socialMetrics.comments ?? 0} 💬</span>
              <span>{job.socialMetrics.bookmarks ?? 0} 🔖</span>
            </div>
          )}

          {/* CTA */}
          <Link
            href={`/jobs/${job.id}`}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition"
            aria-label={`Voir l'offre ${job.title}`}
          >
            Voir l'offre
          </Link>
        </div>
      </div>

      {/* Tags / keywords */}
      {job.tags && job.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {job.tags.slice(0, 6).map((t, i) => (
            <span key={i} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
              #{t}
            </span>
          ))}
        </div>
      )}
    </motion.article>
  );
}

/** small util to turn enum-like string to start case */
function startCase(str: string | undefined) {
  if (!str) return "";
  // replace underscores/hyphens with spaces and capitalize words
  return String(str)
    .replace(/[_-]/g, " ")
    .split(" ")
    .map((s) => (s.length > 0 ? s[0].toUpperCase() + s.slice(1).toLowerCase() : ""))
    .join(" ");
}
