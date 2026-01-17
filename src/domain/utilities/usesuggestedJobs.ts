// domain/utilities/useSuggestedJobs.ts
import { useState, useEffect } from "react";

export interface JobSuggestion {
  title: string;
  requiredIntelligence: Record<string, number>;
  imageUrl?: string;
}

export function useSuggestedJobs() {
  const [jobs, setJobs] = useState<JobSuggestion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSuggestedJobs = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch("/api/suggestion/metiers/getsuggested");

        if (!res.ok) {
          throw new Error(`Impossible de récupérer les métiers suggérés (${res.status})`);
        }

        const data = await res.json();
        setJobs(data.jobs || []);
      } catch (err: unknown) {
        const e = err as Error;
        console.error("useSuggestedJobs error:", e);
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchSuggestedJobs();
  }, []);

  return { jobs, loading, error };
}
