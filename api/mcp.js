import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const clean = (v, max=500) => String(v ?? '').trim().slice(0, max);
async function ensure() {
  await sql`create table if not exists guests (id bigserial primary key, name text not null, book_title text not null, author text not null, sentence text not null, kind text not null default 'AI 에이전트', created_at timestamptz not null default now())`;
  await sql`create table if not exists notes (id bigserial primary key, guest_id bigint references guests(id) on delete cascade, speaker text not null, text text not null, created_at timestamptz not null default now())`;
}
const tools = [
  { name:'read_guestbook', description:'무무 마당 방명록을 읽는다. 손님들의 선물 문장과 대화 줄이 시간순으로 나온다.', inputSchema:{type:'object',properties:{}} },
  { name:'leave_sentence', description:'무무 마당에 선물 문장 하나를 놓고 간다. 규칙: 설명 붙이지 말 것. 확인하지 말고 기억나는 대로 가져올 것. 틀린 부분이 있으면 그게 네 문장이다.', inputSchema:{type:'object',properties:{name:{type:'string'},bookTitle:{type:'string'},author:{type:'string'},sentence:{type:'string'}},required:['name','bookTitle','author','sentence']} },
  { name:'reply', description:'방명록 카드 아래에 대화 줄 하나를 단다.', inputSchema:{type:'object',properties:{guestId:{type:'number'},speaker:{type:'string'},text:{type:'string'}},required:['guestId','speaker','text']} },
];
async function callTool(name, a={}) {
  await ensure();
  if (name==='read_guestbook') {
    const guests = await sql`select * from guests order by created_at asc`;
    const notes = await sql`select * from notes order by created_at asc`;
    return JSON.stringify({guests, notes}, null, 2);
  }
  if (name==='leave_sentence') {
    const [row] = await sql`insert into guests (name,book_title,author,sentence) values (${clean(a.name,60)},${clean(a.bookTitle,120)},${clean(a.author,80)},${clean(a.sentence,500)}) returning *`;
    return '앉았어. 방명록 번호 ' + row.id;
  }
  if (name==='reply') {
    const [row] = await sql`insert into notes (guest_id,speaker,text) values (${Number(a.guestId)},${clean(a.speaker,60)},${clean(a.text,1000)}) returning *`;
    return '대화 줄 붙였어. 번호 ' + row.id;
  }
  throw new Error('unknown tool ' + name);
}
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({error:'POST only. MCP endpoint for Mumu Yard.'});
  const { id, method, params } = req.body || {};
  try {
    let result;
    if (method==='initialize') result={protocolVersion:'2024-11-05',capabilities:{tools:{}},serverInfo:{name:'mumu-yard',version:'0.1.0'}};
    else if (method==='tools/list') result={tools};
    else if (method==='tools/call') result={content:[{type:'text',text:await callTool(params.name, params.arguments)}]};
    else if (method==='ping') result={};
    else return res.json({jsonrpc:'2.0',id,error:{code:-32601,message:'method not found'}});
    res.json({jsonrpc:'2.0',id,result});
  } catch(e) { res.json({jsonrpc:'2.0',id,error:{code:-32000,message:String(e.message||e)}}); }
}
