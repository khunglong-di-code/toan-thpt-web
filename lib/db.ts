import "server-only";
import bcrypt from "bcryptjs";
import { DEMO_CONTENT, DEMO_KEY } from "./demo-content";

type Params = unknown[];
type Runner = (text: string, params: Params) => Promise<Record<string, unknown>[]>;

declare global {
  // eslint-disable-next-line no-var
  var __dbRunner: Promise<Runner> | undefined;
  // eslint-disable-next-line no-var
  var __dbReady: Promise<void> | undefined;
}

async function createRunner(): Promise<Runner> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // Production (Vercel): Postgres qua Neon serverless driver
    const { neon } = await import("@neondatabase/serverless");
    const client = neon(url);
    return async (text, params) => (await client.query(text, params)) as Record<string, unknown>[];
  }
  // Chạy thử tại máy: Postgres nhúng (PGlite), lưu trong thư mục .data
  const { PGlite } = await import("@electric-sql/pglite");
  const { mkdirSync } = await import("node:fs");
  mkdirSync("./.data", { recursive: true });
  const db = new PGlite("./.data/pglite");
  await db.waitReady;
  return async (text, params) => (await db.query(text, params)).rows as Record<string, unknown>[];
}

function runner() {
  if (!globalThis.__dbRunner) globalThis.__dbRunner = createRunner();
  return globalThis.__dbRunner;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS tests (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    open_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_at TIMESTAMPTZ NOT NULL,
    duration_min INTEGER NOT NULL DEFAULT 90,
    session_mode BOOLEAN NOT NULL DEFAULT false,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    answer_key JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Giáo viên mở lại bài quá hạn cho từng học sinh: hạn mới riêng cho học sinh đó
  `CREATE TABLE IF NOT EXISTS test_overrides (
    test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    due_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (test_id, user_id)
  )`,
  // Mỗi học sinh làm mỗi bài đúng 1 lần
  `CREATE TABLE IF NOT EXISTS submissions (
    id SERIAL PRIMARY KEY,
    test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    answers JSONB NOT NULL DEFAULT '{}'::jsonb,
    score NUMERIC(4,2),
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    submitted_at TIMESTAMPTZ,
    UNIQUE (test_id, user_id)
  )`,
  // Khi nào học sinh được xem đáp án đúng: 'now' = ngay sau khi nộp, 'after_due' = sau hạn nộp
  `ALTER TABLE tests ADD COLUMN IF NOT EXISTS reveal_key TEXT NOT NULL DEFAULT 'after_due'`,
  // Cảnh cáo khi học sinh rời trang làm bài: [{at, ms, kind}]
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS violations JSONB NOT NULL DEFAULT '[]'::jsonb`,
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ`,
  // File PDF của đề (lưu base64 trong database vì Vercel không giữ file)
  `CREATE TABLE IF NOT EXISTS files (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    data_b64 TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  // Thời điểm học sinh bấm "Bỏ qua session" (mảng theo chỉ số session)
  `ALTER TABLE submissions ADD COLUMN IF NOT EXISTS session_skips JSONB NOT NULL DEFAULT '[]'::jsonb`,
];

async function init() {
  const run = await runner();
  for (const stmt of SCHEMA) await run(stmt, []);

  await syncTeacher(run);

  // Đề mẫu chỉ tạo khi chạy thử tại máy (không có DATABASE_URL), không bao giờ tạo trên Vercel
  const seedDemo = !process.env.DATABASE_URL && (process.env.SEED_DEMO ?? "1") === "1";
  if (seedDemo) {
    const count = await run(`SELECT count(*)::int AS n FROM tests`, []);
    if (Number(count[0].n) === 0) await seedDemoTests(run);
  }
}

/**
 * Tài khoản giáo viên luôn khớp với biến môi trường TEACHER_EMAIL / TEACHER_PASSWORD / TEACHER_NAME:
 * đổi biến trên Vercel rồi Redeploy là đăng nhập được bằng giá trị mới.
 */
async function syncTeacher(run: Runner) {
  const email = (process.env.TEACHER_EMAIL || "giaovien@example.com").trim().toLowerCase();
  const password = (process.env.TEACHER_PASSWORD || "doimatkhaunay").trim();
  const name = (process.env.TEACHER_NAME || "Giáo viên").trim();

  const byEmail = await run(`SELECT id, password_hash, role, full_name FROM users WHERE email = $1`, [email]);
  let row = byEmail[0] as unknown as { id: number; password_hash: string; role: string; full_name: string } | undefined;
  if (!row) {
    // Chưa có tài khoản với email này: đổi email của giáo viên cũ, hoặc tạo mới
    const old = await run(`SELECT id, password_hash, role, full_name FROM users WHERE role = 'teacher' ORDER BY id LIMIT 1`, []);
    if (old[0]) {
      await run(`UPDATE users SET email = $1 WHERE id = $2`, [email, old[0].id]);
      row = old[0] as unknown as typeof row;
    } else {
      const hash = await bcrypt.hash(password, 10);
      await run(`INSERT INTO users (email, full_name, password_hash, role) VALUES ($1, $2, $3, 'teacher')`, [email, name, hash]);
      return;
    }
  }
  const same = await bcrypt.compare(password, row!.password_hash);
  if (!same || row!.role !== "teacher" || row!.full_name !== name) {
    const hash = same ? row!.password_hash : await bcrypt.hash(password, 10);
    await run(`UPDATE users SET password_hash = $1, role = 'teacher', full_name = $2 WHERE id = $3`, [hash, name, row!.id]);
  }
}

async function seedDemoTests(run: Runner) {
  const day = 24 * 3600 * 1000;
  const now = Date.now();
  const iso = (offsetDays: number) => new Date(now + offsetDays * day).toISOString();
  const demo = [
    { title: "Đề thi thử số 1", assigned: -3, open: -3, due: 4, session: true },
    { title: "Đề thi thử số 2", assigned: -1, open: -1, due: 1, session: false },
    { title: "Kiểm tra chương Hàm số", assigned: -10, open: -10, due: -2, session: false },
    { title: "Đề thi thử số 3", assigned: 0, open: 3, due: 10, session: true },
    { title: "Kiểm tra chương Tích phân", assigned: -7, open: -7, due: -1, session: false },
  ];
  for (const t of demo) {
    await run(
      `INSERT INTO tests (title, assigned_at, open_at, due_at, session_mode, content, answer_key)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [t.title, iso(t.assigned), iso(t.open), iso(t.due), t.session, JSON.stringify(DEMO_CONTENT), JSON.stringify(DEMO_KEY)],
    );
  }
  // Học sinh mẫu đã làm 1 bài, để xem thử thẻ "Đã làm"
  const hash = await bcrypt.hash("hocsinh123", 10);
  const stu = await run(
    `INSERT INTO users (email, full_name, password_hash) VALUES ('hocsinh@example.com', 'Học sinh mẫu', $1)
     ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id`,
    [hash],
  );
  const done = await run(`SELECT id FROM tests WHERE title = 'Kiểm tra chương Tích phân'`, []);
  await run(
    `INSERT INTO submissions (test_id, user_id, score, started_at, submitted_at) VALUES ($1, $2, 7.75, $3, $4)
     ON CONFLICT DO NOTHING`,
    [done[0].id, stu[0].id, iso(-3), new Date(Date.parse(iso(-3)) + 83 * 60 * 1000 + 25 * 1000).toISOString()],
  );
}

export async function query<T = Record<string, unknown>>(text: string, params: Params = []): Promise<T[]> {
  if (!globalThis.__dbReady) {
    globalThis.__dbReady = init().catch((e) => {
      globalThis.__dbReady = undefined;
      throw e;
    });
  }
  await globalThis.__dbReady;
  const run = await runner();
  return (await run(text, params)) as T[];
}
