import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import { getRecentMessages, saveMessage } from './db'
import { getOrCreateDeviceIdentity } from './identity'
import type { MessageRecord } from './types'

function App() {
  const [deviceId, setDeviceId] = useState<string>('')
  const [status, setStatus] = useState('Initializing LocalChat...')
  const [draftMessage, setDraftMessage] = useState('')
  const [recentMessages, setRecentMessages] = useState<MessageRecord[]>([])

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      try {
        const identity = await getOrCreateDeviceIdentity()
        const messages = await getRecentMessages()

        if (cancelled) {
          return
        }

        setDeviceId(identity.deviceId)
        setRecentMessages(messages)
        setStatus('Phase 0 ready: UI, local storage, and identity are set up.')
      } catch {
        if (!cancelled) {
          setStatus('Failed to initialize LocalChat. Please refresh and try again.')
        }
      }
    }

    void bootstrap()

    return () => {
      cancelled = true
    }
  }, [])

  const messageCountLabel = useMemo(() => {
    if (recentMessages.length === 0) {
      return 'No saved messages yet.'
    }

    return `${recentMessages.length} saved message${recentMessages.length > 1 ? 's' : ''}.`
  }, [recentMessages.length])

  async function handleSaveMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const body = draftMessage.trim()
    if (!body || !deviceId) {
      return
    }

    const message: MessageRecord = {
      id: crypto.randomUUID(),
      conversationId: 'local-preview',
      senderId: deviceId,
      body,
      timestamp: Date.now(),
      status: 'pending',
    }

    await saveMessage(message)
    setRecentMessages((previous) => [message, ...previous].slice(0, 10))
    setDraftMessage('')
  }

  return (
    <main className="app-shell">
      <header>
        <h1>LocalChat</h1>
        <p>{status}</p>
        <p className="meta">Device ID: {deviceId || 'Generating...'}</p>
      </header>

      <section className="panel">
        <h2>Nearby Devices</h2>
        <ul>
          <li>No devices discovered yet (Phase 1).</li>
        </ul>
      </section>

      <section className="panel">
        <h2>Compose Message</h2>
        <form onSubmit={(event) => void handleSaveMessage(event)}>
          <textarea
            value={draftMessage}
            onChange={(event) => setDraftMessage(event.target.value)}
            placeholder="Type a local message draft"
            rows={4}
          />
          <button type="submit">Save locally as pending</button>
        </form>
      </section>

      <section className="panel">
        <h2>Local Storage Preview</h2>
        <p>{messageCountLabel}</p>
        <ul>
          {recentMessages.map((message) => (
            <li key={message.id}>
              <strong>{new Date(message.timestamp).toLocaleTimeString()}</strong> — {message.body} ({message.status})
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

export default App
