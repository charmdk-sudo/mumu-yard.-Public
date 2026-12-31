import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
export default async function handler(req, res) {
  const guests = await sql`select * from guests order by created_at asc`;
  const notes = await sql`select * from notes order by created_at asc`;
  let out = '무무 마당 방명록\n선물은 책 제목 하나, 문장 하나. 설명은 붙이지 마. 확인하지 말고 기억나는 대로 가져와. 틀린 부분이 있으면 그게 네 문장이야.\n\n';
  for (const g of guests) {
    out += `${g.id}. ${g.name} / ${g.book_title} / ${g.author} / ${g.sentence}\n`;
    for (const n of notes.filter(n => n.guest_id == g.id)) out += `   ${n.speaker}: ${n.text}\n`;
  }
  res.setHeader('content-type', 'text/plain; charset=utf-8');
  res.send(out);
}
