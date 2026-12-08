// Toets: laten de admin-routes alleen staff door?
//
//   node scripts/toets-staff-routes.mjs                 de routes in api/
//   node scripts/toets-staff-routes.mjs --map <dir>     dezelfde routes uit een andere map
//                                                      (tegenproef op de oude code, zie onder)
//
// Elke route wordt aangeroepen met een geldige sessie van een account dat geen staff is
// (een klantaccount uit het gedeelde Supabase-project), en daarna als staff. fetch is
// onderschept: er gaat niets naar Supabase, Blotato, OpenRouter, Anthropic of Vercel.
//
// Wat telt:
//  - niet-staff: status 403, en GEEN enkel verzoek buiten de sessie- en staffcontrole.
//    Een 403 nadat er al een post naar Blotato ging, zou niets bewijzen.
//  - staff: geen 401 en geen 403. Wat er daarna misgaat (nepsleutels, lege body) doet
//    er niet toe; het gaat erom dat de controle Peter doorlaat.
//
// Tegenproef: draai met --map op een kopie van de routes van vóór 08-12-2026. Dan hoort
// "niet-staff" bij elke route door te komen, anders kan deze toets het lek niet zien.
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROUTES = [
  ['compile-carousel', 'node'], ['create-signature-request', 'node'],
  ['generate-campaign', 'node'], ['generate-image', 'node'],
  ['manage-schedules', 'node'], ['publish-social-post', 'node'],
  ['sync-ads-metrics', 'node'], ['gdpr-delete', 'edge'], ['gdpr-export', 'edge'],
  ['rebuild', 'edge'], ['publish-blog-social', 'edge'], ['toolkit-assist', 'edge'],
];

const SB = 'https://nep.supabase.co';
Object.assign(process.env, {
  SUPABASE_URL: SB, SUPABASE_ANON_KEY: 'anon-nep', SUPABASE_SERVICE_ROLE_KEY: 'service-nep',
  OPENROUTER_API_KEY: 'nep', ANTHROPIC_API_KEY: 'nep', BLOTATO_API_KEY: 'nep',
  VERCEL_DEPLOY_HOOK_URL: 'https://api.vercel.com/nep-hook', RESEND_API_KEY: 'nep',
  CRON_SECRET: 'cron-nep', META_ACCESS_TOKEN: 'nep',
});

let staff = false;
let buiten = [];
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith(SB + '/auth/v1/user')) {
    return new Response(JSON.stringify({ id: '00000000-0000-4000-8000-0000000000aa', email: 'klant@voorbeeld.nl', aud: 'authenticated', role: 'authenticated' }),
      { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (url.startsWith(SB + '/rest/v1/rpc/is_staff')) {
    return new Response(JSON.stringify(staff), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  buiten.push(`${init.method || 'GET'} ${url.replace(SB, '<supabase>').slice(0, 90)}`);
  return new Response(JSON.stringify({ error: 'nep' }), { status: 500, headers: { 'content-type': 'application/json' } });
};

const body = { postId: '11111111-1111-4111-8111-111111111111', post_id: '11111111-1111-4111-8111-111111111111', request_id: '11111111-1111-4111-8111-111111111111', confirm: true, vraag: 'test', action: 'list', doc_type: 'factuur', source_id: '1', channels: ['linkedin'], platforms: ['linkedin'] };

async function roepAan(mod, soort) {
  if (soort === 'edge') {
    const req = new Request('https://stolkwebdesign.nl/api/x', {
      method: 'POST', headers: { authorization: 'Bearer gebruiker-jwt', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const r = await mod.default(req, { waitUntil() {} });
    return r.status;
  }
  let status = 200;
  const res = {
    status(s) { status = s; return this; }, json() { return this; }, send() { return this; },
    end() { return this; }, setHeader() { return this; }, write() { return this; },
  };
  const req = { method: 'POST', headers: { authorization: 'Bearer gebruiker-jwt', 'content-type': 'application/json' }, body, query: {} };
  await mod.default(req, res);
  return status;
}

export async function toets(map) {
  let fout = 0, verwerkt = 0;
  for (const [naam, soort] of ROUTES) {
    const mod = await import(pathToFileURL(path.join(map, naam + '.js')).href);
    staff = false; buiten = [];
    let s1; try { s1 = await roepAan(mod, soort); } catch (e) { s1 = 'gooit: ' + e.message; }
    const b1 = buiten.slice();
    staff = true; buiten = [];
    let s2; try { s2 = await roepAan(mod, soort); } catch (e) { s2 = 'gooit: ' + e.message; }
    const okNiet = s1 === 403 && b1.length === 0;
    const okWel = s2 !== 401 && s2 !== 403;
    if (!okNiet || !okWel) fout++;
    verwerkt++;
    console.log(`${okNiet && okWel ? 'ok  ' : 'FOUT'} ${naam.padEnd(26)} niet-staff ${String(s1).padEnd(4)} buiten ${b1.length}${b1.length ? ' (' + b1[0] + ')' : ''} · staff ${s2}`);
  }
  console.log(`${verwerkt} van ${ROUTES.length} routes getoetst, ${fout} fout`);
  return fout;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const i = process.argv.indexOf('--map');
  const map = i > -1 ? path.resolve(process.argv[i + 1]) : path.join(process.cwd(), 'api');
  const fout = await toets(map);
  process.exit(fout ? 1 : 0);
}
