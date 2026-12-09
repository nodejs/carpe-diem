import { Document, parse } from 'yaml'
import { isMapping } from './configuration.ts'
import type { Member, Vote } from './models.ts'

export interface Availability {
  version: 1
  zone: string
  updatedAt: string
  hours: Vote[]
}

export function readAvailability (text: string): Availability {
  const data: unknown = parse(text)
  if (
    !isMapping(data) ||
    data.version !== 1 ||
    typeof data.zone !== 'string' ||
    !data.zone ||
    typeof data.updatedAt !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(data.updatedAt) ||
    !Number.isFinite(Date.parse(data.updatedAt)) ||
    new Date(data.updatedAt).toISOString() !== data.updatedAt ||
    !Array.isArray(data.hours) ||
    data.hours.length !== 24 ||
    !data.hours.every(vote => Number.isInteger(vote) && vote >= 0 && vote <= 7)
  ) {
    throw new Error('Expected YAML version 1, an ISO timestamp, a time zone and 24 integer preferences from 0 to 7.')
  }

  Intl.DateTimeFormat('en', { timeZone: data.zone })
  return { version: 1, zone: data.zone, updatedAt: data.updatedAt, hours: data.hours }
}

export function writeAvailability (member: Member) {
  const document = new Document({
    version: 1,
    zone: member.zone,
    updatedAt: member.updatedAt,
    hours: member.hours
  })

  // Keep the 24 hourly preferences on one line for readable GitHub diffs.
  document.set('hours', document.createNode(member.hours, { flow: true }))
  const text = document.toString({ lineWidth: 0 })
  readAvailability(text)
  return text
}
