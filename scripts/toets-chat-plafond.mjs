// Toets: houdt het dagplafond van api/chat.js de Anthropic-rekening tegen?
//
//   node scripts/toets-chat-plafond.mjs                    de huidige api/chat.js
//   node scripts/toets-chat-plafond.mjs --bestand <pad>    een andere versie (tegenproef)
//
// fetch is onderschept: er gaat niets naar Anthropic of Supabase. Vier gevallen:
//  1. plafond op 0 (CHAT_DAGCAP_CENT=0)  -> 429, Anthropic niet aangeroepen
//  2. dagverbruik 350 cent, plafond 300  -> 429, Anthropic niet aangeroepen
//  3. dagverbruik 10 cent                -> antwoord komt door, en NA de stream staat het
//                                           verbruik weggeschreven met de juiste kosten,
//                                           via een belofte die aan waitUntil is gegeven
//  4. Supabase onbereikbaar              -> faalt open: antwoord komt gewoon door
//
// Tegenproef: op de versie van vóór 08-12-2026 horen geval 1 en 2 te falen (geen plafond),
// anders kan deze toets een ontbrekend plafond niet zien.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const i = process.argv.indexOf('--bestand');
const bestand = i > -1 ? path.resolve(process.argv[i + 1]) : path.join(process.cwd(), 'api', 'chat.js');

const SB = 'https://nep.supabase.co';
Object.assign(process.env, { ANTHROPIC_API_KEY: 'nep', SUPABASE_URL: SB, SUPABASE_SERVICE_ROLE_KEY: 'service-nep' });

let stand = 0;                 // kosten_cent van vandaag in de nepdatabase
let supabaseStuk = false;
let anthropic = 0;
let rpcBody = null;

const sse = [
  { type: 'message_start', message: { usage: { input_tokens: 1000, output_tokens: 1 } } },
  { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Hallo, ' } },
  { type: 'content_block_delta', delta: { type: 'text_delta', text: 'ik help je graag.' } },
  { type: 'message_delta', usage: { output_tokens: 200 } },
].map((e) => `data: ${JSON.stringify(e)}\n\n`).join('');

globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith('https://api.anthropic.com/')) {
    anthropic++;
    return new Response(sse, { status: 200, headers: { 'content-type': 'text/event-stream' } });
  }
  if (url.startsWith(SB)) {
    if (supabaseStuk) throw new Error('netwerk weg');
    if (url.includes('/rpc/swd_chat_verbruik_bij')) {
      await new Promise((r) => setTimeout(r, 20));   // wegschrijven kost tijd, net als echt
      rpcBody = JSON.parse(init.body);
      return new Response(null, { status: 204 });
    }
    if (url.includes('/rest/v1/stolkwebdesign_chat_verbruik')) {
      return new Response(JSON.stringify(stand ? [{ kosten_cent: stand }] : []), { status: 200, headers: { 'content-type': 'application/json' } });
    }
  }
  throw new Error('onverwacht verzoek: ' + url);
};

const mod = await import(pathToFileURL(bestand).href + '?t=' + Date.now());
let ipTeller = 0;

async function vraag() {
  const beloftes = [];
  const req = new Request('https://stolkwebdesign.nl/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${++ipTeller}` },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'Wat kost een website?' }] }),
  });
  const r = await mod.default(req, { waitUntil: (p) => beloftes.push(p) });
  const tekst = await r.text();
  return { status: r.status, tekst, beloftes };
}

const uitslagen = [];
const meld = (naam, ok, detail) => { uitslagen.push(ok); console.log(`${ok ? 'ok  ' : 'FOUT'} ${naam}: ${detail}`); };

// 1. plafond op 0
process.env.CHAT_DAGCAP_CENT = '0'; stand = 0; anthropic = 0;
let u = await vraag();
meld('plafond 0 weigert', u.status === 429 && anthropic === 0, `status ${u.status}, Anthropic ${anthropic}x`);

// 2. budget op
delete process.env.CHAT_DAGCAP_CENT; stand = 350; anthropic = 0;
u = await vraag();
meld('dagbudget op weigert', u.status === 429 && anthropic === 0, `status ${u.status}, Anthropic ${anthropic}x, melding "${u.tekst.slice(0, 60)}"`);

// 3. onder het plafond, verbruik wordt bewaard via waitUntil
stand = 10; anthropic = 0; rpcBody = null;
u = await vraag();
const voorWachten = rpcBody;
await Promise.all(u.beloftes);
const verwacht = (1000 * 300 + 200 * 1500) / 1e6;   // 0,6 dollarcent
meld('antwoord komt door', u.status === 200 && anthropic === 1 && u.tekst === 'Hallo, ik help je graag.', `status ${u.status}, tekst "${u.tekst}"`);
meld('verbruik via waitUntil', u.beloftes.length === 1 && rpcBody !== null, `${u.beloftes.length} belofte(s), bewaard ${rpcBody ? 'ja' : 'nee'}${voorWachten ? ' (al vóór het wachten)' : ''}`);
meld('kosten kloppen', rpcBody?.p_kosten_cent === verwacht && rpcBody?.p_tokens_in === 1000 && rpcBody?.p_tokens_uit === 200,
  `in ${rpcBody?.p_tokens_in}, uit ${rpcBody?.p_tokens_uit}, ${rpcBody?.p_kosten_cent} cent (verwacht ${verwacht})`);

// 4. Supabase onbereikbaar: faalt open
supabaseStuk = true; anthropic = 0;
u = await vraag();
await Promise.all(u.beloftes);
meld('faalt open zonder database', u.status === 200 && anthropic === 1, `status ${u.status}, Anthropic ${anthropic}x`);

const fout = uitslagen.filter((x) => !x).length;
console.log(`${uitslagen.length} toetsen, ${fout} fout`);
process.exit(fout ? 1 : 0);
