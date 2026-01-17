import { useState } from 'react';
import { motion } from 'framer-motion';
import { addDoc, collection } from 'firebase/firestore';
import { auth, db } from '@/infrastructure/firebase/config';
import { FaPlus, FaTag, FaUser } from 'react-icons/fa';

interface PostManagerProps {
  userId: string;
}

const PostManager = ({ userId }: PostManagerProps) => {
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [mentions, setMentions] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [tagInput, setTagInput] = useState('');
  const [mentionInput, setMentionInput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleAddTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const handleAddMention = () => {
    if (mentionInput.trim() && !mentions.includes(mentionInput.trim())) {
      setMentions([...mentions, mentionInput.trim()]);
      setMentionInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError('Le contenu du post est requis.');
      return;
    }

    try {
      const newPost = {
        content,
        userId,
        date: new Date(),
        tags,
        mentions,
        visibility,
        likes: [],
        comments: [],
        shares: [],
        isReported: false,
        isDeleted: false,
        followers: [],
      };

      await addDoc(collection(db, 'posts'), newPost);
      setContent('');
      setTags([]);
      setMentions([]);
      setVisibility('public');
      setError(null);
    } catch (err) {
      console.error('[PostManager] Erreur:', err);
      setError('Erreur lors de la création du post.');
    }
  };

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white rounded-md shadow-lg p-6 mb-6"
    >
      <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2 mb-4">
        <FaPlus /> Créer un post
      </h3>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Écrivez votre post ici..."
        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 mb-4"
        rows={4}
      />
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Tags</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            placeholder="Ajouter un tag"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
          <button
            type="button"
            onClick={handleAddTag}
            className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            <FaTag />
          </button>
        </div>
        {tags.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {tags.map((tag, index) => (
              <span key={index} className="px-2 py-1 bg-gray-200 rounded-full text-xs text-gray-700">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Mentions</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={mentionInput}
            onChange={(e) => setMentionInput(e.target.value)}
            placeholder="Mentionner une personne ou entreprise"
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
          <button
            type="button"
            onClick={handleAddMention}
            className="px-3 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
          >
            <FaUser />
          </button>
        </div>
        {mentions.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {mentions.map((mention, index) => (
              <span key={index} className="px-2 py-1 bg-blue-100 rounded-full text-xs text-blue-700">
                @{mention}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Visibilité</label>
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="public">Publique</option>
          <option value="private">Privée</option>
        </select>
      </div>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
      <button
        type="submit"
        className="inline-block px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
      >
        Publier
      </button>
    </motion.form>
  );
};

export default PostManager;