/** Week 22 spreadsheet format — canonical column headers for uploads */
export const WEEK22_FAILURE_HEADERS = [
  'Number',
  'Location ID',
  'Location',
  'Created On',
  'Resolved Date/Time',
  'MTTR',
  'Ticket Clears',
  'Region',
  'Cluster',
  'Noc',
  'Gap',
  'Clears',
  'Scope',
] as const;

/** SLA breach when MTTR (resolution time) exceeds 2 hours */
export const SLA_THRESHOLD_HOURS = 2;

const HEADER_ALIASES: Record<string, string[]> = {
  Number: ['number', 'ticket', 'inc'],
  'Location ID': ['location id', 'location_id', 'location', 'site id'],
  Location: ['location name', 'location_1', 'location.1', 'site name', 'site'],
  'Created On': ['created on', 'created', 'opened'],
  'Resolved Date/Time': ['resolved date/time', 'resolved date/time', 'resolved date', 'resolved datetime', 'resolved'],
  MTTR: ['mttr', 'mt', 'duration', 'mean time', 'oss duration'],
  'Ticket Clears': ['ticket clears', 'ticket clears (findings)', 'findings', 'resolution notes'],
  Region: ['region', 'region (broad)', 'main region'],
  Cluster: ['cluster', 'region_1', 'region.1', 'region (sub-area)', 'sub-region', 'sub region', 'locality'],
  Noc: ['noc', 'noc resource', 'noc_resource'],
  Gap: ['gap', 'g', 'group'],
  Clears: ['clears', 'clears (summary)', 'clear summary'],
  Scope: ['scope', 'scope (categorization)', 'category', 'failure type'],
};

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Map file headers to canonical Week 22 names */
export function mapHeaders(fileHeaders: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const used = new Set<string>();

  for (const canonical of WEEK22_FAILURE_HEADERS) {
    const aliases = HEADER_ALIASES[canonical] || [canonical.toLowerCase()];
    for (const fileHeader of fileHeaders) {
      if (used.has(fileHeader)) continue;
      const norm = normalizeHeader(fileHeader);
      if (aliases.includes(norm) || norm === canonical.toLowerCase()) {
        mapping[fileHeader] = canonical;
        used.add(fileHeader);
        break;
      }
    }
  }

  // Second "Location" column without ID in name → full site name
  const locationCols = fileHeaders.filter((h) => normalizeHeader(h) === 'location' && !used.has(h));
  if (locationCols.length >= 2) {
    if (!Object.values(mapping).includes('Location ID')) {
      mapping[locationCols[0]] = 'Location ID';
      used.add(locationCols[0]);
    }
    mapping[locationCols[1]] = 'Location';
    used.add(locationCols[1]);
  }

  // Second "Region" → Cluster when Cluster not matched
  const regionCols = fileHeaders.filter((h) => normalizeHeader(h).startsWith('region') && !used.has(h));
  if (!Object.values(mapping).includes('Cluster') && regionCols.length >= 2) {
    const mappedRegion = regionCols.find((h) => mapping[h] === 'Region');
    const unmapped = regionCols.filter((h) => h !== mappedRegion);
    if (unmapped[0]) {
      mapping[unmapped[0]] = 'Cluster';
      used.add(unmapped[0]);
    }
  }

  return mapping;
}

export function validateWeek22Headers(fileHeaders: string[]): {
  valid: boolean;
  missingHeaders: string[];
  invalidHeaders: string[];
  mapping: Record<string, string>;
} {
  const mapping = mapHeaders(fileHeaders);
  const mappedCanonical = new Set(Object.values(mapping));
  const missingHeaders = WEEK22_FAILURE_HEADERS.filter((h) => !mappedCanonical.has(h));
  const mappedKeys = new Set(Object.keys(mapping));
  const invalidHeaders = fileHeaders.filter((h) => !mappedKeys.has(h));

  return {
    valid: missingHeaders.length === 0,
    missingHeaders,
    invalidHeaders,
    mapping,
  };
}

export function normalizeRow(row: Record<string, unknown>, mapping: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [fileKey, canonical] of Object.entries(mapping)) {
    out[canonical] = String(row[fileKey] ?? '').trim();
  }
  return out;
}

/** Parse MTTR / duration: "08:18", "1:30", Excel fractions, or legacy "2 days, 4:42:00" */
export function parseDurationToHours(duration: string | null | undefined): number {
  if (!duration) return 0;
  const raw = String(duration).trim();
  if (!raw) return 0;

  const daysMatch = raw.match(/(\d+)\s*days?,\s*/i);
  let remainder = raw;
  let totalHours = 0;
  if (daysMatch) {
    totalHours += parseInt(daysMatch[1], 10) * 24;
    remainder = raw.replace(daysMatch[0], '').trim();
  }

  if (remainder.includes(':')) {
    const parts = remainder.split(':').map((p) => parseInt(p, 10) || 0);
    if (parts.length >= 3) {
      totalHours += parts[0] + parts[1] / 60 + parts[2] / 3600;
    } else if (parts.length === 2) {
      totalHours += parts[0] + parts[1] / 60;
    } else if (parts.length === 1) {
      totalHours += parts[0];
    }
    return totalHours;
  }

  const asNum = parseFloat(raw);
  if (!isNaN(asNum) && asNum > 0 && asNum < 1) {
    return asNum * 24;
  }

  return totalHours;
}

export function computeSlaStatus(mtOrDuration: string | null | undefined): 'within' | 'breached' {
  const hours = parseDurationToHours(mtOrDuration);
  return hours > SLA_THRESHOLD_HOURS ? 'breached' : 'within';
}

/** Parse DD/MM/YY HH:MM or Excel date serial */
export function parseSpreadsheetDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date && !isNaN(value.getTime())) {
    return value.toISOString().replace('T', ' ').slice(0, 19);
  }

  if (typeof value === 'number' && value > 30000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(excelEpoch.getTime() + value * 86400000);
    if (!isNaN(d.getTime())) {
      return d.toISOString().replace('T', ' ').slice(0, 19);
    }
  }

  const str = String(value).trim();
  const match = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (match) {
    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    let year = parseInt(match[3], 10);
    if (year < 100) year += 2000;
    const hour = match[4] ? parseInt(match[4], 10) : 0;
    const minute = match[5] ? parseInt(match[5], 10) : 0;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${year}-${pad(month)}-${pad(day)} ${pad(hour)}:${pad(minute)}:00`;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().replace('T', ' ').slice(0, 19);
  }

  return str;
}

export function durationMinutesFromMt(mt: string | null | undefined): number {
  return Math.round(parseDurationToHours(mt) * 60);
}
