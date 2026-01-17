"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getDoc, doc } from "firebase/firestore";   
import toast from "react-hot-toast";
import { db } from "@/infrastructure/firebase/config";
import Loader from "@/presentation/components/FormBuilder/form/loader";
import OutilDashboard from "../components/OutilDashboard";

export default function OutilPage() {
    const { id } = useParams();
    const [outil, setOutil] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!id) return;

        const load = async () => {
            try {
                const ref = doc(db, "outils", id.toString());
                const snap = await getDoc(ref);

                if (!snap.exists()) {
                    toast.error("Outil introuvable.");
                } else {
                    setOutil(snap.data() as any);
                }

            } catch (err) {
                console.error(err);
                toast.error("Impossible de charger l’outil.");
            }
            setLoading(false);
        };

        load();
    }, [id]);

    if (loading) return <Loader/>;

    return (
        <div>
            <OutilDashboard outil={outil}></OutilDashboard>
        </div>
    );
}
