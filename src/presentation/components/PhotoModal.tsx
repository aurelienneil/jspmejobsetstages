"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FaUpload, FaTrash, FaEye, FaSpinner, FaCheckCircle, FaTimes } from "react-icons/fa";
import { useState, useCallback, useRef, useEffect } from "react";
import Cropper, { Area } from "react-easy-crop";
import { getCroppedImg } from "@/domain/utilities/getCroppedImg";

interface PhotoModalProps {
  type: "profile" | "cover";
  user: any;
  uploadPhoto: (file: File, field: "profilePictureUrl" | "coverPhotoUrl") => Promise<string | null>;
  deletePhoto: (url: string, field: "profilePictureUrl" | "coverPhotoUrl") => Promise<boolean>;
  onClose: () => void;
  defaultphoto: string;
}

export const PhotoModal: React.FC<PhotoModalProps> = ({
  type,
  user,
  uploadPhoto,
  deletePhoto,
  onClose,
  defaultphoto,
}) => {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);
  const [snackbar, setSnackbar] = useState(false);

  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  const field: "profilePictureUrl" | "coverPhotoUrl" =
    type === "profile" ? "profilePictureUrl" : "coverPhotoUrl";

  // ✅ URL actuelle (photo de l'utilisateur ou photo par défaut)
  const [currentPhotoUrl, setCurrentPhotoUrl] = useState<string>(
    user[field] || defaultphoto
  );

  // ✅ Si le `user` change (ex: rechargement parent)
  useEffect(() => {
    setCurrentPhotoUrl(user[field] || defaultphoto);
  }, [user, field, defaultphoto]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(URL.createObjectURL(file));
  };

  const onCropComplete = useCallback((_: any, croppedPixels: Area) => {
    setCroppedAreaPixels(croppedPixels);
  }, []);

  const handleCropSave = async () => {
    if (!selectedFile || !croppedAreaPixels) return;
    setLoading(true);

    const croppedBlob = await getCroppedImg(selectedFile, croppedAreaPixels);
    const croppedFile = new File([croppedBlob], "cropped_image.jpg", { type: "image/jpeg" });

    await handleUpload(croppedFile);
    setSelectedFile(null);
  };

  const handleUpload = async (file: File) => {
    setProgress(0);
    const simulate = setInterval(() => setProgress((p) => (p! < 100 ? p! + 10 : 100)), 150);

    try {
      const newUrl = await uploadPhoto(file, field);
      clearInterval(simulate);
      setProgress(100);
      setSuccess(true);
      setSnackbar(true);

      // ✅ Mise à jour immédiate de la photo dans le modal
      if (newUrl) setCurrentPhotoUrl(newUrl);

      setTimeout(() => setSnackbar(false), 2500);
    } finally {
      setTimeout(() => {
        setLoading(false);
        setSuccess(false);
        setProgress(null);
      }, 1000);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    const deleted = await deletePhoto(currentPhotoUrl, field);
    if (deleted) setCurrentPhotoUrl(defaultphoto); // ✅ Reset sur la photo par défaut
    setSnackbar(true);
    setTimeout(() => setSnackbar(false), 2500);
    setLoading(false);
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/70 backdrop-blur-xl flex items-center justify-center z-50 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0.9 }}
        >
          {/* Zone d’image */}
          <div className="w-full aspect-square relative overflow-hidden">
            {!selectedFile ? (
              <img
                src={currentPhotoUrl}
                alt="aperçu"
                className="w-full h-full object-cover transition-all duration-500"
              />
            ) : (
              <>
                <Cropper
                  image={selectedFile}
                  crop={crop}
                  onCropChange={setCrop}
                  zoom={zoom}
                  onZoomChange={setZoom}
                  aspect={type === "profile" ? 1 / 1 : 16 / 9}
                  cropShape={type === "profile" ? "round" : "rect"}
                  onCropComplete={onCropComplete}
                  showGrid={false}
                  restrictPosition={false}
                  style={{
                    containerStyle: {
                      backgroundColor: "rgba(0,0,0,0.6)",
                      touchAction: "none",
                    },
                  }}
                />

                {/* ✅ Valider */}
                <motion.button
                  onClick={handleCropSave}
                  className="absolute top-3 right-3 bg-green-500 hover:bg-green-600 text-white p-3 rounded-full shadow-lg"
                  whileTap={{ scale: 0.9 }}
                >
                  <FaCheckCircle size={20} />
                </motion.button>

                {/* ❌ Annuler */}
                <motion.button
                  onClick={() => setSelectedFile(null)}
                  className="absolute top-3 left-3 bg-gray-700 hover:bg-gray-800 text-white p-3 rounded-full shadow-lg"
                  whileTap={{ scale: 0.9 }}
                >
                  <FaTimes size={18} />
                </motion.button>

                {/* 🔍 Zoom */}
                <div className="absolute bottom-5 left-0 right-0 flex justify-center">
                  <input
                    type="range"
                    min={1}
                    max={3}
                    step={0.1}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-3/4 accent-white"
                  />
                </div>
              </>
            )}
          </div>

          {/* Actions */}
          {!selectedFile && (
            <div className="p-5 space-y-3 bg-white/20 backdrop-blur-xl border-t border-white/20">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />

              <button
                onClick={handleFileSelect}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg font-medium hover:opacity-90 transition"
              >
                <FaUpload /> Modifier
              </button>

              {user[field] && (
                <button
                  onClick={handleDelete}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-red-500 to-pink-600 text-white rounded-lg font-medium hover:opacity-90 transition"
                >
                  <FaTrash /> Supprimer
                </button>
              )}

              <a
                href={currentPhotoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-800 text-white rounded-lg font-medium"
              >
                <FaEye /> Voir
              </a>

              <button
                onClick={onClose}
                className="w-full flex items-center justify-center px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-800 rounded-lg font-medium"
              >
                Fermer
              </button>
            </div>
          )}
        </motion.div>

        {/* Chargement */}
        {loading && (
          <motion.div
            className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center text-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {!success ? (
              <>
                <FaSpinner className="animate-spin text-4xl mb-4" />
                {progress !== null && <p>Chargement... {progress}%</p>}
              </>
            ) : (
              <FaCheckCircle className="text-green-400 text-5xl mb-2" />
            )}
          </motion.div>
        )}

        {/* Snackbar */}
        {snackbar && (
          <motion.div
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg text-sm font-medium"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
          >
            Mise à jour réussie
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
