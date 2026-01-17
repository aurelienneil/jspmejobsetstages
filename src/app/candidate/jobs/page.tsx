'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getMockJobs } from '@/domain/mocks/mockjobs';
import JobCard from '@/presentation/components/JobCard';
import { Job } from '@/domain/entities/Job';
import { JOB_TYPES, CITIES, NEIGHBORHOODS, SALARY_TYPES, DURATIONS, REMOTE_OPTIONS } from '@/domain/constants/filters';
import { auth } from '@/infrastructure/firebase/config';

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [filteredJobs, setFilteredJobs] = useState<Job[]>([]);
  const [filters, setFilters] = useState({
    search: '',
    city: '',
    neighborhood: '',
    jobType: '',
    salaryType: 'all',
    salaryMin: '',
    salaryMax: '',
    duration: 'all',
    remote: 'all',
  });
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false); // Barre latérale visible par défaut
  const [loading, setLoading] = useState(true);
  const isAuthenticated = !!auth.currentUser;
  const searchRef = useRef<HTMLInputElement>(null);

  // Fetch initial des jobs mockés (actifs seulement)
  useEffect(() => {
    const fetchJobs = async () => {
      setLoading(true);
      try {
        const allJobs = (await getMockJobs()).filter((job) => job.status === 'active');
        setJobs(allJobs);
        setFilteredJobs(allJobs);
      } catch (err) {
        console.error('Erreur lors du fetch des jobs:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchJobs();
  }, []);

  // Filtrage et suggestions en temps réel
  useEffect(() => {
    const applyFilters = () => {
      const filtered = jobs.filter((job) => {
        if (filters.search && !job.title?.toLowerCase().includes(filters.search.toLowerCase()) && !job.description?.toLowerCase().includes(filters.search.toLowerCase())) {
          return false;
        }
        if (filters.city && job.location?.city !== filters.city) return false;
        if (filters.neighborhood && job.location?.neighborhood !== filters.neighborhood) return false;
        if (filters.jobType && job.jobType !== filters.jobType) return false;
        if (filters.salaryType !== 'all') {
          if (filters.salaryType === 'none' && job.salary !== null) return false;
          if (filters.salaryType !== 'none' && job.salaryType !== filters.salaryType) return false;
        }
        if (filters.salaryMin && job.salary && job.salary < parseFloat(filters.salaryMin)) return false;
        if (filters.salaryMax && job.salary && job.salary > parseFloat(filters.salaryMax)) return false;
        if (filters.duration !== 'all') {
          if (filters.duration === 'short' && (!job.duration || !job.duration.includes('mois') || parseInt(job.duration) > 3)) return false;
          if (filters.duration === 'medium' && (!job.duration || !job.duration.includes('3-6'))) return false;
          if (filters.duration === 'long' && (!job.duration || !job.duration.includes('>6'))) return false;
        }
        if (filters.remote !== 'all' && job.location?.remote !== (filters.remote === 'remote')) return false;
        return true;
      });
      setFilteredJobs(filtered);

      // Suggestions basées sur les titres
      if (filters.search) {
        const uniqueTitles = [...new Set(jobs.map((job) => job.title?.toLowerCase()))];
        const matchingSuggestions = uniqueTitles
          .filter((title) => title?.includes(filters.search.toLowerCase()))
          .slice(0, 5); // Limite à 5 suggestions
        setSuggestions(matchingSuggestions as any);
      } else {
        setSuggestions([]);
      }
    };

    applyFilters();
  }, [filters, jobs]);

  const updateFilter = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      city: '',
      neighborhood: '',
      jobType: '',
      salaryType: 'all',
      salaryMin: '',
      salaryMax: '',
      duration: 'all',
      remote: 'all',
    });
    setShowFilters(false);
    setSuggestions([]);
  };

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

  return (
    <section className="min-h-screen w-full bg-gray-50">
      {/* Barre de recherche en haut */}
      <div className="bg-white  sticky top-0 z-20 p-4">
        <div className="container mx-auto relative">
          <input
            ref={searchRef}
            type="text"
            placeholder="Rechercher par titre ou description..."
            value={filters.search}
            onChange={(e) => updateFilter('search', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
          />
          {/* Suggestions */}
          <AnimatePresence>
            {suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="absolute top-full left-0 w-full bg-white border border-gray-300 rounded-md shadow-lg mt-1 z-10"
              >
                {suggestions.map((suggestion, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ backgroundColor: '#F3F4F6' }}
                    className="px-4 py-2 cursor-pointer"
                    onClick={() => {
                      updateFilter('search', suggestion);
                      setSuggestions([]);
                      searchRef.current?.focus();
                    }}
                  >
                    {suggestion}
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row gap-6">
        <AnimatePresence>
          {showFilters && (
            <motion.aside
              initial={{ x: -300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -300, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="md:w-1/4 bg-white shadow-md p-4 rounded-md md:sticky md:top-24"
            >
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Filtres</h2>
                <button
                  onClick={() => setShowFilters(false)}
                  className="text-gray-600 hover:text-gray-800 md:hidden"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Type de job</label>
                  <select
                    value={filters.jobType}
                    onChange={(e) => updateFilter('jobType', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Tous les types</option>
                    {JOB_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Ville</label>
                  <select
                    value={filters.city}
                    onChange={(e) => {
                      updateFilter('city', e.target.value);
                      updateFilter('neighborhood', '');
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Toutes les villes</option>
                    {CITIES.map((city) => (
                      <option key={city.value} value={city.value}>
                        {city.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Quartier</label>
                  <select
                    value={filters.neighborhood}
                    onChange={(e) => updateFilter('neighborhood', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Tous les quartiers</option>
                    {filters.city && NEIGHBORHOODS[filters.city as keyof typeof NEIGHBORHOODS]?.map((neigh) => (
                      <option key={neigh.value} value={neigh.value}>
                        {neigh.label}
                      </option>
                    )) || []}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Rémunération</label>
                  <select
                    value={filters.salaryType}
                    onChange={(e) => updateFilter('salaryType', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {SALARY_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Salaire min (FCFA)</label>
                  <input
                    type="number"
                    value={filters.salaryMin}
                    onChange={(e) => updateFilter('salaryMin', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Salaire max (FCFA)</label>
                  <input
                    type="number"
                    value={filters.salaryMax}
                    onChange={(e) => updateFilter('salaryMax', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Durée</label>
                  <select
                    value={filters.duration}
                    onChange={(e) => updateFilter('duration', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {DURATIONS.map((dur) => (
                      <option key={dur.value} value={dur.value}>
                        {dur.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Télétravail</label>
                  <select
                    value={filters.remote}
                    onChange={(e) => updateFilter('remote', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                  >
                    {REMOTE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <motion.button
                  onClick={clearFilters}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="w-full px-4 py-2 bg-gray-500 text-white rounded-md hover:bg-gray-600"
                >
                  Effacer les filtres
                </motion.button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
        {/* Barre latérale filtres */}

        {/* Grille des jobs */}
        <div className="flex-1">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold text-gray-800">Offres d'emploi</h1>
            <div className="flex gap-4 items-center">
              <motion.button
                onClick={() => setShowFilters(!showFilters)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                {showFilters ? 'Masquer les filtres' : 'Afficher les filtres'}
              </motion.button>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                className="text-gray-600"
              >
                {filteredJobs.length} offre(s) trouvée(s)
              </motion.p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredJobs.map((job, index) => (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
                >
                  <JobCard job={job} />
                </motion.div>
              ))}
            </AnimatePresence>
            {filteredJobs.length === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="col-span-full text-center py-12"
              >
                <p className="text-gray-500 text-lg">Aucune offre trouvée. Essayez d'ajuster vos filtres.</p>
              </motion.div>
            )}
          </div>
          
        </div>
      </div>
    </section>
  );
}