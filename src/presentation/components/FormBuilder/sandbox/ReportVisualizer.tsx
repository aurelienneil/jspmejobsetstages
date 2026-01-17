// @ts-nocheck
'use client';

import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell, LineChart, Line, ResponsiveContainer
} from 'recharts';
import { ReportConfig } from '../types';
import { BarChart2, PieChart as PieChartIcon, LineChart as LineChartIcon, List, Activity } from 'lucide-react';

/**
 * ReportVisualizer
 * - Visualisation 2D/3D des résultats calculés par SandboxRunner
 * - Supporte bar, pie, line, table, résumé et gauges
 */

interface ReportVisualizerProps {
  variables: Record<string, any>;
  displayedData: Record<string, any>;
  reportConfig?: ReportConfig;
  events?: { name: string; payload?: any }[];
}

const COLORS = ['#0284c7', '#22c55e', '#facc15', '#f97316', '#ef4444', '#8b5cf6'];

export default function ReportVisualizer({
  variables,
  displayedData,
  reportConfig,
  events = []
}: ReportVisualizerProps) {

  // Création des datasets à partir des variables ou displayedData
  const dataset = useMemo(() => {
    const data = Object.entries(displayedData).map(([k, v], i) => ({
      name: k,
      value: typeof v === 'number' ? v : Number(v) || 0
    }));
    if (data.length === 0) {
      return Object.entries(variables).map(([k, v]) => ({
        name: k,
        value: typeof v === 'number' ? v : Number(v) || 0
      }));
    }
    return data;
  }, [displayedData, variables]);

  const displayType = reportConfig?.displayOptions?.chartType || 'bar';

  return (
    <motion.div
      className="p-6 bg-white rounded-2xl shadow-lg space-y-6 border border-gray-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <div className="flex justify-between items-center border-b pb-3">
        <h3 className="text-xl font-semibold text-gray-800 flex items-center gap-2">
          {displayType === 'bar' && <BarChart2 className="w-5 h-5 text-blue-600" />}
          {displayType === 'pie' && <PieChartIcon className="w-5 h-5 text-pink-600" />}
          {displayType === 'line' && <LineChartIcon className="w-5 h-5 text-green-600" />}
          {displayType === 'summary' && <List className="w-5 h-5 text-gray-600" />}
          {displayType === 'activity' && <Activity className="w-5 h-5 text-orange-600" />}
          Rapport visuel
        </h3>
        <span className="text-sm text-gray-500">{dataset.length} variables affichées</span>
      </div>

      {/* --- Visualisation principale --- */}
      <div className="h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {displayType === 'bar' && (
            <BarChart data={dataset}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#0284c7" radius={6} animationDuration={900} />
            </BarChart>
          )}

          {displayType === 'pie' && (
            <PieChart>
              <Pie
                data={dataset}
                dataKey="value"
                nameKey="name"
                outerRadius={120}
                label
              >
                {dataset.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          )}

          {displayType === 'line' && (
            <LineChart data={dataset}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke="#22c55e" strokeWidth={3} dot />
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* --- Résumé textuel --- */}
      <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 space-y-2">
        <h4 className="font-semibold text-gray-700">Résumé des valeurs</h4>
        {Object.entries(variables).map(([k, v]) => (
          <div key={k} className="flex justify-between text-sm">
            <span className="font-medium">{k}</span>
            <span className="text-gray-600">{String(v)}</span>
          </div>
        ))}
      </div>

      {/* --- Journal des événements --- */}
      {events.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-2">
          <h4 className="font-semibold text-amber-800 text-sm">Événements déclenchés</h4>
          {events.map((ev, i) => (
            <div key={i} className="text-xs text-amber-700">
              ➤ <b>{ev.name}</b> {ev.payload ? JSON.stringify(ev.payload) : ''}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
