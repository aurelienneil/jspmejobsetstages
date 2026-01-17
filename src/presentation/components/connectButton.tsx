"use client";

import { useState } from "react";

interface ConnectButtonProps {
  recipientId: string; // ID de l'utilisateur à connecter
}

export default function ConnectButton({ recipientId }: ConnectButtonProps) {
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleConnect = async () => {
    setStatus("loading");
    setErrorMessage("");

    try {
      const res = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.error || "Erreur lors de l'envoi de la demande");
        setStatus("error");
        return;
      }

      setStatus("sent");
    } catch (err) {
      console.error(err);
      setErrorMessage("Erreur réseau");
      setStatus("error");
    }
  };

  return (
    <div>
      <button
        onClick={handleConnect}
        disabled={status === "loading" || status === "sent"}
        className={`px-4 py-2 rounded-xl mr-20 text-white font-semibold ${
          status === "sent"
            ? "bg-green-500 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        {status === "idle" && "ajouter"}
        {status === "loading" && "Envoi..."}
        {status === "sent" && "Demande envoyée"}
        {status === "error" && "Réessayer"}
      </button>
     
    </div>
  );
}
