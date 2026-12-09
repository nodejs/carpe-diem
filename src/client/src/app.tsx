import { Activity, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import BaseButton from '#ui/Common/BaseButton'
import { readAvailability, writeAvailability } from '../../shared/availability.ts'
import type { Member, PlannerConfig } from '../../shared/models.ts'
import { authenticate, clearAuthentication } from './auth.ts'
import { config, loadMembers } from './data.ts'
import { GroupPlannerPage } from './group-planner-page.tsx'
import { MyAvailabilityPage } from './my-availability-page.tsx'
import { Navbar } from './navbar.tsx'
import { PublishAvailability } from './publish-availability.tsx'
import '../public/style.css'

const root = createRoot(document.getElementById('app')!)

function signOut () {
  clearAuthentication()
  const command = `pnpm login --open --base-url ${window.location.host} <username>`
  root.render(
    <main className="@container mx-auto w-full max-w-[66rem] px-4 py-6">
      <strong className="text-2xl text-(--color-brand-700)">Carpe Diem</strong>
      <h2 className="mt-6 text-2xl font-semibold">You’re signed out</h2>
      <p>From your local Carpe Diem checkout, generate and open a login link:</p>
      <pre className="my-4 overflow-x-auto rounded-lg bg-neutral-100 p-4">
        <code>{command}</code>
      </pre>
      <p>
        Replace <code>{'<username>'}</code> with your username from <code>config.yml</code>. The CLI reads the private
        signing key from <code>JWT_PRIVATE_KEY</code> in your local <code>.env</code>.
      </p>
    </main>
  )
}

function App ({ recurringDay, members: initialMembers, groups, currentMemberId }: PlannerConfig) {
  const [path, setPath] = useState(() => window.location.hash.slice(1) || '/')
  const editor = path === '/me'
  const [members, setMembers] = useState(initialMembers)
  const [publishedMembers, setPublishedMembers] = useState(initialMembers)
  const me = members.find(member => member.id === currentMemberId)!
  const publishedMe = publishedMembers.find(member => member.id === currentMemberId)!
  const draftKey = `carpe-diem.draft:${config.repository}:${config.dataBranch}:${me.id}`
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const revision = useRef(0)
  const yaml = me.updatedAt ? writeAvailability(me) : ''
  const dirty = me.zone !== publishedMe.zone || JSON.stringify(me.hours) !== JSON.stringify(publishedMe.hours)

  useEffect(() => {
    // Restore only the signed-in member's draft; published data remains authoritative for everyone else.
    try {
      const saved = localStorage.getItem(draftKey)
      if (saved) {
        const draft = readAvailability(saved)
        if (!publishedMe.updatedAt || draft.updatedAt > publishedMe.updatedAt) {
          setMembers(current =>
            current.map(member => (member.id === currentMemberId ? { ...member, ...draft } : member)))
          setStatus('Local draft restored. Commit it on GitHub to publish your changes.')
        } else {
          localStorage.removeItem(draftKey)
        }
      }
    } catch {
      setError('Could not restore the local draft.')
    }
  }, [draftKey, currentMemberId, publishedMe.updatedAt])

  useEffect(() => {
    const syncPath = () => setPath(window.location.hash.slice(1) || '/')
    window.addEventListener('hashchange', syncPath)
    return () => window.removeEventListener('hashchange', syncPath)
  }, [])

  function save (member: Member) {
    revision.current++
    const updated = { ...member, updatedAt: new Date().toISOString() }
    setMembers(current => current.map(entry => (entry.id === currentMemberId ? updated : entry)))
    setError('')
    setStatus('Draft saved in this browser. Commit it on GitHub to publish your changes.')
    try {
      localStorage.setItem(draftKey, writeAvailability(updated))
    } catch {
      setError('Could not save your draft locally. Keep this page open until you have copied or submitted the YAML.')
    }
  }

  async function refresh () {
    const version = revision.current
    setRefreshing(true)
    setError('')
    try {
      if ((await authenticate()) !== currentMemberId) {
        signOut()
        return
      }
      const latest = await loadMembers()
      const remoteMe = latest.find(member => member.id === currentMemberId)!
      const matches = remoteMe.zone === me.zone && JSON.stringify(remoteMe.hours) === JSON.stringify(me.hours)
      setPublishedMembers(latest)
      // Keep edits made while the GitHub request was in flight.
      const changed = revision.current !== version
      setMembers(current =>
        latest.map(member =>
          member.id === currentMemberId && (changed || (dirty && !matches))
            ? current.find(entry => entry.id === currentMemberId)!
            : member))
      if (matches && !changed) {
        localStorage.removeItem(draftKey)
      }
      setStatus(
        matches && !changed
          ? 'Your availability matches GitHub.'
          : 'Reloaded GitHub data. Any unpublished local changes were kept.'
      )
    } catch (error) {
      setError(String(error))
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <main className="@container mx-auto w-full max-w-[66rem] px-4 py-6 sm:px-8 lg:px-12">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-300 pb-4">
        <strong className="text-2xl text-(--color-brand-700)">Carpe Diem</strong>
        <Navbar
          path={path}
          memberName={me.name}
          onNavigate={to => {
            window.location.hash = to
          }}
          onLogout={signOut}
        />
      </header>
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
      <div className="my-4 flex flex-wrap items-center gap-3">
        <BaseButton kind="neutral" disabled={refreshing} onClick={refresh}>
          {refreshing ? 'Reloading…' : 'Reload from GitHub'}
        </BaseButton>
        {dirty && !editor && <span>Unpublished local changes</span>}
      </div>
      <Activity mode={editor ? 'hidden' : 'visible'}>
        <GroupPlannerPage recurringDay={recurringDay} members={members} groups={groups} defaultZone={me.zone} />
      </Activity>
      {editor && (
        <MyAvailabilityPage
          recurringDay={recurringDay}
          member={me}
          onChange={save}
          actions={
            <PublishAvailability member={me} yaml={yaml} exists={Boolean(publishedMe.updatedAt)} dirty={dirty} />
          }
        />
      )}
    </main>
  )
}

async function start () {
  root.render(
    <main role="status" className="grid min-h-dvh place-items-center">
      Loading ...
    </main>
  )
  try {
    const currentMemberId = await authenticate()
    if (!currentMemberId) {
      signOut()
      return
    }
    const members = await loadMembers()
    root.render(
      <App
        recurringDay={config.recurringDay}
        groups={config.groups}
        members={members}
        currentMemberId={currentMemberId}
      />
    )
  } catch (error) {
    root.render(<main role="alert">Could not load planner: {String(error)}</main>)
  }
}

// A second invite opened in the same tab can change only the fragment, without reloading the document.
window.addEventListener('hashchange', () => {
  if (new URLSearchParams(window.location.hash.slice(1)).has('token')) {
    start().catch(console.error)
  }
})

start().catch(console.error)
