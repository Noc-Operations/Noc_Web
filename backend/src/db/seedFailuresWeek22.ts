import { pool } from '../config/database';
import { WEEK22_FAILURES } from '../data/week22-failures';
import { computeSlaStatus } from '../utils/failureFormat';

export const seedFailuresWeek22 = async () => {
  await pool.query('DELETE FROM failures');
  console.log('  ✓ Cleared previous failure records');

  for (const f of WEEK22_FAILURES) {
    const slaStatus = computeSlaStatus(f.mttr);
    await pool.query(
      `INSERT INTO failures (
        ticket_id, location_id, location, created_on, resolved_date,
        oss_duration, mttr, sla_status, resolution_notes, clears,
        cluster, region, noc_resource, gap, scope, msp_comments,
        accept_deny, region_cvl
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        f.ticket_id,
        f.location_id,
        f.location,
        f.created_on,
        f.resolved_date,
        f.mttr,
        f.mttr,
        slaStatus,
        f.resolution_notes,
        f.clears,
        f.cluster,
        f.region,
        f.noc_resource,
        f.gap,
        f.scope,
        f.msp_comments,
        '',
        f.cluster,
      ]
    );
  }

  console.log(`  ✓ Seeded ${WEEK22_FAILURES.length} Week 22 failure records`);
};
