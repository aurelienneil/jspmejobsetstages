'use client';

import React, { useEffect, useState } from 'react';
import { executeScript } from './engine';
import type { Section, ReportConfig } from '../types';
import { motion } from 'framer-motion';

/**
 * SandboxRunner
 * Gère l'exécution des formules et scripts définis dans le reportConfig.
 * - Évalue les variables et données à afficher
 * - Supporte les scripts custom JS complets
 * - Retourne un aperçu dynamique des résultats, logs, et events
 */

export interface SandboxRunnerProps {
  responses: Record<string, any>;
  sections: Section[];
  reportConfig: ReportConfig;
}

interface ExecutionResult {
  variables: Record<string, any>;
  displayedData: Record<string, any>;
  logs: any[];
  events: { name: string; payload?: any }[];
  duration: number;
  error?: string;
}

export default function SandboxRunner({ responses, sections, reportConfig }: SandboxRunnerProps) {
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!reportConfig) return;
    runExecution();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [responses, reportConfig]);

  const runExecution = async () => {
    setLoading(true);
    const start = performance.now();

    try {
      const variables: Record<string, any> = {};
      const displayedData: Record<string, any> = {};
      let allLogs: any[] = [];
      let allEvents: any[] = [];

      // Étape 1 — Calcul des variables définies dans le reportConfig
      if (Array.isArray((reportConfig as any).variables)) {
        for (const variable of (reportConfig as any).variables) {
          const expr = variable.value || variable.expression || '';
          const res = await executeScript(expr, { responses, sections, vars: variables });
          if (res.success) variables[variable.name] = res.returnValue;
          else variables[variable.name] = null;
          allLogs = [...allLogs, ...res.logs];
          allEvents = [...allEvents, ...res.events];
        }
      }

      // Étape 2 — Calcul des "displayedData" (résultats à afficher dans le rapport)
      if (Array.isArray((reportConfig as any).displayedData)) {
        for (const disp of (reportConfig as any).displayedData) {
          const expr = disp.reference || disp.value || '';
          const res = await executeScript(expr, {
            responses,
            sections,
            vars: variables,
          });
          displayedData[disp.name || disp.id] = res.returnValue;
          allLogs = [...allLogs, ...res.logs];
          allEvents = [...allEvents, ...res.events];
        }
      }

      // Étape 3 — Exécution d'un script complet s’il existe dans reportConfig.script
      if ((reportConfig as any).script) {
        const res = await executeScript((reportConfig as any).script, {
          responses,
          sections,
          vars: variables,
          data: displayedData,
        });
        allLogs = [...allLogs, ...res.logs];
        allEvents = [...allEvents, ...res.events];
      }

      const duration = performance.now() - start;
      setResult({ variables, displayedData, logs: allLogs, events: allEvents, duration });
    } catch (error: any) {
      setResult({
        variables: {},
        displayedData: {},
        logs: [],
        events: [],
        duration: 0,
        error: error?.message ?? String(error),
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading)
    return (
      <div className="p-6 text-center animate-pulse text-gray-500">
        Calcul en cours...
      </div>
    );

  if (!result)
    return (
      <div className="p-4 text-gray-500 text-sm">
        Aucun calcul encore effectué. Soumettez le questionnaire pour voir les résultats.
      </div>
    );

  return (
    <motion.div
      className="p-6 bg-gradient-to-br from-emerald-50 to-sky-50 rounded-2xl shadow-inner space-y-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800">🧮 Résultats dynamiques</h3>
        <div className="text-xs text-gray-500">{result.duration.toFixed(1)} ms</div>
      </div>

      {/* Variables */}
      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-600">Variables calculées</h4>
        {Object.entries(result.variables).map(([k, v]) => (
          <div key={k} className="p-2 bg-white rounded shadow text-sm flex justify-between">
            <span className="font-medium">{k}</span>
            <span>{JSON.stringify(v)}</span>
          </div>
        ))}
      </div>

      {/* Données affichées */}
      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-600">Données du rapport</h4>
        {Object.entries(result.displayedData).map(([k, v]) => (
          <div key={k} className="p-2 bg-white rounded shadow text-sm flex justify-between">
            <span className="font-medium">{k}</span>
            <span>{JSON.stringify(v)}</span>
          </div>
        ))}
      </div>

      {/* Événements */}
      {result.events.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-600">Événements déclenchés</h4>
          {result.events.map((ev, i) => (
            <div key={i} className="p-2 bg-amber-50 border border-amber-200 rounded text-xs">
              <b>{ev.name}</b> → {ev.payload ? JSON.stringify(ev.payload) : 'aucun payload'}
            </div>
          ))}
        </div>
      )}

      {/* Logs */}
      {result.logs.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-600">Logs console</h4>
          <pre className="bg-gray-900 text-gray-100 p-3 rounded text-xs max-h-64 overflow-auto">
            {result.logs.map((l, i) => `[${l.level}] ${l.args.map((a: any) => JSON.stringify(a)).join(' ')}`).join('\n')}
          </pre>
        </div>
      )}

      {result.error && (
        <div className="p-3 bg-red-100 text-red-600 rounded text-sm">
          ❌ Erreur : {result.error}
        </div>
      )}
    </motion.div>
  );
}
