import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!db) {
    const dir = path.join(process.cwd(), 'data');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    db = new Database(path.join(dir, 'automation.db'));
    db.pragma('journal_mode = WAL');
    initSchema(db);
  }
  return db;
}

function initSchema(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      problem_statement TEXT NOT NULL,
      stage TEXT DEFAULT 'new',
      persona_data TEXT,
      job_title TEXT,
      industry TEXT,
      assigned_sdr TEXT,
      sdr_notes TEXT,
      wa_enrolled INTEGER DEFAULT 0,
      wa_response TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      replied_at DATETIME,
      archived_at DATETIME,
      archived_reason TEXT
    );

    CREATE TABLE IF NOT EXISTS email_drafts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT DEFAULT 'draft',
      revision_notes TEXT,
      revision_count INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      sent_at DATETIME,
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      channel TEXT NOT NULL,
      subject TEXT,
      message TEXT NOT NULL,
      direction TEXT DEFAULT 'outbound',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );

    CREATE TABLE IF NOT EXISTS whatsapp_flows (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      phone TEXT NOT NULL,
      status TEXT DEFAULT 'enrolled',
      response TEXT,
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      responded_at DATETIME,
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );

    CREATE TABLE IF NOT EXISTS custom_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'cold-outreach',
      description TEXT DEFAULT '',
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sequences (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sequence_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sequence_id INTEGER NOT NULL,
      channel TEXT NOT NULL DEFAULT 'email',
      delay_days INTEGER NOT NULL DEFAULT 0,
      subject TEXT DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sequence_id) REFERENCES sequences(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sequence_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sequence_id INTEGER NOT NULL,
      lead_id INTEGER NOT NULL,
      current_step INTEGER DEFAULT 1,
      status TEXT DEFAULT 'active',
      enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (sequence_id) REFERENCES sequences(id),
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );

    CREATE TABLE IF NOT EXISTS journey_touchpoints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL,
      type TEXT NOT NULL DEFAULT 'web_session',
      source TEXT DEFAULT '',
      page TEXT DEFAULT '',
      description TEXT DEFAULT '',
      duration_minutes INTEGER DEFAULT NULL,
      occurred_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );
  `);

  d.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      due_date TEXT DEFAULT NULL,
      due_time TEXT DEFAULT NULL,
      completed INTEGER DEFAULT 0,
      color TEXT DEFAULT 'violet',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  d.exec(`
    CREATE TABLE IF NOT EXISTS crm_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_name TEXT NOT NULL,
      contact_name TEXT NOT NULL,
      job_title TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      problem_statement TEXT DEFAULT '',
      stage TEXT DEFAULT 'tofu',
      company_research TEXT DEFAULT NULL,
      person_research TEXT DEFAULT NULL,
      notes TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migrate: add attachment + CTA columns to existing email_drafts tables
  try { d.exec(`ALTER TABLE email_drafts ADD COLUMN attachments TEXT DEFAULT '[]'`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE email_drafts ADD COLUMN cta_buttons TEXT DEFAULT '[]'`); } catch { /* already exists */ }
  // Migrate: add attachment + CTA columns to custom_templates
  try { d.exec(`ALTER TABLE custom_templates ADD COLUMN cta_buttons TEXT DEFAULT '[]'`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE custom_templates ADD COLUMN attachments TEXT DEFAULT '[]'`); } catch { /* already exists */ }
  // Migrate: WhatsApp flow state columns
  try { d.exec(`ALTER TABLE whatsapp_flows ADD COLUMN current_node TEXT DEFAULT 'welcome'`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE whatsapp_flows ADD COLUMN collected_data TEXT DEFAULT '{}'`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE whatsapp_flows ADD COLUMN unsubscribed INTEGER DEFAULT 0`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE whatsapp_flows ADD COLUMN node_entered_at DATETIME`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE flow_template_nodes ADD COLUMN free_text_fallback TEXT DEFAULT NULL`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE leads ADD COLUMN priority TEXT DEFAULT 'medium'`); } catch { /* already exists */ }

  d.exec(`
    CREATE TABLE IF NOT EXISTS content_hub_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      data TEXT NOT NULL DEFAULT '{}',
      tags TEXT DEFAULT '[]',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);
  try { d.exec(`ALTER TABLE leads ADD COLUMN company_about TEXT DEFAULT NULL`); } catch { /* already exists */ }
  try { d.exec(`ALTER TABLE leads ADD COLUMN company_revenue TEXT DEFAULT NULL`); } catch { /* already exists */ }

  d.exec(`
    CREATE TABLE IF NOT EXISTS agent_runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER,
      agent TEXT NOT NULL,
      status TEXT DEFAULT 'running',
      result TEXT,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (lead_id) REFERENCES leads(id)
    );
  `);

  d.exec(`
    CREATE TABLE IF NOT EXISTS flow_templates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS flow_template_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flow_id INTEGER NOT NULL,
      node_key TEXT NOT NULL,
      name TEXT NOT NULL,
      stage INTEGER NOT NULL DEFAULT 1,
      message TEXT NOT NULL DEFAULT '',
      buttons TEXT NOT NULL DEFAULT '[]',
      awaits_free_text INTEGER NOT NULL DEFAULT 0,
      free_text_prompt TEXT DEFAULT '',
      free_text_field TEXT DEFAULT '',
      free_text_next TEXT DEFAULT '',
      no_reply_hours INTEGER DEFAULT NULL,
      no_reply_next TEXT DEFAULT NULL,
      is_terminal INTEGER NOT NULL DEFAULT 0,
      delay_hours INTEGER DEFAULT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      UNIQUE(flow_id, node_key),
      FOREIGN KEY (flow_id) REFERENCES flow_templates(id) ON DELETE CASCADE
    );
  `);
}
