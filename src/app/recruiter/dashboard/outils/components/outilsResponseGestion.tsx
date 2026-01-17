"use client";

import { useState } from "react";
import OutilResponsesList from "./OutilResponsesList";
import OutilResponsesAnalytics from "./OutilResponsesAnalytics";
interface OutilResponsesTabProps {
  outilId: string;
}

export default function OutilResponsesTabs({ outilId }:OutilResponsesTabProps) {
  const [tab, setTab] = useState<"list" | "analytics">("list");
  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="flex gap-4 border-b pb-2">
        <button
          className={`px-4 py-2 ${
            tab === "list" ? "border-b-2 border-blue-600 font-semibold" : ""
          }`}
          onClick={() => setTab("list")}
        >
          Soumissions
        </button>

        <button
          className={`px-4 py-2 ${
            tab === "analytics" ? "border-b-2 border-blue-600 font-semibold" : ""
          }`}
          onClick={() => setTab("analytics")}
        >
          Analyse
        </button>
      </div>

      {/* Contenu */}
      {tab === "list" && <OutilResponsesList outilId={outilId} />}
      {tab === "analytics" && <OutilResponsesAnalytics outilId={outilId} />}
    </div>
  );
}
