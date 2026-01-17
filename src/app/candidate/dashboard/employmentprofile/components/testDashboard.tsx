"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import IntelligenceTest from "@/presentation/components/intelligenceTest";
import Button from "@/presentation/components/Button";
import { getUserTests } from "@/domain/utilities/Getusertest";
import { useSuggestedJobs } from "@/domain/utilities/usesuggestedJobs";
import { useSession } from "next-auth/react";
import Image from "next/image";

export default function TestDashboard() {
  const [step, setStep] = useState<"choosePerson" | "showTest" | "finished">("choosePerson");
  const [forSelf, setForSelf] = useState<boolean | null>(null);
  const [hasPreviousTest, setHasPreviousTest] = useState(false);
  const [lastTestScores, setLastTestScores] = useState<any>(null);
  const [loadingTests, setLoadingTests] = useState(true);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [suggestedJobs, setSuggestedJobs] = useState<any[]>([]);
  const { data: session } = useSession();

  const { loading: jobsLoading, error: jobsError, jobs } = useSuggestedJobs();

  useEffect(() => {
    const fetchData = async () => {
      setLoadingTests(true);
      try {
        const tests = await getUserTests();
        if (tests.length > 0) {
          setHasPreviousTest(true);
          setLastTestScores(tests[tests.length - 1].scores);
        }
      } catch (err) {
        console.error("Erreur récupération tests :", err);
      } finally {
        setLoadingTests(false);
      }

      setLoadingJobs(true);
      try {
        if (jobs && jobs.length > 0) {
          setSuggestedJobs(jobs);
        }
      } catch (err) {
        console.error("Erreur récupération suggestions :", err);
      } finally {
        setLoadingJobs(false);
      }
    };

    fetchData();
  }, [jobs]);

  const startTest = (isForSelf: boolean) => {
    setForSelf(isForSelf);
    setStep("showTest");
  };

  const handleTestFinished = () => {
    setStep("finished");
    setHasPreviousTest(true);
  };

  const exitTest = () => {
    setStep("choosePerson");
    setForSelf(null);
  };

  const viewTests = () => {
    setStep("finished");
  };

  const Loader = () => (
    <div className="p-6 text-center text-gray-500">Chargement...</div>
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="sm:max-w-xl max-w-100 mx-auto bg-white rounded-lg p-4 sm:p-6 lg:p-8"
    >
      {/* Étape Choix */}
      {step === "choosePerson" && (
        <>
          <h2 className="text-2xl sm:text-3xl font-semibold mb-4 text-center sm:text-left">
            Test d’intelligences multiples
          </h2>
          <p className="text-gray-600 mb-6 text-center sm:text-left">
            Découvrez vos intelligences dominantes grâce à ce questionnaire.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <button
              onClick={() => startTest(true)}
              className="w-full sm:w-auto px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500"
            >
              Pour moi
            </button>
            <button
              onClick={() => startTest(false)}
              className="w-full sm:w-auto px-6 py-3 bg-gray-300 text-black rounded-lg hover:bg-gray-200"
            >
              Pour quelqu’un d’autre
            </button>
          </div>

          {loadingTests ? <Loader /> : hasPreviousTest && (
            <div className="mt-6 text-center sm:text-left">
              <h3 className="text-lg font-semibold mb-2">Vous avez déjà passé un test</h3>
              <button  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500" onClick={viewTests}>Voir mes tests</button>
            </div>
          )}

          {loadingJobs ? <Loader /> : suggestedJobs.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-semibold mb-2">Quels métiers vous correspondraient :</h3>
              <div className="flex overflow-x-auto gap-4 py-2">
                {suggestedJobs.map((job, idx) => (
                  <div
                    key={idx}
                    className="min-w-[160px] sm:min-w-[100px] bg-gray-100 rounded-lg shadow p-4 flex-shrink-0"
                  >
                    {job.image ? (
                      <img
                        src={job.image}
                        alt={job.title}
                        className="w-full h-24 sm:h-32 object-cover rounded-md mb-2"
                      />
                    ) : (
                      <div className="w-full h-24 sm:h-32 bg-gray-300 rounded-md mb-2 flex items-center justify-center text-gray-600">
                        Pas d'image
                      </div>
                    )}
                    <h4 className="font-semibold text-sm sm:text-base">{job.title}</h4>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Étape Test */}
      {step === "showTest" && forSelf !== null && (
        <>
          <div className="flex flex-col sm:flex-row justify-between mb-4 gap-2">
            <h2 className="text-xl font-semibold">Test en cours</h2>
            <button
              onClick={exitTest}
              className="py-2 px-4 bg-red-500 text-white rounded hover:bg-red-400 w-full sm:w-auto"
            >
              Quitter le test
            </button>
          </div>
          <IntelligenceTest forSelf={forSelf} onFinish={handleTestFinished} />
        </>
      )}

      {/* Étape Terminé */}
      {step === "finished" && (
        <div className="text-center sm:text-left">
          <h2 className="text-2xl font-bold mb-4">Merci d’avoir passé le test !</h2>
          <p className="mb-6 text-gray-600">Vous pouvez consulter vos résultats ou passer un nouveau test.</p>

          <div className="flex flex-col sm:flex-row justify-center sm:justify-start gap-4 mb-6">
            <button  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500" onClick={()=>viewTests()}>Voir mes tests</button>
            <Button href="/" variant="secondary">Passer un nouveau test</Button>
          </div>

          {loadingJobs ? <Loader /> : suggestedJobs.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-2">Quels métiers vous correspondraient :</h3>
              <div className="flex overflow-x-auto gap-4 py-2">
                {suggestedJobs.map((job, idx) => (
                  <div
                    key={idx}
                    className="min-w-[160px] sm:min-w-[100px] bg-gray-100 rounded-lg shadow p-4 flex-shrink-0"
                  >
                    {job.imageUrl ? (
                      <Image
                        src={job.imageUrl}
                        alt={job.title}
                        width={200}
                        height={120}
                        className="rounded-md object-cover mb-2"
                      />
                    ) : (
                      <div className="w-full h-24 sm:h-32 bg-gray-300 rounded-md mb-2 flex items-center justify-center text-gray-600">
                        Pas d'image
                      </div>
                    )}
                    <h4 className="font-semibold text-sm sm:text-base">{job.title}</h4>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
