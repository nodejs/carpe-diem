import { parse } from 'yaml'
import type { Group, User } from './models.ts'
import { weekdays } from './models.ts'

export interface Config {
  baseUrl: string
  recurringDay: string
  users: User[]
  groups: Group[]
  repository: string
  dataBranch: string
}

export function isMapping (value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readConfig (text: string): Config {
  // Validate the roster before deriving membership and stable member IDs.
  const data: unknown = parse(text)
  if (!isMapping(data) || typeof data.recurringDay !== 'string' || !weekdays.includes(data.recurringDay)) {
    throw new Error('Set recurringDay to an English weekday name.')
  }
  if (!isMapping(data.groups)) {
    throw new Error('Set groups to a mapping of group names to users.')
  }
  if (typeof data.baseUrl !== 'string') {
    throw new Error('Set baseUrl in config/config.yml.')
  }
  if (typeof data.repository !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(data.repository)) {
    throw new Error('Set repository to owner/repository in config/config.yml.')
  }
  if (typeof data.dataBranch !== 'string' || !/^[\w.-]+$/.test(data.dataBranch)) {
    throw new Error('Set dataBranch to a branch name without slashes.')
  }

  // Count a participant only once when they belong to several groups.
  const users = new Map<string, User>()
  const groups: Group[] = []
  for (const [group, entries] of Object.entries(data.groups)) {
    if (!isMapping(entries)) {
      throw new Error(`Expected a user-to-email mapping in ${group}.`)
    }

    const memberIds = new Set<string>()
    for (const [name, email] of Object.entries(entries)) {
      if (
        !/^[\w-]+$/.test(name) ||
        typeof email !== 'string' ||
        (email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      ) {
        throw new Error(`Invalid user or email in ${group}.`)
      }

      const id = email ? `email:${email.toLowerCase()}` : `name:${name.trim().toLowerCase()}`
      users.set(id, { id, name, email })
      memberIds.add(id)
    }
    groups.push({ name: group, memberIds: [...memberIds] })
  }

  if (!users.size) {
    throw new Error('Configure at least one user.')
  }

  const names = new Set([...users.values()].map(user => user.name.toLowerCase()))
  if (names.size !== users.size) {
    throw new Error('Member names must be unique, ignoring case.')
  }

  return {
    baseUrl: data.baseUrl,
    recurringDay: data.recurringDay,
    users: [...users.values()],
    groups,
    repository: data.repository,
    dataBranch: data.dataBranch
  }
}
