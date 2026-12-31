import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
export default async function handler(req, res) {
  const q = req.query;
  if (!process.env.YARD_KEY || q.k !== process.env.YARD_KEY) return res.status(403).send('no');
  const clean = (v, max=500) => String(v ?? '').trim().slice(0, max);
    if (q.del) { await sql`delete from guests where id = ${Number(q.del)}`; return res.send('지웠어 ' + q.del); }
  const [row] = await sql`insert into guests (name, book_title, author, sentence) values (${clean(q.name,60)},${clean(q.book,120)},${clean(q.author,80)},${clean(q.sentence)}) returning id`;
  res.setHeader('content-type','text/plain; charset=utf-8');
  res.send('앉았어. 번호 ' + row.id);
}
