import { Request, Response } from 'express';
import multer from 'multer';
import XLSX from 'xlsx';
import { pool } from '../config/database';
import {
  WEEK22_FAILURE_HEADERS,
  validateWeek22Headers,
  normalizeRow,
  computeSlaStatus,
  parseSpreadsheetDate,
} from '../utils/failureFormat';
import { CLUSTERS } from '../utils/clusterConstants';

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

export const validateHeaders = [
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];

      if (data.length === 0) {
        return res.status(400).json({ error: 'File is empty' });
      }

      const fileHeaders = Object.keys(data[0]);
      const validation = validateWeek22Headers(fileHeaders);
      const qualityIssues: Record<string, number> = {
        duplicate_tickets: 0,
        missing_ticket_id: 0,
        missing_region: 0,
        missing_cluster: 0,
        unknown_cluster: 0,
        invalid_created_date: 0,
        invalid_resolved_date: 0,
        suspicious_mttr: 0,
      };
      const seenTickets = new Set<string>();
      const issueSamples: { row: number; issue: string; value?: string }[] = [];

      if (validation.valid) {
        data.forEach((rawRow, index) => {
          const row = normalizeRow(rawRow, validation.mapping);
          const ticketId = String(row['Number'] || '').trim();
          const cluster = String(row['Cluster'] || '').trim();
          const region = String(row['Region'] || '').trim();
          const created = row['Created On'];
          const resolved = row['Resolved Date/Time'];
          const mttr = String(row['MTTR'] || '').trim();
          const rowNumber = index + 2;

          const addIssue = (key: keyof typeof qualityIssues, issue: string, value?: string) => {
            qualityIssues[key]++;
            if (issueSamples.length < 12) issueSamples.push({ row: rowNumber, issue, value });
          };

          if (!ticketId) {
            addIssue('missing_ticket_id', 'Missing ticket ID');
          } else if (seenTickets.has(ticketId)) {
            addIssue('duplicate_tickets', 'Duplicate ticket in file', ticketId);
          } else {
            seenTickets.add(ticketId);
          }

          if (!region) addIssue('missing_region', 'Missing region');
          if (!cluster) {
            addIssue('missing_cluster', 'Missing cluster');
          } else if (!(CLUSTERS as readonly string[]).includes(cluster)) {
            addIssue('unknown_cluster', 'Unknown cluster', cluster);
          }

          if (created && !parseSpreadsheetDate(created)) addIssue('invalid_created_date', 'Invalid created date', String(created));
          if (resolved && !parseSpreadsheetDate(resolved)) addIssue('invalid_resolved_date', 'Invalid resolved date', String(resolved));
          if (mttr && mttr.includes(':')) {
            const [hours, minutes] = mttr.split(':').map((part) => Number(part));
            if (!Number.isFinite(hours) || !Number.isFinite(minutes) || minutes >= 60 || hours > 72) {
              addIssue('suspicious_mttr', 'Suspicious MTTR value', mttr);
            }
          }
        });
      }

      res.json({
        valid: validation.valid,
        missingHeaders: validation.missingHeaders,
        invalidHeaders: validation.invalidHeaders,
        detectedHeaders: fileHeaders,
        expectedHeaders: [...WEEK22_FAILURE_HEADERS],
        headerMapping: validation.mapping,
        quality: {
          rowCount: data.length,
          issueCounts: qualityIssues,
          issueSamples,
          readyForImport: validation.valid && Object.values(qualityIssues).every((count) => count === 0),
        },
        message: validation.valid
          ? 'File headers match Week 22 failure format'
          : `Missing required columns: ${validation.missingHeaders.join(', ')}`,
      });
    } catch (error) {
      console.error('Header validation error:', error);
      res.status(500).json({ error: 'Failed to validate file headers' });
    }
  },
];

