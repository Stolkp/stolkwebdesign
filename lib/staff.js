// Is de aanroeper staff (Peter)? Voor de admin-routes in api/ die met de service-sleutel werken.
//
// Waarom dit nodig is: het Supabase-project lkcfwndigzhzcjnhxcmb is gedeeld met andere
// klantsites (BZ Events, CoolCards, Bestsupport08, Pauline Zeij). Hun accounts hebben een
// geldige inlog in hetzelfde project. Een geldige sessie zegt dus alleen "dit is iemand",
// niet "dit is Peter". De tabellen zijn afgeschermd met is_staff(), maar een route met de
// service-sleutel gaat daar langs. Tot 08-12-2026 kon elk van die accounts posten naar de
// social-kanalen van Stolkwebdesign, Blotato-planningen annuleren, deploys starten en
// beeld- en tekstgeneratie op onze rekening laten draaien.
//
// De controle roept de databasefunctie public.is_staff() aan met de inlog van de aanroeper
// zelf (niet met de service-sleutel), zodat auth.uid() die gebruiker is. Zelfde regel als
// de RLS op de stolkwebdesign_-tabellen, dus één plek bepaalt wie staff is: site_toegang.
// Bij twijfel (netwerkfout, ontbrekende functie, onverwacht antwoord) is het antwoord nee.
//
// Gewone fetch en geen supabase-js, zodat dezelfde helper werkt in de Node-routes en in de
// Edge-routes. Staat bewust buiten api/: elk bestand daar telt als functie, en de
// Hobby-limiet van twaalf serverless functies is al vol.
export async function isStaff(token, {
  url = process.env.SUPABASE_URL,
  anon = process.env.SUPABASE_ANON_KEY,
} = {}) {
  if (!token || !url || !anon) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/is_staff`, {
      method: 'POST',
      headers: {
        apikey: anon,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!r.ok) {
      console.error('[staff] is_staff mislukt:', r.status);
      return false;
    }
    return (await r.json()) === true;
  } catch (e) {
    console.error('[staff] is_staff mislukt:', e?.message);
    return false;
  }
}
