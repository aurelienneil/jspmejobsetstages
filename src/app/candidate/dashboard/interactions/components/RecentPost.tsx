import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { collection, query, where, getDocs, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/infrastructure/firebase/config';
import { FaHeart, FaComment, FaShare, FaFlag, FaEdit, FaTrash, FaBell } from 'react-icons/fa';

interface Post {
  id: string;
  content: string;
  userId: string;
  date: { seconds: number };
  tags: string[];
  mentions: string[];
  visibility: 'public' | 'private';
  likes: string[];
  comments: { id: string; userId: string; content: string; date: { seconds: number } }[];
  shares: string[];
  isReported: boolean;
  isDeleted: boolean;
  followers: string[];
}

interface RecentPostsProps {
  userId: string;
}

const RecentPosts = ({ userId }: RecentPostsProps) => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [editPostId, setEditPostId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [commentInput, setCommentInput] = useState<{ [postId: string]: string }>({});
  const [showComments, setShowComments] = useState<{ [postId: string]: boolean }>({});

  // Mock data (à remplacer par Firestore)
  const mockPosts: Post[] = [
    {
      id: 'post1',
      content: 'Mon premier post sur le réseau !',
      userId,
      date: { seconds: Date.now() / 1000 },
      tags: ['emploi', 'stage'],
      mentions: ['EntrepriseA'],
      visibility: 'public',
      likes: [],
      comments: [],
      shares: [],
      isReported: false,
      isDeleted: false,
      followers: [],
    },
  ];

  useEffect(() => {
    const fetchPosts = async () => {
      setLoading(true);
      try {
        const postsQuery = query(collection(db, 'posts'), where('userId', '==', userId));
        const postsSnapshot = await getDocs(postsQuery);
        const postsData = postsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Post[];
        setPosts(postsData.length ? postsData : mockPosts);
      } catch (err) {
        console.error('[RecentPosts] Erreur:', err);
        setPosts(mockPosts);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [userId]);

  const handleLike = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      const post = posts.find((p) => p.id === postId);
      if (!post) return;

      const newLikes = post.likes.includes(userId)
        ? post.likes.filter((id) => id !== userId)
        : [...post.likes, userId];

      await updateDoc(postRef, { likes: newLikes });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, likes: newLikes } : p)));
    } catch (err) {
      console.error('[RecentPosts] Erreur lors du like:', err);
    }
  };

  const handleComment = async (postId: string) => {
    const content = commentInput[postId]?.trim();
    if (!content) return;

    try {
      const postRef = doc(db, 'posts', postId);
      const newComment = {
        id: `${Date.now()}`,
        userId,
        content,
        date: { seconds: Date.now() / 1000 },
      };

      await updateDoc(postRef, {
        comments: [...posts.find((p) => p.id === postId)!.comments, newComment],
      });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p)));
      setCommentInput({ ...commentInput, [postId]: '' });
    } catch (err) {
      console.error('[RecentPosts] Erreur lors du commentaire:', err);
    }
  };

  const handleShare = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      const post = posts.find((p) => p.id === postId);
      if (!post) return;

      const newShares = [...post.shares, userId];
      await updateDoc(postRef, { shares: newShares });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, shares: newShares } : p)));
    } catch (err) {
      console.error('[RecentPosts] Erreur lors du partage:', err);
    }
  };

  const handleReport = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, { isReported: true });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, isReported: true } : p)));
    } catch (err) {
      console.error('[RecentPosts] Erreur lors du signalement:', err);
    }
  };

  const handleEdit = async (postId: string) => {
    if (!editContent.trim()) return;

    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, { content: editContent });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, content: editContent } : p)));
      setEditPostId(null);
      setEditContent('');
    } catch (err) {
      console.error('[RecentPosts] Erreur lors de la modification:', err);
    }
  };

  const handleDelete = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      await updateDoc(postRef, { isDeleted: true });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, isDeleted: true } : p)));
    } catch (err) {
      console.error('[RecentPosts] Erreur lors de la suppression:', err);
    }
  };

  const handleFollow = async (postId: string) => {
    try {
      const postRef = doc(db, 'posts', postId);
      const post = posts.find((p) => p.id === postId);
      if (!post) return;

      const newFollowers = post.followers.includes(userId)
        ? post.followers.filter((id) => id !== userId)
        : [...post.followers, userId];

      await updateDoc(postRef, { followers: newFollowers });
      setPosts(posts.map((p) => (p.id === postId ? { ...p, followers: newFollowers } : p)));
    } catch (err) {
      console.error('[RecentPosts] Erreur lors du suivi:', err);
    }
  };

  if (loading) {
    return (
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"
      />
    );
  }

  return (
    <motion.ul className="space-y-4">
      {posts
        .filter((post) => !post.isDeleted)
        .map((post) => (
          <motion.li
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="p-6 rounded-md shadow-sm border border-gray-200 bg-white"
          >
            {editPostId === post.id ? (
              <div className="mb-4">
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={4}
                />
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => handleEdit(post.id)}
                    className="px-3 py-1 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                  >
                    Enregistrer
                  </button>
                  <button
                    onClick={() => setEditPostId(null)}
                    className="px-3 py-1 bg-gray-600 text-white rounded-md text-sm hover:bg-gray-700"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white">
                    {userId[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Vous</p>
                    <p className="text-xs text-gray-500">
                      {new Date(post.date.seconds * 1000).toLocaleString('fr-FR')} • {post.visibility === 'public' ? 'Publique' : 'Privée'}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-gray-800 mb-2">{post.content}</p>
                {post.tags.length > 0 && (
                  <div className="flex gap-2 mb-2 flex-wrap">
                    {post.tags.map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-gray-200 rounded-full text-xs text-gray-700">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {post.mentions.length > 0 && (
                  <div className="flex gap-2 mb-2 flex-wrap">
                    {post.mentions.map((mention, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-100 rounded-full text-xs text-blue-700">
                        @{mention}
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-4 text-xs text-gray-600 mb-2">
                  <span>{post.likes.length} J’aime</span>
                  <span>{post.comments.length} Commentaires</span>
                  <span>{post.shares.length} Partages</span>
                </div>
                <div className="flex gap-2 border-t border-gray-200 pt-2">
                  <button
                    onClick={() => handleLike(post.id)}
                    className={`flex items-center gap-1 text-sm ${post.likes.includes(userId) ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-700`}
                  >
                    <FaHeart /> J’aime
                  </button>
                  <button
                    onClick={() => setShowComments({ ...showComments, [post.id]: !showComments[post.id] })}
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-blue-700"
                  >
                    <FaComment /> Commenter
                  </button>
                  <button
                    onClick={() => handleShare(post.id)}
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-blue-700"
                  >
                    <FaShare /> Partager
                  </button>
                  <button
                    onClick={() => handleReport(post.id)}
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-red-700"
                  >
                    <FaFlag /> Signaler
                  </button>
                  <button
                    onClick={() => {
                      setEditPostId(post.id);
                      setEditContent(post.content);
                    }}
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-blue-700"
                  >
                    <FaEdit /> Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(post.id)}
                    className="flex items-center gap-1 text-sm text-gray-600 hover:text-red-700"
                  >
                    <FaTrash /> Supprimer
                  </button>
                  <button
                    onClick={() => handleFollow(post.id)}
                    className={`flex items-center gap-1 text-sm ${post.followers.includes(userId) ? 'text-blue-600' : 'text-gray-600'} hover:text-blue-700`}
                  >
                    <FaBell /> {post.followers.includes(userId) ? 'Ne plus suivre' : 'Suivre'}
                  </button>
                </div>
                <AnimatePresence>
                  {showComments[post.id] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="mt-4"
                    >
                      <div className="flex gap-2 mb-2">
                        <input
                          type="text"
                          value={commentInput[post.id] || ''}
                          onChange={(e) => setCommentInput({ ...commentInput, [post.id]: e.target.value })}
                          placeholder="Écrire un commentaire..."
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        />
                        <button
                          onClick={() => handleComment(post.id)}
                          className="px-3 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700"
                        >
                          Envoyer
                        </button>
                      </div>
                      <ul className="space-y-2">
                        {post.comments.map((comment) => (
                          <li key={comment.id} className="text-sm text-gray-700">
                            <span className="font-medium">Vous</span>: {comment.content}
                            <span className="text-xs text-gray-500 block">
                              {new Date(comment.date.seconds * 1000).toLocaleString('fr-FR')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </motion.li>
        ))}
    </motion.ul>
  );
};

export default RecentPosts;