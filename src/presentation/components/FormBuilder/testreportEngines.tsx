// @ts-nocheck

'use client';

import React from "react";
import { ReportEngine } from "@/presentation/components/FormBuilder/reportEngine";

export default function TestEnginePage() {

  const sections = [
    {
      id: "sec1",
      title: "Section 1",
      questions: [
        { id: "q-age", questionNumber: 1, label: "Âge" },
        { id: "q-salaire", questionNumber: 2, label: "Salaire" }
      ]
    }
  ];

  const answers = {
    Q1: 25,
    Q2: 150000
  };

  const reportConfig = {
    variables: [
      {
        id: "v1",
        name: "agePlusSalaire",
        type: "calculated",
        value: "${Q1} + ${Q2}"
      },
      {
        id: "v2",
        name: "imc",
        type: "calculated",
        value: "(${Q1}+${Q2})"
      },
      {
        id: "v3",
        name: "moyenneSection1",
        type: "function",
        value: "${section1}j"
      }
    ],
    displayedData: [
      {
        id: "d1",
        name: "IMC",
        reference: "imc",
        displayConfig: { format: "shortText" }
      },
      {
        id: "d2",
        name: "Moyenne Section 1",
        reference: "moyenneSection1",
        displayConfig: { format: "shortText" }
      }
    ]
  };

  const result = ReportEngine(sections, reportConfig, answers);

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">Test ReportEngine</h1>

      <pre className="bg-gray-900 text-green-400 p-4 rounded mt-4">
        {JSON.stringify(result, null, 2)}
      </pre>
    </div>
  );
}
