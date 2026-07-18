import { Request, Response } from 'express';
import { pool } from '../config/database';
import { Failure, FailureQueryParams } from '../models/Failure';
import { CLUSTERS, CLUSTER_PLACEHOLDERS, CLUSTER_ORDER_CASE } from '../utils/clusterConstants';

export const getFailures = async (req: Request, res: Response) => {
  try {
    const {
      page = 1,
      limit = 50,
      search = '',
      sla_status,
      region,
      cluster,
      gap,
      scope,
      accept_deny,
      noc_resource,
      region_cvl,
      start_date,
      end_date,
      sort = 'desc',
      sort_field = 'created_on',
    }: any = req.query;
    
    const offset = (Number(page) - 1) * Number(limit);
    let query = `
      SELECT f.*
      FROM failures f
      WHERE 1=1
    `;

    const params: any[] = [];
    let paramIndex = 1;
    
    if (search) {
      query += ` AND (
        f.ticket_id ILIKE $${paramIndex} OR 
        f.location ILIKE $${paramIndex + 1} OR 
        f.resolution_notes ILIKE $${paramIndex + 2} OR
        f.msp_comments ILIKE $${paramIndex + 3} OR
        f.gap ILIKE $${paramIndex + 4}
      )`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      paramIndex += 5;
    }
    
    if (sla_status) {
      query += ` AND f.sla_status = $${paramIndex}`;
      params.push(sla_status);
      paramIndex++;
    }
    
    if (region) {
      query += ` AND f.region = $${paramIndex}`;
      params.push(region);
      paramIndex++;
    }
    
    if (cluster) {
      query += ` AND f.cluster = $${paramIndex}`;
      params.push(cluster);
      paramIndex++;
    }
    
    if (gap) {
      query += ` AND f.gap = $${paramIndex}`;
      params.push(gap);
      paramIndex++;
    }
    
    if (scope) {
      query += ` AND f.scope = $${paramIndex}`;
      params.push(scope);
      paramIndex++;
    }
    
    if (accept_deny) {
      query += ` AND f.accept_deny = $${paramIndex}`;
      params.push(accept_deny);
      paramIndex++;
    }
    
    if (noc_resource) {
      query += ` AND f.noc_resource ILIKE $${paramIndex}`;
      params.push(`%${noc_resource}%`);
      paramIndex++;
    }
    
    if (region_cvl) {
      query += ` AND f.region_cvl ILIKE $${paramIndex}`;
      params.push(`%${region_cvl}%`);
      paramIndex++;
    }
    
    if (start_date) {
      query += ` AND f.created_on >= $${paramIndex}`;
      params.push(start_date);
      paramIndex++;
    }
    
    if (end_date) {
      query += ` AND f.created_on <= $${paramIndex}`;
      params.push(end_date);
      paramIndex++;
    }
    
    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM failures f WHERE 1=1';
    const countParams: any[] = [];
    let countParamIndex = 1;
    
    if (search) {
      countQuery += ` AND (
        f.ticket_id ILIKE $${countParamIndex} OR 
        f.location ILIKE $${countParamIndex + 1} OR 
        f.resolution_notes ILIKE $${countParamIndex + 2} OR
        f.msp_comments ILIKE $${countParamIndex + 3} OR
        f.gap ILIKE $${countParamIndex + 4}
      )`;
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
      countParamIndex += 5;
    }
    
    if (sla_status) {
      countQuery += ` AND f.sla_status = $${countParamIndex}`;
      countParams.push(sla_status);
      countParamIndex++;
    }
    
    if (region) {
      countQuery += ` AND f.region = $${countParamIndex}`;
      countParams.push(region);
      countParamIndex++;
    }
    
    if (cluster) {
      countQuery += ` AND f.cluster = $${countParamIndex}`;
      countParams.push(cluster);
      countParamIndex++;
    }
    
    if (gap) {
      countQuery += ` AND f.gap = $${countParamIndex}`;
      countParams.push(gap);
      countParamIndex++;
    }
    
    if (scope) {
      countQuery += ` AND f.scope = $${countParamIndex}`;
      countParams.push(scope);
      countParamIndex++;
    }
    
    if (accept_deny) {
      countQuery += ` AND f.accept_deny = $${countParamIndex}`;
      countParams.push(accept_deny);
      countParamIndex++;
    }
    
    if (noc_resource) {
      countQuery += ` AND f.noc_resource ILIKE $${countParamIndex}`;
      countParams.push(`%${noc_resource}%`);
      countParamIndex++;
    }
    
    if (region_cvl) {
      countQuery += ` AND f.region_cvl ILIKE $${countParamIndex}`;
      countParams.push(`%${region_cvl}%`);
      countParamIndex++;
    }
    
    if (start_date) {
      countQuery += ` AND f.created_on >= $${countParamIndex}`;
      countParams.push(start_date);
      countParamIndex++;
    }
    
    if (end_date) {
      countQuery += ` AND f.created_on <= $${countParamIndex}`;
      countParams.push(end_date);
      countParamIndex++;
    }
    
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].total);
    
    // Get paginated results with sorting
    const allowedSortFields = ['created_on', 'resolved_date', 'ticket_id', 'location', 'region', 'cluster', 'sla_status', 'mttr', 'gap', 'scope', 'accept_deny', 'noc_resource', 'region_cvl'];
    const safeSortField = allowedSortFields.includes(sort_field) ? sort_field : 'created_on';
    const safeSort = sort === 'asc' ? 'ASC' : 'DESC';
    
    query += ` ORDER BY f.${safeSortField} ${safeSort} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(Number(limit), offset);
    
    const result = await pool.query(query, params);
    
    res.json({
      data: result.rows,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit)),
      },
    });

  } catch (error) {
    console.error('Get failures error:', error);
    res.status(500).json({ error: 'Failed to get failures' });
  }
};

export const getFailureById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM failures WHERE id = $1 OR ticket_id = $2', [id, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Failure not found' });
    }
    
    res.json(result.rows[0]);

  } catch (error) {
    res.status(500).json({ error: 'Failed to get failure' });
  }
};

export const createFailure = async (req: Request, res: Response) => {
  try {
    const failure: Failure = req.body;
    
    // Check if ticket already exists
    const existing = await pool.query(
      'SELECT id FROM failures WHERE ticket_id = $1',
      [failure.ticket_id]
    );
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Failure ticket already exists' });
    }
    
    const result = await pool.query(
      `INSERT INTO failures (
        ticket_id, location_id, location, created_on, resolved_date,
        oss_duration, mttr, sla_status, resolution_notes, clears,
        cluster, region, noc_resource, gap, scope, msp_comments,
        accept_deny, region_cvl
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *`,
      [
        failure.ticket_id, failure.location_id, failure.location, failure.created_on,
        failure.resolved_date, failure.oss_duration, failure.mttr, failure.sla_status,
        failure.resolution_notes, failure.clears, failure.cluster, failure.region,
        failure.noc_resource, failure.gap, failure.scope, failure.msp_comments,
        failure.accept_deny, failure.region_cvl
      ]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create failure error:', error);
    res.status(500).json({ error: 'Failed to create failure' });
  }
};

export const updateFailure = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const failure: Partial<Failure> = req.body;
    
    const result = await pool.query(
      `UPDATE failures SET 
        location_id = COALESCE($1, location_id),
        location = COALESCE($2, location),
        created_on = COALESCE($3, created_on),
        resolved_date = COALESCE($4, resolved_date),
        oss_duration = COALESCE($5, oss_duration),
        mttr = COALESCE($6, mttr),
        sla_status = COALESCE($7, sla_status),
        resolution_notes = COALESCE($8, resolution_notes),
        clears = COALESCE($9, clears),
        cluster = COALESCE($10, cluster),
        region = COALESCE($11, region),
        noc_resource = COALESCE($12, noc_resource),
        gap = COALESCE($13, gap),
        scope = COALESCE($14, scope),
        msp_comments = COALESCE($15, msp_comments),
        accept_deny = COALESCE($16, accept_deny),
        region_cvl = COALESCE($17, region_cvl),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $18 OR ticket_id = $19
      RETURNING *`,
      [
        failure.location_id, failure.location, failure.created_on,
        failure.resolved_date, failure.oss_duration, failure.mttr,
        failure.sla_status, failure.resolution_notes, failure.clears,
        failure.cluster, failure.region, failure.noc_resource, failure.gap,
        failure.scope, failure.msp_comments, failure.accept_deny,
        failure.region_cvl, id, id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Failure not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update failure' });
  }
};

export const deleteFailure = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM failures WHERE id = $1 OR ticket_id = $2',
      [id, id]
    );

    if ((result.rowCount ?? 0) === 0) {
      return res.status(404).json({ error: 'Failure not found' });
    }

    res.json({ message: 'Failure deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete failure' });
  }
};

export const bulkDeleteFailures = async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }

    const numericIds = ids
      .map((id: unknown) => Number(id))
      .filter((id: number) => Number.isInteger(id) && id > 0);

    if (numericIds.length === 0) {
      return res.status(400).json({ error: 'No valid failure IDs provided' });
    }

    const placeholders = numericIds.map((_: number, i: number) => `$${i + 1}`).join(',');
    const result = await pool.query(
      `DELETE FROM failures WHERE id IN (${placeholders})`,
      numericIds
    );

    const deletedCount = result.rowCount ?? result.rows?.length ?? 0;

    res.json({
      message: `${deletedCount} failure(s) deleted successfully`,
      deletedCount,
    });
  } catch (error) {
    console.error('Bulk delete error:', error);
    res.status(500).json({ error: 'Failed to delete failures' });
  }
};

export const deleteAllFailures = async (req: Request, res: Response) => {
  try {
    const result = await pool.query('DELETE FROM failures');
    const deletedCount = result.rowCount ?? 0;

    res.json({
      message: `All ${deletedCount} failure(s) deleted successfully`,
      deletedCount,
    });
  } catch (error) {
    console.error('Delete all error:', error);
    res.status(500).json({ error: 'Failed to delete all failures' });
  }
};

export const getFailureInsights = async (req: Request, res: Response) => {
  try {
    const { year = new Date().getFullYear() } = req.query;

    const overview = await pool.query(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN resolved_date IS NULL THEN 1 ELSE 0 END) as unresolved,
        SUM(CASE WHEN LOWER(accept_deny) = 'deny' THEN 1 ELSE 0 END) as denied,
        SUM(CASE WHEN LOWER(accept_deny) = 'pending' OR accept_deny IS NULL OR accept_deny = '' THEN 1 ELSE 0 END) as pending_review,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 1) as compliance_rate
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
    `, [...CLUSTERS, year]);

    const breachByRegion = await pool.query(`
      SELECT region, COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 1) as breach_rate
      FROM failures
      WHERE region IS NOT NULL AND region != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY region
      ORDER BY breached DESC
      LIMIT 10
    `, [...CLUSTERS, year]);

    const breachByScope = await pool.query(`
      SELECT scope, COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached
      FROM failures
      WHERE scope IS NOT NULL AND TRIM(scope) != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY scope
      ORDER BY breached DESC
      LIMIT 8
    `, [...CLUSTERS, year]);

    const breachByClears = await pool.query(`
      SELECT clears as gap, COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached
      FROM failures
      WHERE clears IS NOT NULL AND TRIM(clears) != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY clears
      ORDER BY breached DESC
      LIMIT 8
    `, [...CLUSTERS, year]);

    const breachByCluster = await pool.query(`
      SELECT cluster, COUNT(*) as total,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 1) as compliance_rate
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY cluster
      ORDER BY CASE cluster ${CLUSTER_ORDER_CASE} ELSE ${CLUSTERS.length} END
    `, [...CLUSTERS, year]);

    const highlightedFailures = await pool.query(`
      SELECT id, ticket_id, location, region, cluster, gap, scope, clears, sla_status,
        accept_deny, oss_duration, mttr, created_on, resolved_date, noc_resource
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
        AND (
          sla_status = 'breached'
          OR resolved_date IS NULL
          OR LOWER(accept_deny) = 'deny'
          OR LOWER(accept_deny) = 'pending'
        )
      ORDER BY 
        CASE WHEN sla_status = 'breached' THEN 0 ELSE 1 END,
        created_on DESC
      LIMIT 20
    `, [...CLUSTERS, year]);

    const topProblemSites = await pool.query(`
      SELECT location as site_name, COUNT(*) as failure_count,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breach_count
      FROM failures
      WHERE location IS NOT NULL AND location != ''
        AND cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY location
      HAVING breach_count > 0
      ORDER BY breach_count DESC, failure_count DESC
      LIMIT 10
    `, [...CLUSTERS, year]);

    const monthlyBreaches = await pool.query(`
      SELECT 
        CASE CAST(strftime('%m', created_on) AS INTEGER)
          WHEN 1 THEN 'Jan' WHEN 2 THEN 'Feb' WHEN 3 THEN 'Mar' WHEN 4 THEN 'Apr'
          WHEN 5 THEN 'May' WHEN 6 THEN 'Jun' WHEN 7 THEN 'Jul' WHEN 8 THEN 'Aug'
          WHEN 9 THEN 'Sep' WHEN 10 THEN 'Oct' WHEN 11 THEN 'Nov' WHEN 12 THEN 'Dec'
        END as month,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breaches,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        COUNT(*) as total
      FROM failures
      WHERE cluster IN (${CLUSTER_PLACEHOLDERS})
        AND CAST(strftime('%Y', created_on) AS INTEGER) = $${CLUSTERS.length + 1}
      GROUP BY strftime('%m', created_on)
      ORDER BY strftime('%m', created_on)
    `, [...CLUSTERS, year]);

    const stats = overview.rows[0] || {};
    const recommendations: { priority: string; title: string; description: string }[] = [];

    const topRegion = breachByRegion.rows[0];
    if (topRegion && Number(topRegion.breached) > 0) {
      recommendations.push({
        priority: 'high',
        title: `Focus on ${topRegion.region}`,
        description: `${topRegion.breached} SLA breaches (${topRegion.breach_rate}% breach rate). Review NOC staffing and escalation paths for this region.`,
      });
    }

    const topScope = breachByScope.rows[0];
    if (topScope) {
      recommendations.push({
        priority: 'medium',
        title: `Reduce ${topScope.scope} incidents`,
        description: `${topScope.breached} of ${topScope.total} "${topScope.scope}" failures breached SLA. Review root causes in Ticket Clears and Clears summaries.`,
      });
    }

    if (Number(stats.unresolved) > 0) {
      recommendations.push({
        priority: 'high',
        title: 'Clear unresolved incidents',
        description: `${stats.unresolved} failure(s) lack a resolved date. Prioritize tickets blocking SLA recovery metrics.`,
      });
    }

    if (Number(stats.compliance_rate) < 80) {
      recommendations.push({
        priority: 'high',
        title: 'SLA compliance below target',
        description: `Current compliance is ${stats.compliance_rate}% (target 80%+). Review MTTR workflows and breach root causes.`,
      });
    } else if (Number(stats.denied) > 0) {
      recommendations.push({
        priority: 'low',
        title: 'Review denied acceptances',
        description: `${stats.denied} incident(s) marked Deny. Audit for dispute patterns or incorrect categorization.`,
      });
    }

    res.json({
      year: Number(year),
      overview: stats,
      breach_by_region: breachByRegion.rows,
      breach_by_gap: breachByScope.rows.map((r: { scope: string; total: number; breached: number }) => ({
        gap: r.scope,
        total: r.total,
        breached: r.breached,
      })),
      breach_by_scope: breachByScope.rows,
      breach_by_clears: breachByClears.rows,
      breach_by_cluster: breachByCluster.rows,
      highlighted_failures: highlightedFailures.rows,
      top_problem_sites: topProblemSites.rows,
      monthly_breaches: monthlyBreaches.rows,
      recommendations,
    });
  } catch (error) {
    console.error('Failure insights error:', error);
    res.status(500).json({ error: 'Failed to get failure insights' });
  }
};

