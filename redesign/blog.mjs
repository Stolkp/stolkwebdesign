// Local and branch builds can use the site's public, read-only blog configuration.
// Use explicit environment settings as a pair when supplied.
import { readFileSync } from 'node:fs'
if(!process.env.SUPABASE_URL && !process.env.SUPABASE_ANON_KEY){
 const config=readFileSync('site/config.js','utf8')
 for(const name of ['SUPABASE_URL','SUPABASE_ANON_KEY']){
  const value=config.match(new RegExp(name+"\\s*=\\s*['\"]([^'\"]+)"))
  if(value)process.env[name]=value[1]
 }
}
await import('../build-blog.js')