export const uploadFailures = [
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];

      if (data.length === 0) {
        return res.status(400).json({ error: 'File is empty' });
      }

      const fileHeaders = Object.keys(data[0]);
      const validation = validateWeek22Headers(fileHeaders);

      if (!validation.valid) {
        return res.status(400).json({
          error: 'Invalid file format. File must match Week 22 failure spreadsheet columns.',
          valid: false,
          missingHeaders: validation.missingHeaders,
          invalidHeaders: validation.invalidHeaders,
          detectedHeaders: fileHeaders,
          expectedHeaders: [...WEEK22_FAILURE_HEADERS],
          message: `Missing required columns: ${validation.missingHeaders.join(', ')}`,
        });
      }

      let inserted = 0;
      let skipped = 0;
      const errors: { row: string; error: string }[] = [];

      for (const rawRow of data) {
        try {
          const row = normalizeRow(rawRow, validation.mapping);
          const ticketId = row['Number'];
          if (!ticketId) continue;

          const existing = await pool.query('SELECT id FROM failures WHERE ticket_id = $1', [ticketId]);
          if (existing.rows.length > 0) {
            skipped++;
            continue;
          }

          const mttr = row['MTTR'];
          const slaStatus = computeSlaStatus(mttr);
          const gap = row['Gap'] || 'None';

          await pool.query(
            `INSERT INTO failures (
              ticket_id, location_id, location, created_on, resolved_date,
              oss_duration, mttr, sla_status, resolution_notes, clears,
              cluster, region, noc_resource, gap, scope, msp_comments,
              accept_deny, region_cvl
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
            [
              ticketId,
              row['Location ID'],
              row['Location'],
              parseSpreadsheetDate(row['Created On']),
              parseSpreadsheetDate(row['Resolved Date/Time']),
              mttr,
              mttr,
              slaStatus,
              row['Ticket Clears'],
              row['Clears'],
              row['Cluster'],
              row['Region'],
              row['Noc'],
              gap === 'None' ? 'None' : gap,
              row['Scope'],
              'Week 22 upload',
              '',
              row['Cluster'],
            ]
          );
          inserted++;
        } catch (rowError) {
          errors.push({
            row: String(rawRow[Object.keys(rawRow)[0]] || 'unknown'),
            error: String(rowError),
          });
        }
      }

      res.json({
        message: 'Week 22 failures file processed successfully',
        success: true,
        inserted,
        skipped,
        errors: errors.length,
        errorDetails: errors.slice(0, 10),
        total: data.length,
        failures_imported: inserted,
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to process file' });
    }
  },
];

export const uploadSites = [
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { defval: '' }) as Record<string, unknown>[];

      let inserted = 0;
      let skipped = 0;

      for (const row of data) {
        try {
          const physicalId = String(row['Physical_Id'] || row['#'] || row['Physical ID'] || '').trim();
          if (!physicalId) continue;

          const existing = await pool.query('SELECT id FROM sites WHERE physical_id = $1', [physicalId]);
          if (existing.rows.length > 0) {
            skipped++;
            continue;
          }

          await pool.query(
            `INSERT INTO sites (
              physical_id, site_id, site_name, power_sources, technologies,
              cvl_region, technician1, technician2, supervisor, latitude,
              longitude, classification, region, msp, sfc_fe, sfc_fe_phone,
              handover_date, remarks
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
            [
              physicalId,
              String(row['Physical_Id_SITE_ID'] || row['Site ID'] || '').trim(),
              String(row['Site name'] || row['Site Name'] || '').trim(),
              String(row['Power Sources (KPLC, DG, Solar)'] || row['Power Sources'] || '').trim(),
              String(row['Technologies'] || '').trim(),
              String(row['CVL Region'] || '').trim(),
              String(row['Technician 1'] || '').trim(),
              String(row['Technician 2'] || '').trim(),
              String(row['Supervisor'] || '').trim(),
              row['LATITUDE_DEC'] || row['Latitude'] ? parseFloat(String(row['LATITUDE_DEC'] || row['Latitude'])) : null,
              row['LONGITUDE_DEC'] || row['Longitude'] ? parseFloat(String(row['LONGITUDE_DEC'] || row['Longitude'])) : null,
              String(row['Classification'] || '').trim(),
              String(row['Region'] || '').trim(),
              String(row['MSP'] || '').trim(),
              String(row['SFC FE'] || '').trim(),
              String(row['SFC FE Phone NO:'] || row['SFC FE Phone'] || '').trim(),
              row['Handover Date'] || null,
              String(row['Remarks'] || '').trim(),
            ]
          );
          inserted++;
        } catch (rowError) {
          console.error('Row error:', rowError);
        }
      }

      res.json({
        message: 'File processed successfully',
        success: true,
        inserted,
        skipped,
        total: data.length,
        sites_imported: inserted,
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ error: 'Failed to process file' });
    }
  },
];
