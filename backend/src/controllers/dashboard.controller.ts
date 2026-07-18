import { Request, Response } from 'express';
import { pool } from '../config/database';

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const sitesResult = await pool.query(`
      SELECT COUNT(*) as total_sites FROM sites
    `);

    const failuresResult = await pool.query(`
      SELECT 
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_count,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN resolved_date IS NULL THEN 1 ELSE 0 END) as unresolved,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 1) as sla_compliance,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 1) as avg_mttr_hours
      FROM failures
    `);

    const recentBreaches = await pool.query(`
      SELECT COUNT(*) as count
      FROM failures
      WHERE sla_status = 'breached'
        AND created_on >= datetime('now', '-7 days')
    `);

    const overview = failuresResult.rows[0] || {};
    const avgMttrHours = parseFloat(overview.avg_mttr_hours) || 0;
    const avgMttrMinutes = Math.round(avgMttrHours * 60);

    res.json({
      total_sites: parseInt(sitesResult.rows[0]?.total_sites || '0', 10),
      active_failures: parseInt(overview.unresolved || overview.breached_count || '0', 10),
      total_failures: parseInt(overview.total_failures || '0', 10),
      breached_count: parseInt(overview.breached_count || '0', 10),
      within_sla: parseInt(overview.within_sla || '0', 10),
      sla_compliance: parseFloat(overview.sla_compliance || '0'),
      avg_mttr_hours: avgMttrHours,
      avg_response_time: avgMttrMinutes,
      recent_breaches_7d: parseInt(recentBreaches.rows[0]?.count || '0', 10),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard statistics' });
  }
};