export const getFailureStats = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_failures,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla,
        ROUND(CAST(SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) AS REAL) / NULLIF(COUNT(*), 0) * 100, 2) as compliance_rate,
        AVG(CASE 
          WHEN (julianday(resolved_date) - julianday(created_on)) * 24 > 0 
          THEN (julianday(resolved_date) - julianday(created_on)) * 24
          ELSE NULL 
        END) as avg_mttr_hours
      FROM failures
    `);
    
    const regionStats = await pool.query(`
      SELECT 
        region,
        COUNT(*) as failure_count,
        SUM(CASE WHEN sla_status = 'within' THEN 1 ELSE 0 END) as within_sla,
        SUM(CASE WHEN sla_status = 'breached' THEN 1 ELSE 0 END) as breached_sla
      FROM failures
      GROUP BY region
      ORDER BY failure_count DESC
    `);
    
    // Format the average MTTR into hours and minutes
    const overview = result.rows[0];
    if (overview.avg_mttr_hours) {
      const totalMinutes = Math.round(parseFloat(overview.avg_mttr_hours) * 60);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      overview.avg_mttr_formatted = hours > 0 
        ? `${hours} hours, ${minutes} minutes`
        : `${minutes} minutes`;
    } else {
      overview.avg_mttr_formatted = null;
    }
    
    res.json({
      overview,
      by_region: regionStats.rows,
    });

  } catch (error) {
    res.status(500).json({ error: 'Failed to get statistics' });
  }
};
