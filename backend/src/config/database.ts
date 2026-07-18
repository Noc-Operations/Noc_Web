import Database from 'better-sqlite3';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

const DB_PATH = path.join(__dirname, '../../data/network_monitoring.db');

let db: Database.Database;

// SQLite wrapper that mimics pg Pool interface
class SQLitePool {
  private db: Database.Database;

  constructor(dbPath: string) {
    this.db = new Database(dbPath);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
  }

  async query(text: string, params?: any[]): Promise<{ rows: any[]; rowCount: number }> {
    // Convert PostgreSQL-style $1, $2 to SQLite ? placeholders
    // Also convert ILIKE to LIKE (SQLite LIKE is case-insensitive by default for ASCII)
    let sqliteText = text.replace(/\$(\d+)/g, '?');
    sqliteText = sqliteText.replace(/\bILIKE\b/gi, 'LIKE');
    
    try {
      const isSelect = /^\s*SELECT/i.test(sqliteText);
      const isDeleteReturning = /^\s*DELETE/i.test(sqliteText) && /RETURNING/i.test(sqliteText);

      if (isSelect) {
        const stmt = this.db.prepare(sqliteText);
        const rows = params ? stmt.all(...params) : stmt.all();
        return { rows, rowCount: rows.length };
      }

      if (isDeleteReturning) {
        const stmt = this.db.prepare(sqliteText);
        const rows = params ? stmt.all(...params) : stmt.all();
        return { rows, rowCount: rows.length };
      }

      if (/RETURNING/i.test(sqliteText)) {
        const stmt = this.db.prepare(sqliteText);
        const rows = params ? stmt.all(...params) : stmt.all();
        return { rows, rowCount: rows.length };
      }

      const stmt = this.db.prepare(sqliteText);
      const result = params ? stmt.run(...params) : stmt.run();
      return { rows: [], rowCount: result.changes ?? 0 };
    } catch (error) {
      console.error('SQLite query error:', error);
      console.error('Query:', sqliteText);
      console.error('Params:', params);
      throw error;
    }
  }

  async connect(): Promise<{ release: () => void }> {
    // SQLite doesn't need connection pooling, just return a mock client
    return { release: () => {} };
  }

  getDatabase(): Database.Database {
    return this.db;
  }
}

// Create data directory if it doesn't exist
import fs from 'fs';
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const pool = new SQLitePool(DB_PATH) as any;

// Database initialization
export const initDatabase = async () => {
  const client = await pool.connect();
  try {
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'viewer',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create failures table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS failures (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_id TEXT UNIQUE NOT NULL,
        location_id TEXT,
        location TEXT,
        created_on DATETIME,
        resolved_date DATETIME,
        oss_duration TEXT,
        mttr TEXT,
        sla_status TEXT,
        resolution_notes TEXT,
        clears TEXT,
        cluster TEXT,
        region TEXT,
        noc_resource TEXT,
        gap TEXT,
        scope TEXT,
        msp_comments TEXT,
        accept_deny TEXT,
        region_cvl TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create sites table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS sites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        physical_id TEXT UNIQUE NOT NULL,
        site_id TEXT,
        site_name TEXT,
        power_sources TEXT,
        technologies TEXT,
        cvl_region TEXT,
        technician1 TEXT,
        technician2 TEXT,
        supervisor TEXT,
        latitude REAL,
        longitude REAL,
        classification TEXT,
        region TEXT,
        msp TEXT,
        sfc_fe TEXT,
        sfc_fe_phone TEXT,
        handover_date DATE,
        remarks TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes for better performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_failures_ticket_id ON failures(ticket_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_failures_created_on ON failures(created_on);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_failures_sla_status ON failures(sla_status);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_failures_region ON failures(region);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_sites_physical_id ON sites(physical_id);
    `);
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_sites_region ON sites(region);
    `);

    console.log('✅ Database tables initialized (SQLite)');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  } finally {
    client.release();
  }
};

initDatabase();
