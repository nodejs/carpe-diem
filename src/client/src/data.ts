import roster from '../../../config.yml?raw'
import { readAvailability } from '../../shared/availability.ts'
import { readConfig } from '../../shared/configuration.ts'
import type { Member, User } from '../../shared/models.ts'

export const config = readConfig(roster)

export function availabilityPath (member: User) {
  return `availability/${member.name}.yaml`
}

export async function loadMembers (): Promise<Member[]> {
  return Promise.all(
    config.users.map(async user => {
      const path = availabilityPath(user).split('/').map(encodeURIComponent).join('/')
      const url = `https://raw.githubusercontent.com/${config.repository}/${config.dataBranch}/${path}`
      const response = await fetch(url, { cache: 'no-store', credentials: 'omit' })
      if (response.status === 404) {
        return { ...user, zone: 'UTC', hours: Array(24).fill(0) }
      }
      if (!response.ok) {
        throw new Error(`Could not read ${user.name}'s availability (HTTP ${response.status}).`)
      }

      try {
        const availability = readAvailability(await response.text())
        return { ...user, ...availability }
      } catch {
        throw new Error(`Invalid availability file for ${user.name}.`)
      }
    })
  )
}

export function githubEditorUrl (member: Member, yaml: string, exists: boolean) {
  const base = `https://github.com/${config.repository}`
  const branch = encodeURIComponent(config.dataBranch)
  const path = availabilityPath(member)
  const url = new URL(exists ? `${base}/edit/${branch}/${path}` : `${base}/new/${branch}`)
  if (!exists) {
    url.searchParams.set('filename', path)
  }
  url.searchParams.set('value', yaml)
  return url.href
}
