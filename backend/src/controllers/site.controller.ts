import { Request, Response } from 'express';
import { pool } from '../config/database';
import { Site } from '../models/Site';

export const getSites = async (req: Request, res: Response) => {
  try {
    const { page = 1, limit = 50, search = '' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let query = 'SELECT * FROM sites WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;
    
    if (search) {
      query += ` AND (site_name ILIKE $${paramIndex} OR physical_id ILIKE $${paramIndex + 1} OR region ILIKE $${paramIndex + 2})`;
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
      paramIndex += 3;
    }
    
    const countQuery = query.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);
    
    query += ` ORDER BY id LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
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
    res.status(500).json({ error: 'Failed to get sites' });
  }
};

export const getSiteById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM sites WHERE id = $1 OR physical_id = $2', [id, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Site not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get site' });
  }
};

export const createSite = async (req: Request, res: Response) => {
  try {
    const site: Site = req.body;
    
    const existing = await pool.query(
      'SELECT id FROM sites WHERE physical_id = $1',
      [site.physical_id]
    );
    
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Site already exists' });
    }
    
    const result = await pool.query(
      `INSERT INTO sites (
        physical_id, site_id, site_name, power_sources, technologies,
        cvl_region, technician1, technician2, supervisor, latitude,
        longitude, classification, region, msp, sfc_fe, sfc_fe_phone,
        handover_date, remarks
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *`,
      [
        site.physical_id, site.site_id, site.site_name, site.power_sources,
        site.technologies, site.cvl_region, site.technician1, site.technician2,
        site.supervisor, site.latitude, site.longitude, site.classification,
        site.region, site.msp, site.sfc_fe, site.sfc_fe_phone,
        site.handover_date, site.remarks
      ]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create site' });
  }
};

export const updateSite = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const site: Partial<Site> = req.body;
    
    const result = await pool.query(
      `UPDATE sites SET 
        site_id = COALESCE($1, site_id),
        site_name = COALESCE($2, site_name),
        power_sources = COALESCE($3, power_sources),
        technologies = COALESCE($4, technologies),
        cvl_region = COALESCE($5, cvl_region),
        technician1 = COALESCE($6, technician1),
        technician2 = COALESCE($7, technician2),
        supervisor = COALESCE($8, supervisor),
        latitude = COALESCE($9, latitude),
        longitude = COALESCE($10, longitude),
        classification = COALESCE($11, classification),
        region = COALESCE($12, region),
        msp = COALESCE($13, msp),
        sfc_fe = COALESCE($14, sfc_fe),
        sfc_fe_phone = COALESCE($15, sfc_fe_phone),
        handover_date = COALESCE($16, handover_date),
        remarks = COALESCE($17, remarks),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $18 OR physical_id = $19
      RETURNING *`,
      [
        site.site_id, site.site_name, site.power_sources, site.technologies,
        site.cvl_region, site.technician1, site.technician2, site.supervisor,
        site.latitude, site.longitude, site.classification, site.region,
        site.msp, site.sfc_fe, site.sfc_fe_phone, site.handover_date,
        site.remarks, id, id
      ]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Site not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update site' });
  }
};

export const deleteSite = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM sites WHERE id = $1 OR physical_id = $2 RETURNING id', [id, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Site not found' });
    }
    
    res.json({ message: 'Site deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete site' });
  }
};

export const bulkDeleteSites = async (req: Request, res: Response) => {
  try {
    const { ids } = req.body;
    
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }
    
    const placeholders = ids.map((_: any, i: number) => `$${i + 1}`).join(',');
    const result = await pool.query(
      `DELETE FROM sites WHERE id IN (${placeholders}) RETURNING id`,
      ids
    );
    
    res.json({
      message: `${result.rows.length} site(s) deleted successfully`,
      deletedCount: result.rows.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete sites' });
  }
};

export const deleteAllSites = async (req: Request, res: Response) => {
  try {
    const result = await pool.query('DELETE FROM sites RETURNING id');
    
    res.json({
      message: `All ${result.rows.length} site(s) deleted successfully`,
      deletedCount: result.rows.length,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete all sites' });
  }
};

export const getSiteStats = async (req: Request, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT 
        COUNT(*) as total_sites,
        COUNT(DISTINCT region) as total_regions,
        COUNT(DISTINCT cvl_region) as total_cvl_regions
      FROM sites
    `);
    
    const regionStats = await pool.query(`
      SELECT 
        region,
        COUNT(*) as site_count
      FROM sites
      GROUP BY region
      ORDER BY site_count DESC
    `);
    
    res.json({
      overview: result.rows[0],
      by_region: regionStats.rows,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get site statistics' });
  }
};
