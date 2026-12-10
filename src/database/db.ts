import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import env from '../config/env.ts';

const dbDir = path.dirname(env.dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(env.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initializeSchema(): void {
  const schemaPath = path.resolve(process.cwd(), 'src/database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schemaSql);
}

initializeSchema();

export default db;
