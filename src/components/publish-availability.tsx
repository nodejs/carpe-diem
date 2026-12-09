import { useId, useState } from 'react'
import BaseButton from '#ui/Common/BaseButton'
import { Content, Description, Modal, Title } from '#ui/Common/Modal'
import type { Member } from '../lib/models.ts'
import { availabilityPath, config, githubEditorUrl } from '../lib/github.ts'

interface PublishAvailabilityProps {
  member: Member
  yaml: string
  exists: boolean
  dirty: boolean
}

export function PublishAvailability ({ member, yaml, exists, dirty }: PublishAvailabilityProps) {
  const triggerId = useId()
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')

  function changeOpen (value: boolean) {
    setOpen(value)
    if (value) {
      setCopied(false)
      setError('')
    } else {
      // The toolkit's dialog trigger is internal; return focus to our external publish button.
      requestAnimationFrame(() => document.getElementById(triggerId)?.focus())
    }
  }

  async function copy () {
    setCopied(false)
    setError('')
    try {
      await navigator.clipboard.writeText(yaml)
      setCopied(true)
    } catch {
      setExpanded(true)
      setError('Could not copy automatically. Select and copy the YAML below.')
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {dirty && <span className="text-sm font-semibold">Unpublished changes</span>}
        <BaseButton
          id={triggerId}
          kind="primary"
          disabled={!yaml}
          aria-haspopup="dialog"
          onClick={() => changeOpen(true)}
        >
          Publish on GitHub
        </BaseButton>
      </div>
      <Modal open={open} onOpenChange={changeOpen}>
        <Title>Publish your availability</Title>
        <Description>Confirm your changes on GitHub to make them available to everyone.</Description>
        <Content>
          <p>
            Commit <code>{availabilityPath(member)}</code> directly to the <code>{config.dataBranch}</code> branch. Then
            return here and reload from GitHub; updates can take a few minutes to appear.
          </p>
          <div className="flex flex-wrap gap-3">
            <BaseButton
              kind="primary"
              href={githubEditorUrl(member, yaml, exists)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open GitHub
            </BaseButton>
            <BaseButton kind="neutral" onClick={copy}>
              Copy YAML
            </BaseButton>
            <BaseButton kind="neutral" onClick={() => changeOpen(false)}>
              Close
            </BaseButton>
          </div>
          {copied && <p role="status">YAML copied.</p>}
          {error && <p role="alert">{error}</p>}
          <p>If GitHub does not pre-fill the file, use Copy YAML and replace its contents in the editor.</p>
          <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
            <summary className="cursor-pointer font-semibold">Show YAML</summary>
            <textarea
              aria-label="Availability YAML"
              readOnly
              value={yaml}
              rows={6}
              className="mt-3 w-full font-mono text-sm"
            />
          </details>
        </Content>
      </Modal>
    </>
  )
}
