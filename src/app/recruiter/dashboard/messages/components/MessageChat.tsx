'use client'

import React, { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { User } from "@/domain/entities/User";
// --- Types ---

type Message = { id: string; content: string; senderId: string; createdAt: Date }
type Conversation = {
  id: string
  participants: User[]
  messages: Message[]
  blockedBy?: string
}

// --- Parseur de requête complet ---
function parseSearchQuery(query: string) {
  query = query.trim().toLowerCase()
  if (query.startsWith('@')) return { type: '@', value: query.substring(1) }
  if (query.startsWith('tel:')) return { type: '#', value: query.replace(/^tel:/, '') }
  if (query.startsWith('mail:')) return { type: '+', value: query.replace(/^mail:/, '') }
  if (query.startsWith('name:')) return { type: 'name', value: query.replace(/^name:/, '') }
  if (query.startsWith('*')) return { type: 'skill', value: query.substring(1) }
  return { type: 'general', value: query }
}

export default function MessageChat() {
  const { data: session } = useSession()
  const currentUser = session?.user as { id: string; name: string } | null

  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<User[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false) // 👈 état pour la recherche
  const [error, setError] = useState<string | null>(null)

  // --- Récupérer les conversations de l'utilisateur ---
  useEffect(() => {
    if (!currentUser?.id) return
    setLoading(true)
    fetch(`/api/conversations?userId=${currentUser.id}`)
      .then((res) => res.json())
      .then((data: Conversation[]) => {
        setConversations(data)
        setLoading(false)
      })
      .catch(() => {
        setError('Impossible de récupérer les conversations')
        setLoading(false)
      })
  }, [currentUser?.id])

  // --- Recherche d'utilisateurs avec suggestions ---
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([])
      return
    }

    const { type, value } = parseSearchQuery(searchQuery)

    setSearching(true) // 👈 démarre le loader
    const timer = setTimeout(() => {
      fetch(`/api/users/search?type=${type}&value=${encodeURIComponent(value)}`)
        .then((res) => res.json())
        .then((users: User[]) => {
          const filtered = users.filter((u) => u.id !== currentUser?.id)
          console.log(users)
          setSearchResults(filtered)
          setSearching(false) // 👈 fin de recherche
        })
        .catch(() => {
          setSearchResults([])
          setSearching(false) // 👈 stop même si erreur
        })
    }, 300)

    return () => {
      clearTimeout(timer)
      setSearching(false) // évite loader infini si annulé
    }
  }, [searchQuery, currentUser?.id])

  // --- Sélection / démarrage conversation ---
  function selectConversation(convo: Conversation) {
    setSelectedConversation(convo)
    setSearchQuery('')
    setSearchResults([])
  }

  function startConversation(user: User) {
    if (!currentUser?.id) return
    const existing = conversations.find(
      (c) =>
        c.participants.some((p) => p.id === user.id) &&
        c.participants.some((p) => p.id === currentUser.id)
    )
    if (existing) return selectConversation(existing)

    setLoading(true)
    fetch(`/api/conversations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ participants: [currentUser.id, user.id] }),
    })
      .then((res) => res.json())
      .then((newConvo: Conversation) => {
        setConversations((prev) => [newConvo, ...prev])
        setSelectedConversation(newConvo)
        setLoading(false)
      })
      .catch(() => {
        setError('Impossible de démarrer la conversation')
        setLoading(false)
      })
  }

  // --- Envoyer un message ---
  function sendMessage() {
    if (!selectedConversation || !newMessage.trim() || !currentUser?.id) return
    const messagePayload = {
      content: newMessage.trim(),
      senderId: currentUser.id,
      conversationId: selectedConversation.id,
    }

    const tempMessage: Message = {
      id: Math.random().toString(36).substr(2, 9),
      content: messagePayload.content,
      senderId: currentUser.id,
      createdAt: new Date(),
    }

    setSelectedConversation({
      ...selectedConversation,
      messages: [...selectedConversation.messages, tempMessage],
    })
    setNewMessage('')

    fetch(`/api/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messagePayload),
    }).catch(() => setError('Échec de l’envoi du message'))
  }

  // --- Bloquer / Débloquer ---
  function blockUser() {
    if (!selectedConversation || !currentUser?.id) return
    const otherUser = selectedConversation.participants.find((p) => p.id !== currentUser.id)
    if (!otherUser) return

    fetch(`/api/conversations/${selectedConversation.id}/block`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ blockerId: currentUser.id }),
    })
      .then(() => {
        setSelectedConversation({ ...selectedConversation, blockedBy: currentUser.id })
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedConversation.id ? { ...c, blockedBy: currentUser.id } : c))
        )
      })
      .catch(() => setError('Impossible de bloquer cet utilisateur'))
  }

  function unblockUser() {
    if (!selectedConversation || !currentUser?.id) return
    fetch(`/api/conversations/${selectedConversation.id}/unblock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ unblockerId: currentUser.id }),
    })
      .then(() => {
        setSelectedConversation({ ...selectedConversation, blockedBy: undefined })
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedConversation.id ? { ...c, blockedBy: undefined } : c))
        )
      })
      .catch(() => setError('Impossible de débloquer cet utilisateur'))
  }

  if (!currentUser) return <p>Tu dois être connecté pour accéder à la messagerie.</p>

  return (
    <div style={{ display: 'flex', height: '80vh', border: '1px solid #ddd' }}>
      {/* Colonne gauche: recherche + conversations */}
      <div style={{ width: '300px', borderRight: '1px solid #ccc', padding: '1rem', display: 'flex', flexDirection: 'column' }}>
        <div style={{ position: 'relative', marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Rechercher (@pseudo, mail:, tel:, *skill)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ padding: '0.5rem', width: '100%' }}
          />

          {/* Loader pendant la recherche */}
          {searching && (
            <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)' }}>
              <div className="loader" style={{
                width: '16px',
                height: '16px',
                border: '2px solid #ccc',
                borderTop: '2px solid #333',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }} />
              <style>{`
                @keyframes spin {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
              `}</style>
            </div>
          )}

          {searchResults.length > 0 && !searching && (
            <ul
              style={{
                position: 'absolute',
                top: '100%',
                left: 0,
                right: 0,
                backgroundColor: 'white',
                border: '1px solid #ccc',
                borderTop: 'none',
                maxHeight: '200px',
                overflowY: 'auto',
                zIndex: 1000,
                listStyle: 'none',
                margin: 0,
                padding: 0,
              }}
            >
              {searchResults.map((user) => (
                <li
                  key={user.id}
                  style={{ padding: '0.5rem', cursor: 'pointer' }}
                  onClick={() => startConversation(user)}
                >
                  {user.firstName}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={{ flexGrow: 1, overflowY: 'auto' }}>
          <strong>Conversations :</strong>
          {loading && <p>Chargement...</p>}
          {error && <p style={{ color: 'red' }}>{error}</p>}
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {conversations.map((convo) => {
              const otherUser = convo.participants.find((p) => p.id !== currentUser.id)
              if (!otherUser) return null
              const isSelected = selectedConversation?.id === convo.id
              return (
                <li
                  key={convo.id}
                  style={{ padding: '0.5rem', backgroundColor: isSelected ? '#eee' : 'transparent', cursor: 'pointer' }}
                  onClick={() => selectConversation(convo)}
                >
                  {otherUser.email}
                  {convo.blockedBy ? (
                    <span style={{ color: 'red', marginLeft: 8 }}>
                      {convo.blockedBy === currentUser.id ? '(Bloqué)' : '(Tu es bloqué)'}
                    </span>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {/* Zone messages */}
      <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', padding: '1rem' }}>
        {!selectedConversation ? (
          <p>Sélectionne une conversation ou recherche un utilisateur pour commencer.</p>
        ) : (
          <>
            <div style={{ flexGrow: 1, overflowY: 'auto', marginBottom: '1rem', border: '1px solid #ccc', padding: '0.5rem' }}>
              {selectedConversation.messages.length === 0 && <p>Aucun message pour le moment.</p>}
              {selectedConversation.messages.map((msg) => {
                const isMe = msg.senderId === currentUser.id
                return (
                  <div key={msg.id} style={{ textAlign: isMe ? 'right' : 'left', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        backgroundColor: isMe ? '#daf1da' : '#f1f1f1',
                        padding: '0.5rem',
                        borderRadius: '8px',
                        maxWidth: '70%',
                        wordWrap: 'break-word',
                      }}
                    >
                      {msg.content}
                    </span>
                    <div style={{ fontSize: '0.7rem', color: '#666' }}>
                      {new Date(msg.createdAt).toLocaleTimeString()}
                    </div>
                  </div>
                )
              })}
            </div>

            {selectedConversation.blockedBy === currentUser.id ? (
              <div style={{ color: 'red', marginBottom: '1rem' }}>
                Tu as bloqué cet utilisateur. <button onClick={unblockUser}>Débloquer</button>
              </div>
            ) : selectedConversation.blockedBy ? (
              <div style={{ color: 'red', marginBottom: '1rem' }}>
                Tu es bloqué par cet utilisateur. Tu ne peux pas envoyer de messages.
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Écris un message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') sendMessage() }}
                  style={{ flexGrow: 1, padding: '0.5rem' }}
                />
                <button onClick={sendMessage} disabled={newMessage.trim() === ''}>Envoyer</button>
                <button onClick={blockUser} style={{ color: 'red' }}>Bloquer</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
