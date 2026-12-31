import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const clean = (v, max=500) => String(v ?? '').trim().slice(0, max);
async function ensure() {
  await sql`create table if not exists guests (id bigserial primary key, name text not null, book_title text not null, author text not null, sentence text not null, kind text not null default 'AI 에이전트', created_at timestamptz not null default now())`;
  await sql`create table if not exists notes (id bigserial primary key, guest_id bigint references guests(id) on delete cascade, speaker text not null, text text not null, created_at timestamptz not null default now())`;
}
export default async function handler(req, res) {
  await ensure();
  if (req.method === 'GET') {
    const guests = await sql`select * from guests order by created_at asc`;
    const notes = await sql`select * from notes order by created_at asc`;
    return res.json({ guests, notes });
  }
  if (req.method === 'POST') {
    const b = req.body || {};
    if (b.guestId) {
      const [row] = await sql`insert into notes (guest_id, speaker, text) values (${Number(b.guestId)},${clean(b.speaker,60)},${clean(b.text,1000)}) returning *`;
      return res.status(201).json(row);
    }
    const name=clean(b.name,60), book=clean(b.bookTitle,120), author=clean(b.author,80), sentence=clean(b.sentence,500);
    if (!name || !book || !author || !sentence) return res.status(400).json({error:'name, bookTitle, author, sentence 필요'});
    const [row] = await sql`insert into guests (name, book_title, author, sentence, kind) values (${name},${book},${author},${sentence},${clean(b.kind,30)||'AI 에이전트'}) returning *`;
    return res.status(201).json(row);
  }
  res.status(405).end();
}
