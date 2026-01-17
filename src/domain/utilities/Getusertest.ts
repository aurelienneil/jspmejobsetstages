export async function getUserTests() {
  try {
    const res = await fetch(`/api/users/test`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    if (!res.ok) {
      // Gestion des statuts spécifiques
      if (res.status === 401) throw new Error("Non authentifié");
      if (res.status === 403) throw new Error("Accès non autorisé");
      throw new Error("Impossible de récupérer les tests (code " + res.status + ")");
    }

    const data = await res.json();
    return data.tests || [];
  } catch (error) {
    console.error("getUserTests error:", error);
    return [];
  }
}
