export interface ICalEvent {
  uid: string
  summary: string
  description?: string
  dtstart: Date
  dtend: Date
  allDay: boolean
}

export interface ParsedFeed {
  events: ICalEvent[]
  error?: string
}

/**
 * Parse an iCal feed URL and extract events
 */
export async function parseICalFeed(url: string): Promise<ParsedFeed> {
  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'text/calendar, application/calendar+json, */*'
      }
    })

    if (!response.ok) {
      return {
        events: [],
        error: `Failed to fetch feed: ${response.status} ${response.statusText}`
      }
    }

    const text = await response.text()
    return parseICalText(text)
  } catch (error) {
    return {
      events: [],
      error: `Failed to fetch feed: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

/**
 * Parse iCal text content
 */
export function parseICalText(icalText: string): ParsedFeed {
  const events: ICalEvent[] = []
  const lines = icalText.split(/\r?\n/)

  let currentEvent: Partial<ICalEvent> | null = null

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]

    // Handle line continuation (lines starting with space or tab)
    while (i + 1 < lines.length && (lines[i + 1].startsWith(' ') || lines[i + 1].startsWith('\t'))) {
      line += lines[i + 1].substring(1)
      i++
    }

    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) continue

    const fullKey = line.substring(0, colonIndex)
    const value = line.substring(colonIndex + 1)

    // Extract key without parameters (e.g., DTSTART;VALUE=DATE becomes DTSTART)
    const key = fullKey.split(';')[0].toUpperCase()

    if (key === 'BEGIN' && value.toUpperCase() === 'VEVENT') {
      currentEvent = {}
    } else if (key === 'END' && value.toUpperCase() === 'VEVENT') {
      if (currentEvent && currentEvent.uid && currentEvent.summary && currentEvent.dtstart) {
        // Default dtend to dtstart if not provided
        if (!currentEvent.dtend) {
          currentEvent.dtend = currentEvent.dtstart
        }
        events.push(currentEvent as ICalEvent)
      }
      currentEvent = null
    } else if (currentEvent) {
      switch (key) {
        case 'UID':
          currentEvent.uid = value
          break
        case 'SUMMARY':
          currentEvent.summary = unescapeICalValue(value)
          break
        case 'DESCRIPTION':
          currentEvent.description = unescapeICalValue(value)
          break
        case 'DTSTART':
          const startResult = parseICalDate(value, fullKey)
          currentEvent.dtstart = startResult.date
          currentEvent.allDay = startResult.allDay
          break
        case 'DTEND':
          currentEvent.dtend = parseICalDate(value, fullKey).date
          break
      }
    }
  }

  return { events }
}

/**
 * Parse iCal date/datetime value
 */
function parseICalDate(value: string, fullKey: string): { date: Date; allDay: boolean } {
  // Check for VALUE=DATE parameter (all-day event)
  const isAllDay = fullKey.toUpperCase().includes('VALUE=DATE') && !fullKey.toUpperCase().includes('VALUE=DATE-TIME')

  // Remove timezone ID if present (we'll use local timezone)
  const dateStr = value

  if (isAllDay || dateStr.length === 8) {
    // All-day event: YYYYMMDD
    const year = parseInt(dateStr.substring(0, 4))
    const month = parseInt(dateStr.substring(4, 6)) - 1
    const day = parseInt(dateStr.substring(6, 8))
    return {
      date: new Date(year, month, day),
      allDay: true
    }
  } else {
    // Date-time: YYYYMMDDTHHMMSS or YYYYMMDDTHHMMSSZ
    const year = parseInt(dateStr.substring(0, 4))
    const month = parseInt(dateStr.substring(4, 6)) - 1
    const day = parseInt(dateStr.substring(6, 8))
    const hour = parseInt(dateStr.substring(9, 11)) || 0
    const minute = parseInt(dateStr.substring(11, 13)) || 0
    const second = parseInt(dateStr.substring(13, 15)) || 0

    // If ends with Z, it's UTC
    if (dateStr.endsWith('Z')) {
      return {
        date: new Date(Date.UTC(year, month, day, hour, minute, second)),
        allDay: false
      }
    }

    // Otherwise treat as local time
    return {
      date: new Date(year, month, day, hour, minute, second),
      allDay: false
    }
  }
}

/**
 * Unescape iCal text values
 */
function unescapeICalValue(value: string): string {
  return value
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
}

/**
 * Validate an iCal feed URL
 */
export async function validateFeedUrl(url: string): Promise<{ valid: boolean; error?: string; eventCount?: number }> {
  try {
    new URL(url) // Validate URL format
  } catch {
    return { valid: false, error: 'Invalid URL format' }
  }

  const result = await parseICalFeed(url)

  if (result.error) {
    return { valid: false, error: result.error }
  }

  return {
    valid: true,
    eventCount: result.events.length
  }
}
