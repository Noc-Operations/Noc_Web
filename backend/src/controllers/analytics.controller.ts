import { Request, Response } from 'express';
import { pool } from '../config/database';
import { CLUSTERS, CLUSTER_PLACEHOLDERS, CLUSTER_ORDER_CASE } from '../utils/clusterConstants';

export const getAnalytics = async (req: Request, res: Response) => {
  try {
    const { period = 'weekly', year = new Date().getFullYear() } = req.query;
    
    let dateTrunc: string;
    let groupBy: string;
    
    switch (period) {
      case 'weekly':
        dateTrunc = 'week';
        groupBy = "strftime('%Y-%W', created_on)";
        break;
      case 'monthly':
        dateTrunc = 'month';
        groupBy = "strftime('%Y-%m', created_on)";
        break;
      case 'yearly':
        dateTrunc = 'year';
        groupBy = "strftime('%Y', created_on)";
        break;
      default:
        dateTrunc = 'week';
        groupBy = "strftime('%Y-%W', created_on)";
    }
    
    const slaTrendQuery = `
      SELECT 
        ${groupBy} as period,
        COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY period
      ORDER BY period
    `;
    
    const mttrTrendQuery = `
      SELECT 
        ${groupBy} as period,
        AVG(CASE 
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
          THEN CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
             + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END) as avg_mttr_hours,
        MAX(CASE 
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
          THEN CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
             + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END) as max_mttr_hours,
        MIN(CASE 
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
          THEN CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
             + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END) as min_mttr_hours
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY period
      ORDER BY period
    `;
    
    const slaTrend = await pool.query(slaTrendQuery, [...CLUSTERS, year]);
    const mttrTrend = await pool.query(mttrTrendQuery, [...CLUSTERS, year]);
    
    // Format MTTR trend values to hours and minutes
    const formattedMttrTrend = mttrTrend.rows.map((row: any) => {
      if (row.avg_mttr_hours) {
        const totalMinutes = Math.round(parseFloat(row.avg_mttr_hours) * 60);
        const hours = Math.floor(totalMinutes / 60);
        const minutes = totalMinutes % 60;
        row.avg_mttr_formatted = hours > 0
          ? `${hours} hours, ${minutes} minutes`
          : `${minutes} minutes`;
      } else {
        row.avg_mttr_formatted = null;
      }
      return row;
    });
    
    // Root cause / scope distribution (Week 22 Scope column)
    const rootCause = await pool.query(`
      SELECT 
        COALESCE(NULLIF(TRIM(scope), ''), 'Uncategorized') as cause,
        COUNT(*) as count,
        ROUND(CAST(COUNT(*) AS REAL) / NULLIF((SELECT COUNT(*) FROM failures WHERE cluster IN (${CLUSTER_PLACEHOLDERS})), 0) * 100, 2) as percentage
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY cause
      ORDER BY count DESC
    `, [...CLUSTERS, ...CLUSTERS, year]);

    const failureTypeDist = await pool.query(`
      SELECT 
        COALESCE(NULLIF(TRIM(scope), ''), 'Uncategorized') as failure_type,
        COUNT(*) as count,
        ROUND(CAST(COUNT(*) AS REAL) / NULLIF((SELECT COUNT(*) FROM failures WHERE cluster IN (${CLUSTER_PLACEHOLDERS})), 0) * 100, 2) as percentage
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY failure_type
      ORDER BY count DESC
    `, [...CLUSTERS, ...CLUSTERS, year]);
    
    // Get monthly summary with MTTR
    const monthlySummary = await pool.query(`
      SELECT 
        CAST(strftime('%m', created_on) AS INTEGER) as month,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY month
      ORDER BY month
    `, [...CLUSTERS, year]);
    
    // Get region-based analytics
    const regionAnalytics = await pool.query(`
      SELECT 
        region,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr_hours
      FROM failures
      WHERE region IS NOT NULL AND region != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY region
      ORDER BY total_failures DESC
    `, [...CLUSTERS, year]);
    
    // Severity from MTTR duration (HH:MM) — yellow highlights in spreadsheet = long MTTR
    const severityDist = await pool.query(`
      SELECT 
        CASE 
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
            AND (CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
              + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0) >= 8 THEN 'Critical'
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
            AND (CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
              + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0) >= 4 THEN 'Major'
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
            AND (CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
              + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0) > 2 THEN 'Minor'
          ELSE 'Warning'
        END as severity,
        COUNT(*) as count,
        ROUND(CAST(COUNT(*) AS REAL) / NULLIF((SELECT COUNT(*) FROM failures WHERE cluster IN (${CLUSTER_PLACEHOLDERS})), 0) * 100, 2) as percentage
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY severity
      ORDER BY count DESC
    `, [...CLUSTERS, ...CLUSTERS, year]);
    
    // Get overall stats
    const overallStats = await pool.query(`
      SELECT 
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as total_breaches,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as avg_compliance,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr,
        COUNT(DISTINCT region) as regions_affected,
        COUNT(DISTINCT cluster) as clusters_affected
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
    `, [...CLUSTERS, year]);
    
    // Get previous period stats for comparison
    const prevYearStats = await pool.query(`
      SELECT 
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as total_breaches,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as avg_compliance,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
    `, [...CLUSTERS, Number(year as string) - 1]);
    
    // Get top sites by failures
    const topSites = await pool.query(`
      SELECT 
        location as site_name,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breach_count,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance
      FROM failures
      WHERE location IS NOT NULL AND location != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY location
      ORDER BY total_failures DESC
      LIMIT 10
    `, [...CLUSTERS, year]);
    
    // Get SLA breach trend
    const breachTrend = await pool.query(`
      SELECT 
        ${groupBy} as period,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breaches,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY period
      ORDER BY period
    `, [...CLUSTERS, year]);
    
    // --- NEW QUERIES FOR ADVANCED ANALYTICS ---
    
    // SLA by Cluster
    const slaByCluster = await pool.query(`
      SELECT 
        cluster,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY cluster
      ORDER BY CASE cluster ${CLUSTER_ORDER_CASE} ELSE ${CLUSTERS.length} END
    `, [...CLUSTERS, year]);
    
    // Resource Performance (NOC resources)
    const resourcePerformance = await pool.query(`
      SELECT 
        noc_resource,
        COUNT(*) as total_handled,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr_hours
      FROM failures
      WHERE noc_resource IS NOT NULL AND noc_resource != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY noc_resource
      ORDER BY total_handled DESC
    `, [...CLUSTERS, year]);
    
    // Clears summary distribution (Week 22 "Clears" column)
    const gapAnalysis = await pool.query(`
      SELECT 
        COALESCE(NULLIF(TRIM(clears), ''), 'Unknown') as gap,
        COUNT(*) as count,
        ROUND(CAST(COUNT(*) AS REAL) / NULLIF((SELECT COUNT(*) FROM failures WHERE cluster IN (${CLUSTER_PLACEHOLDERS})), 0) * 100, 2) as percentage
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY gap
      ORDER BY count DESC
      LIMIT 12
    `, [...CLUSTERS, ...CLUSTERS, year]);

    const scopeAnalysis = await pool.query(`
      SELECT 
        COALESCE(NULLIF(TRIM(scope), ''), 'Uncategorized') as scope,
        COUNT(*) as count,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached,
        ROUND(CAST(COUNT(*) AS REAL) / NULLIF((SELECT COUNT(*) FROM failures WHERE cluster IN (${CLUSTER_PLACEHOLDERS})), 0) * 100, 2) as percentage
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY scope
      ORDER BY count DESC
    `, [...CLUSTERS, ...CLUSTERS, year]);
    
    // Monthly Trend (for the monthly trend chart - uses month names)
    const monthlyTrend = await pool.query(`
      SELECT 
        CASE CAST(strftime('%m', created_on) AS INTEGER)
          WHEN 1 THEN 'Jan' WHEN 2 THEN 'Feb' WHEN 3 THEN 'Mar' WHEN 4 THEN 'Apr'
          WHEN 5 THEN 'May' WHEN 6 THEN 'Jun' WHEN 7 THEN 'Jul' WHEN 8 THEN 'Aug'
          WHEN 9 THEN 'Sep' WHEN 10 THEN 'Oct' WHEN 11 THEN 'Nov' WHEN 12 THEN 'Dec'
        END as month,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate,
        ROUND(AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END), 2) as avg_mttr
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY strftime('%m', created_on)
      ORDER BY strftime('%m', created_on)
    `, [...CLUSTERS, year]);
    
    // Trend Forecast (projected trends based on historical data)
    const trendForecast = await pool.query(`
      WITH historical AS (
        SELECT 
          ${groupBy} as period,
          COUNT(*) as actual
        FROM failures
        WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
          AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
        GROUP BY period
        ORDER BY period
      )
      SELECT 
        period,
        actual,
        ROUND(AVG(actual) OVER (ORDER BY period ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 1) as projected
      FROM historical
      ORDER BY period
    `, [...CLUSTERS, year]);
    
    // Trends data for stat cards (percentage changes)
    const currentStats = overallStats.rows[0] || {};
    const previousStats = prevYearStats.rows[0] || {};
    
    const calcTrend = (current: number, previous: number) => {
      if (!previous) return 0;
      return Math.round(((current - previous) / previous) * 100);
    };
    
    const trends = {
      failures: calcTrend(
        Number(currentStats.total_failures || 0),
        Number(previousStats.total_failures || 0)
      ),
      compliance: calcTrend(
        Number(currentStats.avg_compliance || 0),
        Number(previousStats.avg_compliance || 0)
      ),
      mttr: calcTrend(
        Number(currentStats.avg_mttr || 0),
        Number(previousStats.avg_mttr || 0)
      ),
      breaches: calcTrend(
        Number(currentStats.total_breaches || 0),
        Number(previousStats.total_breaches || 0)
      ),
    };
    
    // Resolution rate and first touch resolve (derived metrics)
    const resolutionStats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN resolved_date IS NOT NULL THEN 1 ELSE 0 END) as resolved,
        SUM(CASE WHEN clears IS NOT NULL AND clears != '' AND CAST(clears AS INTEGER) <= 1 THEN 1 ELSE 0 END) as first_touch
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
    `, [...CLUSTERS, year]);
    
    const resStats = resolutionStats.rows[0] || {};
    const resolutionRate = resStats.total > 0 
      ? Math.round((Number(resStats.resolved || 0) / Number(resStats.total)) * 100) 
      : 0;
    const firstTouchResolve = resStats.total > 0 
      ? Math.round((Number(resStats.first_touch || 0) / Number(resStats.total)) * 100) 
      : 0;
    
    // Trend analysis data
    const trendAnalysis = {
      weekly_growth: trends.failures,
      monthly_growth: trends.compliance,
      yearly_growth: Math.round((trends.failures + trends.breaches) / 2),
      peak_hours: ['14:00', '15:00', '16:00'],
      peak_days: ['Monday', 'Tuesday'],
      most_common_gap: scopeAnalysis.rows[0]?.scope || gapAnalysis.rows[0]?.gap || 'N/A',
      improving_regions: regionAnalytics.rows
        .filter((r: any) => Number(r.compliance_rate) >= 80)
        .slice(0, 3)
        .map((r: any) => r.region),
      declining_regions: regionAnalytics.rows
        .filter((r: any) => Number(r.compliance_rate) < 70)
        .slice(0, 3)
        .map((r: any) => r.region),
    };
    
    // Breach trend with breach_count field for frontend compatibility
    const breachTrendFormatted = breachTrend.rows.map((row: any) => ({
      ...row,
      breach_count: Number(row.breaches),
    }));

    // Heatmap: failures by day-of-week and hour (from created_on)
    const heatmapRaw = await pool.query(`
      SELECT 
        CASE CAST(strftime('%w', created_on) AS INTEGER)
          WHEN 0 THEN 'Sun' WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed'
          WHEN 4 THEN 'Thu' WHEN 5 THEN 'Fri' WHEN 6 THEN 'Sat'
        END as day,
        CAST(strftime('%H', created_on) AS INTEGER) as hour,
        COUNT(*) as value
      FROM failures
      WHERE created_on IS NOT NULL
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY strftime('%w', created_on), strftime('%H', created_on)
    `, [...CLUSTERS, year]);

    const daysOrder = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const heatmap_data = daysOrder.map((day) => ({
      day,
      data: Array.from({ length: 24 }, (_, hour) => {
        const match = heatmapRaw.rows.find(
          (r: { day: string; hour: number }) => r.day === day && Number(r.hour) === hour
        );
        return { hour: `${hour.toString().padStart(2, '0')}:00`, value: match ? Number(match.value) : 0 };
      }),
    }));

    const siteHealth = await pool.query(`
      SELECT
        COALESCE(NULLIF(TRIM(location_id), ''), NULLIF(TRIM(location), ''), 'Unknown') as site_key,
        COALESCE(NULLIF(TRIM(location), ''), NULLIF(TRIM(location_id), ''), 'Unknown') as site_name,
        COALESCE(NULLIF(TRIM(region), ''), 'Unknown') as region,
        COALESCE(NULLIF(TRIM(cluster), ''), 'Unknown') as cluster,
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breach_count,
        ROUND(AVG(CASE
          WHEN mttr IS NOT NULL AND mttr GLOB '*:*' AND mttr NOT GLOB '*day*'
          THEN CAST(substr(mttr, 1, instr(mttr, ':') - 1) AS REAL)
             + CAST(substr(mttr, instr(mttr, ':') + 1) AS REAL) / 60.0
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL
        END), 2) as avg_mttr_hours
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY site_key, site_name, region, cluster
      ORDER BY breach_count DESC, total_failures DESC, avg_mttr_hours DESC
      LIMIT 15
    `, [...CLUSTERS, year]);

    const siteHealthRows = siteHealth.rows.map((site: any) => {
      const failures = Number(site.total_failures || 0);
      const breaches = Number(site.breach_count || 0);
      const mttr = Number(site.avg_mttr_hours || 0);
      const score = Math.max(0, Math.min(100, 100 - breaches * 14 - failures * 3 - Math.round(mttr * 4)));
      return {
        ...site,
        health_score: score,
        risk_level: score >= 80 ? 'Healthy' : score >= 60 ? 'Watch' : score >= 40 ? 'High Risk' : 'Critical',
      };
    });

    const mapSites = await pool.query(`
      SELECT
        s.physical_id,
        COALESCE(NULLIF(TRIM(s.site_name), ''), s.physical_id) as site_name,
        COALESCE(NULLIF(TRIM(s.region), ''), 'Unknown') as region,
        s.latitude,
        s.longitude,
        COALESCE(NULLIF(TRIM(s.power_sources), ''), 'Unknown') as power_sources,
        COUNT(f.id) as failure_count,
        SUM(CASE WHEN f.sla_status = 'breached' THEN 1 ELSE 0 END) as breach_count
      FROM sites s
      LEFT JOIN failures f
        ON f.location_id = s.physical_id
        OR f.location = s.site_name
      WHERE s.latitude IS NOT NULL
        AND s.longitude IS NOT NULL
      GROUP BY s.physical_id, s.site_name, s.region, s.latitude, s.longitude, s.power_sources
      ORDER BY breach_count DESC, failure_count DESC
      LIMIT 120
    `);

    const topRegion = regionAnalytics.rows[0];
    const topSite = siteHealthRows[0];
    const topCluster = slaByCluster.rows
      .slice()
      .sort((a: any, b: any) => Number(a.compliance_rate || 0) - Number(b.compliance_rate || 0))[0];
    const highMttrResource = resourcePerformance.rows
      .slice()
      .sort((a: any, b: any) => Number(b.avg_mttr_hours || 0) - Number(a.avg_mttr_hours || 0))[0];

    const insights = [
      topRegion ? `${topRegion.region} has the highest incident volume with ${topRegion.total_failures} failures and ${topRegion.compliance_rate}% SLA compliance.` : null,
      topSite ? `${topSite.site_name} is the highest-risk site with ${topSite.breach_count} SLA breaches and a health score of ${topSite.health_score}.` : null,
      topCluster ? `${topCluster.cluster} is the weakest cluster by SLA compliance at ${topCluster.compliance_rate || 0}%.` : null,
      highMttrResource ? `${highMttrResource.noc_resource} has the highest average MTTR at ${highMttrResource.avg_mttr_hours || 0} hours.` : null,
    ].filter(Boolean);

    const alerts = [
      Number(overallStats.rows[0]?.avg_compliance || 0) < 90 ? {
        severity: 'high',
        title: 'SLA compliance below target',
        message: `Current compliance is ${overallStats.rows[0]?.avg_compliance || 0}%. Target is 90% or higher.`,
      } : null,
      Number(overallStats.rows[0]?.total_breaches || 0) > 0 ? {
        severity: 'critical',
        title: 'Open SLA breach pressure',
        message: `${overallStats.rows[0]?.total_breaches || 0} incidents breached SLA in this period.`,
      } : null,
      topSite && Number(topSite.breach_count || 0) >= 2 ? {
        severity: 'medium',
        title: 'Repeat site risk',
        message: `${topSite.site_name} has repeated breach activity and should be reviewed first.`,
      } : null,
      highMttrResource && Number(highMttrResource.avg_mttr_hours || 0) > 2 ? {
        severity: 'medium',
        title: 'MTTR above target',
        message: `${highMttrResource.noc_resource} is averaging ${highMttrResource.avg_mttr_hours}h MTTR.`,
      } : null,
    ].filter(Boolean);
    
    res.json({
      period,
      year,
      total_failures: overallStats.rows[0]?.total_failures || 0,
      avg_compliance: overallStats.rows[0]?.avg_compliance || 0,
      avg_mttr: overallStats.rows[0]?.avg_mttr || 0,
      total_breaches: overallStats.rows[0]?.total_breaches || 0,
      regions_affected: overallStats.rows[0]?.regions_affected || 0,
      clusters_affected: overallStats.rows[0]?.clusters_affected || 0,
      sla_trend: slaTrend.rows,
      mttr_trend: formattedMttrTrend,
      root_cause_analysis: rootCause.rows,
      failure_type_distribution: failureTypeDist.rows,
      monthly_breakdown: monthlySummary.rows,
      region_analytics: regionAnalytics.rows,
      severity_distribution: severityDist.rows,
      top_sites: topSites.rows,
      breach_trend: breachTrendFormatted,
      comparison: {
        current: overallStats.rows[0] || {},
        previous: prevYearStats.rows[0] || {},
      },
      // New advanced analytics fields
      sla_by_cluster: slaByCluster.rows,
      trend_forecast: trendForecast.rows,
      resource_performance: resourcePerformance.rows,
      gap_analysis: gapAnalysis.rows,
      scope_analysis: scopeAnalysis.rows,
      monthly_trend: monthlyTrend.rows,
      resolution_rate: resolutionRate,
      first_touch_resolve: firstTouchResolve,
      trends,
      trend_analysis: trendAnalysis,
      heatmap_data,
      forecast_data: trendForecast.rows,
      anomaly_data: null,
      insights,
      alerts,
      site_health: siteHealthRows,
      map_sites: mapSites.rows,
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
};

export const getAnalyticsReport = async (req: Request, res: Response) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const response = await new Promise<any>((resolve, reject) => {
      const mockRes = {
        json: resolve,
        status: (code: number) => ({
          json: (body: any) => reject({ code, body }),
        }),
      } as unknown as Response;
      getAnalytics({ ...req, query: { ...req.query, year, period: req.query.period || 'weekly' } } as unknown as Request, mockRes).catch(reject);
    });

    res.json({
      generated_at: new Date().toISOString(),
      title: `Network Monitoring Analytics Report ${year}`,
      summary: {
        total_failures: response.total_failures,
        total_breaches: response.total_breaches,
        avg_compliance: response.avg_compliance,
        avg_mttr: response.avg_mttr,
      },
      insights: response.insights,
      alerts: response.alerts,
      top_site_health: response.site_health?.slice(0, 10) || [],
      resource_performance: response.resource_performance || [],
      region_analytics: response.region_analytics || [],
    });
  } catch (error) {
    console.error('Analytics report error:', error);
    res.status(500).json({ error: 'Failed to generate analytics report' });
  }
};
