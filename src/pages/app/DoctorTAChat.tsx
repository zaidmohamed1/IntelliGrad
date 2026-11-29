import { useState, useRef, useEffect, useCallback } from 'react'
import type { AppFormData } from '../../types'
import { DOCTOR_PRIVATE_CHATS, TA_PRIVATE_CHATS } from '../../data/privateChats'
import { initialsOf, type SupervisorContact, type DoctorTAMessage } from '../../data/models'
import { DEMO_DOCTOR_ID, DEMO_TA_ID } from '../../data/seed'
import { useStore } from '../../store/StoreContext'
import { getSupervisor } from '../../store/selectors'
import Avatar from '../../components/Avatar'
import { ChatMessagesSkeleton } from '../../components/Skeleton'
import { emitSocketEvent, getSocket, type SocketDirectMessagePayload } from '../../services/socket'

interface Props {
  formData: AppFormData
  directContact?: SupervisorContact
  onBack?: () => void
  directMyId?: 'doctor' | 'ta' | 'leader'
  directMyName?: string
}

const ATTACH_ICONS: Record<string, string> = {
  doc: '📄', figma: '🎨', image: '🖼️', video: '🎬', zip: '📦', pdf: '📕',
}

// ── Single conversation pane ──────────────────────────────────────────────────
function ConversationPane({
  contact, myInitials, myPhotoUrl, myName, myId, isLoading = false, onBack,
}: {
  contact: SupervisorContact
  myInitials: string
  myPhotoUrl?: string | null
  myName: string
  myId: 'doctor' | 'ta' | 'leader'
  isLoading?: boolean
  onBack?: () => void
}) {
  const [messages, setMessages] = useState<DoctorTAMessage[]>(contact.messages)
  const [input, setInput] = useState('')
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, contact.id])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return
    const onDirectMessage = ({ contactId, message }: SocketDirectMessagePayload) => {
      if (contactId !== contact.id) return
      setMessages(prev => (prev.some(m => m.id === message.id) ? prev : [...prev, message]))
    }
    socket.on('message:new', onDirectMessage)
    return () => {
      socket.off('message:new', onDirectMessage)
    }
  }, [contact.id])

  const send = useCallback(() => {
    const text = input.trim()
    if (!text && pendingFiles.length === 0) return
    const now = new Date()
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    const date = now.toISOString().split('T')[0]
    if (pendingFiles.length > 0) {
      pendingFiles.forEach((file, i) => {
        const ext = file.name.split('.').pop()?.toLowerCase() ?? 'doc'
        const typeMap: Record<string, string> = { pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', mp4: 'video', mov: 'video', zip: 'zip', fig: 'figma', docx: 'doc', doc: 'doc' }
        const msg: DoctorTAMessage = {
          id: `msg-${Date.now()}-${i}`,
          senderId: myId,
          senderName: myName,
          content: i === 0 && text ? text : '',
          time, date, read: false,
          attachment: { name: file.name, type: typeMap[ext] ?? 'doc', size: file.size > 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB` },
        }
        setMessages(prev => [...prev, msg])
        emitSocketEvent('message:new', { contactId: contact.id, message: msg })
      })
      setPendingFiles([])
      if (fileInputRef.current) fileInputRef.current.value = ''
    } else {
      const msg: DoctorTAMessage = { id: `msg-${Date.now()}`, senderId: myId, senderName: myName, content: text, time, date, read: false }
      setMessages(prev => [...prev, msg])
      emitSocketEvent('message:new', { contactId: contact.id, message: msg })
    }
    setInput('')
  }, [input, pendingFiles, myId, myName, contact.id])

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    if (files.length > 0) setPendingFiles(prev => [...prev, ...files])
  }

  const grouped = messages.reduce<{ date: string; msgs: DoctorTAMessage[] }[]>((acc, msg) => {
    const last = acc[acc.length - 1]
    if (last && last.date === msg.date) { last.msgs.push(msg) }
    else acc.push({ date: msg.date, msgs: [msg] })
    return acc
  }, [])

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        {onBack && (
          <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: 'var(--text-muted)', display: 'flex', borderRadius: 6, marginRight: 2 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
        )}
        <div style={{ position: 'relative' }}>
          <Avatar initials={contact.initials} size={36} color="#4274D9" bg="rgba(66,116,217,0.12)" />
          {contact.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{contact.name}</div>
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{contact.title} · {contact.teamName}</div>
        </div>
        <div style={{ fontSize: 10.5, fontWeight: 700, padding: '3px 9px', borderRadius: 20, background: 'rgba(139,92,246,0.08)', color: '#8b5cf6', border: '1px solid rgba(139,92,246,0.15)', flexShrink: 0 }}>
          🔒 Private
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 16px', display: 'flex', flexDirection: 'column', gap: 0 }}>
        {isLoading ? (
          <ChatMessagesSkeleton />
        ) : grouped.map(({ date, msgs: dateMsgs }) => (
          <div key={date}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0' }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{date}</span>
              <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
            </div>
            {dateMsgs.map((msg, i) => {
              const isMe = msg.senderId === myId
              const showAvatar = i === 0 || dateMsgs[i - 1]?.senderId !== msg.senderId
              return (
                <div key={msg.id} style={{ display: 'flex', gap: 8, marginBottom: showAvatar ? 12 : 2, alignItems: 'flex-start', flexDirection: isMe ? 'row-reverse' : 'row' }}>
                  <div style={{ width: 32, flexShrink: 0 }}>
                    {showAvatar && (
                      <Avatar
                        initials={isMe ? myInitials : contact.initials}
                        photoUrl={isMe ? myPhotoUrl : undefined}
                        size={30}
                        color="#4274D9"
                        bg="rgba(66,116,217,0.12)"
                      />
                    )}
                  </div>
                  <div style={{ maxWidth: '72%' }}>
                    {showAvatar && (
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, marginBottom: 3, flexDirection: isMe ? 'row-reverse' : 'row' }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{isMe ? myName : contact.name}</span>
                        <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{msg.time}</span>
                      </div>
                    )}
                    <div style={{
                      padding: '8px 12px', borderRadius: isMe ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                      background: isMe ? 'var(--brand-blue)' : 'var(--surface-alt)',
                      color: isMe ? '#fff' : 'var(--text-primary)',
                      fontSize: 13.5, lineHeight: 1.55,
                      border: isMe ? 'none' : '1px solid var(--border-subtle)',
                    }}>
                      {msg.content}
                    </div>
                    {msg.attachment && (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 4, padding: '7px 12px', background: isMe ? 'rgba(66,116,217,0.15)' : 'var(--surface-alt)', border: `1px solid ${isMe ? 'rgba(66,116,217,0.3)' : 'var(--border-subtle)'}`, borderRadius: 9, cursor: 'pointer' }}>
                        <span style={{ fontSize: 16 }}>{ATTACH_ICONS[msg.attachment.type] || '📎'}</span>
                        <div>
                          <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-primary)' }}>{msg.attachment.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{msg.attachment.size}</div>
                        </div>
                      </div>
                    )}
                    {isMe && !showAvatar && (
                      <div style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'right', marginTop: 2 }}>
                        {msg.read ? '✓✓' : '✓'}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ padding: '10px 14px 12px', borderTop: '1px solid var(--border-subtle)', background: 'var(--surface)', flexShrink: 0 }}>
        {pendingFiles.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
            {pendingFiles.map((f, i) => (
              <div key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', background: 'rgba(66,116,217,0.08)', border: '1px solid rgba(66,116,217,0.2)', borderRadius: 20, fontSize: 12, color: 'var(--text-primary)' }}>
                <span>📎</span>
                <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                <button onClick={() => setPendingFiles(prev => prev.filter((_, j) => j !== i))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: 'var(--text-muted)', display: 'flex', lineHeight: 1 }}>×</button>
              </div>
            ))}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, background: 'var(--surface-alt)', border: '1.5px solid var(--border)', borderRadius: 14, padding: '8px 10px 8px 12px' }}>
          <input ref={fileInputRef} type="file" multiple onChange={handleFileChange} style={{ display: 'none' }} />
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Attach file"
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', flexShrink: 0, borderRadius: 6, marginBottom: 1 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
          </button>
          <textarea
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={`Message ${contact.name}…`}
            rows={1}
            style={{ flex: 1, background: 'none', border: 'none', outline: 'none', resize: 'none', fontSize: 13.5, color: 'var(--text-primary)', lineHeight: 1.5, maxHeight: 100, overflowY: 'auto', fontFamily: 'inherit', paddingTop: 2, paddingBottom: 2 }}
          />
          <button
            onClick={send}
            disabled={!input.trim() && pendingFiles.length === 0}
            style={{ background: (input.trim() || pendingFiles.length > 0) ? 'var(--brand-blue)' : 'transparent', border: 'none', borderRadius: 9, cursor: (input.trim() || pendingFiles.length > 0) ? 'pointer' : 'default', padding: '6px 10px', display: 'flex', alignItems: 'center', color: (input.trim() || pendingFiles.length > 0) ? '#fff' : 'var(--text-muted)', transition: 'all 150ms ease', flexShrink: 0 }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>Enter to send · Shift+Enter for new line</div>
      </div>
    </div>
  )
}

// ── Contact list sidebar ──────────────────────────────────────────────────────
function ContactList({
  contacts, selected, onSelect,
}: {
  contacts: SupervisorContact[]
  selected: string | null
  onSelect: (id: string) => void
}) {
  const totalUnread = contacts.reduce((a, c) => a + c.unread, 0)
  return (
    <div style={{ width: 260, flexShrink: 0, borderRight: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Sidebar header */}
      <div style={{ padding: '14px 14px 10px', borderBottom: '1px solid var(--border-subtle)', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.6px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>Private Chats</span>
          {totalUnread > 0 && <span className="ig-badge" style={{ marginLeft: 'auto' }}>{totalUnread}</span>}
        </div>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5, lineHeight: 1.45 }}>Separate from Team Chat. Visible only to you and each contact.</p>
      </div>
      {/* Contact rows */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {contacts.map(c => {
          const isActive = selected === c.id
          return (
            <button
              key={c.id}
              onClick={() => onSelect(c.id)}
              style={{
                display: 'flex', gap: 10, alignItems: 'center', padding: '10px 14px', width: '100%',
                background: isActive ? 'rgba(66,116,217,0.07)' : 'none',
                border: 'none', borderLeft: `3px solid ${isActive ? 'var(--brand-blue)' : 'transparent'}`,
                cursor: 'pointer', textAlign: 'left', transition: 'background 120ms ease',
              }}
              onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--surface-alt)' }}
              onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'none' }}
            >
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <Avatar initials={c.initials} size={36} color="#4274D9" bg="rgba(66,116,217,0.12)" />
                {c.online && <div style={{ position: 'absolute', bottom: 0, right: 0, width: 9, height: 9, background: '#16a34a', borderRadius: '50%', border: '2px solid var(--surface)' }} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 4, marginBottom: 2 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.name}</span>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)', flexShrink: 0 }}>{c.lastTime}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 11.5, color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{c.lastMessage}</span>
                  {c.unread > 0 && <span style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--brand-blue)', color: '#fff', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{c.unread}</span>}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', marginTop: 2 }}>{c.teamName}</div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────
function EmptyState({ label }: { label: string }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, color: 'var(--text-muted)', padding: 40 }}>
      <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(139,92,246,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </div>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 4 }}>Select a conversation</div>
        <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>{label}</div>
      </div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function DoctorTAChat({ formData, directContact, onBack, directMyId, directMyName }: Props) {
  const { db, isLoading } = useStore()
  const isDoctor = formData.role === 'doctor'
  const myId: 'doctor' | 'ta' | 'leader' = directMyId ?? (isDoctor ? 'doctor' : 'ta')
  const myName = directMyName ?? (formData.fullName || (isDoctor ? 'Doctor' : 'Teaching Assistant'))
  const myInitials = myName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || (myId === 'leader' ? 'TL' : isDoctor ? 'DR' : 'TA')

  const demoDoctor = getSupervisor(db, DEMO_DOCTOR_ID)
  const demoTa = getSupervisor(db, DEMO_TA_ID)

  const baseContacts = directContact ? [directContact] : isDoctor ? DOCTOR_PRIVATE_CHATS : TA_PRIVATE_CHATS
  const contacts = baseContacts.map(c => {
    const updatedName = c.id === 'doc-d1' && demoDoctor ? demoDoctor.name : c.id === 'ta-t1' && demoTa ? demoTa.name : c.name
    return {
      ...c,
      name: updatedName,
      initials: initialsOf(updatedName),
      messages: c.messages.map(m => ({
        ...m,
        senderName: m.senderId === 'doctor' && c.id !== 'doc-d5' && demoDoctor
          ? demoDoctor.name
          : m.senderId === 'ta' && c.id === 'ta-t1' && demoTa
            ? demoTa.name
            : m.senderName,
      })),
    }
  })
  const [selectedId, setSelectedId] = useState<string | null>(directContact?.id ?? null)
  const [mobileShowConvo, setMobileShowConvo] = useState(false)

  const selected = contacts.find(c => c.id === selectedId) ?? null

  const selectContact = (id: string) => {
    setSelectedId(id)
    setMobileShowConvo(true)
  }

  if (directContact && selected) {
    return (
      <div style={{ display: 'flex', height: 'calc(100vh - 54px)', overflow: 'hidden' }}>
        <ConversationPane
          key={selected.id}
          contact={selected}
          myInitials={myInitials}
          myPhotoUrl={formData.profilePhotoUrl}
          myName={myName}
          myId={myId}
          isLoading={isLoading}
          onBack={onBack}
        />
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 54px)', overflow: 'hidden' }}>
      {/* Contact list */}
      <div className={`ig-doctor-ta-contacts${mobileShowConvo ? ' ig-hidden-mobile' : ''}`}>
        <ContactList contacts={contacts} selected={selectedId} onSelect={selectContact} />
      </div>

      {/* Conversation pane */}
      <div className="ig-doctor-ta-convo" style={{ flex: 1, display: 'flex', overflow: 'hidden', minWidth: 0 }}>
        {selected ? (
          <ConversationPane
            key={selected.id}
            contact={selected}
            myInitials={myInitials}
            myPhotoUrl={formData.profilePhotoUrl}
            myName={myName}
            myId={myId}
            isLoading={isLoading}
            onBack={() => { setMobileShowConvo(false); setSelectedId(null) }}
          />
        ) : (
          <EmptyState label={isDoctor ? 'Choose a Teaching Assistant from the list to start a private conversation.' : 'Choose a Doctor from the list to start a private conversation.'} />
        )}
      </div>
    </div>
  )
}
