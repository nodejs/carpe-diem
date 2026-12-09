import { useState } from 'react'
import BaseButton from '#ui/Common/BaseButton'

export function SignedOutPage () {
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const { host, origin, pathname } = window.location
  const baseUrl = pathname === '/' ? host : `${origin}${pathname}`
  const command = `npm run login -- --open --base-url ${baseUrl} `

  async function copy () {
    setCopied(false)
    setError('')
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
    } catch {
      setError('Could not copy automatically. Select and copy the command above.')
    }
  }

  return (
    <main className="@container mx-auto w-full max-w-[66rem] px-4 py-6">
      <strong className="text-2xl text-(--color-brand-700)">Carpe Diem</strong>
      <h2 className="mt-6 text-2xl font-semibold">You’re signed out</h2>
      <p>From your local Carpe Diem checkout, generate and open a login link:</p>
      <pre className="my-4 overflow-x-auto rounded-lg bg-neutral-100 p-4">
        <code>
          {command}
          {'<username>'}
        </code>
      </pre>
      <BaseButton kind="primary" onClick={copy}>
        Copy command
      </BaseButton>
      {copied && <p role="status">Command copied. Append your username before running it.</p>}
      {error && <p role="alert">{error}</p>}
      <p>
        Replace <code>{'<username>'}</code> with your username from <code>config/config.yml</code>. The CLI reads the
        private signing key from <code>JWT_PRIVATE_KEY</code> in your local <code>.env</code>.
      </p>
    </main>
  )
}
