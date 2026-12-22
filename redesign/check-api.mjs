// Run in an isolated Node process. Never send data to real services.
import assert from 'node:assert/strict'
const writes=[],mails=[],alerts=[]
const mock='https://mock.invalid'
Object.assign(process.env,{SUPABASE_URL:mock,SUPABASE_SERVICE_ROLE_KEY:'fixture',SITE_URL:mock,
 RESEND_API_KEY:'fixture',RESEND_FROM:'site@example.org',ANTHROPIC_API_KEY:'',
 TELEGRAM_BOT_TOKEN_LEADS:'fixture',TELEGRAM_CHAT_ID_LEADS:'fixture'})
globalThis.fetch=async (input,init)=>{
 const url=new URL(input.url||input)
 const data=JSON.parse(init?.body||await input.text())
 if(url.origin===mock&&url.pathname.startsWith('/rest/v1/')){
  writes.push({table:url.pathname.split('/').at(-1),data})
  return Response.json({id:'lead-123'},{status:201})
 }
 if(url.hostname==='api.resend.com')mails.push(data)
 else if(url.hostname==='api.telegram.org')alerts.push(data)
 else throw Error('Unexpected request in test')
 return Response.json({id:'fixture'})
}
const {default:lead}=await import('../api/lead.js')
const {default:gdpr}=await import('../api/gdpr-request.js')
const contact={naam:'Test Person',email:'qa@example.org',bericht:'Test project',dienst:'Website',bron:'test',elapsed_ms:5000}
const res={status(n){this.code=n;return this},json(x){this.body=x}}
await lead({method:'POST',headers:{},body:contact},res)
assert.equal(res.code,200)
assert.equal(res.body.id,'lead-123')
assert.equal(writes[0].table,'stolkwebdesign_client_projects')
assert.equal(writes[0].data.contact_email,contact.email)
assert(writes[0].data.notes.includes(contact.bericht))
assert.deepEqual(mails[0].to,[contact.email])
assert(mails[0].text.includes('Test'))
assert.equal(alerts.length,1)
await lead({method:'POST',headers:{},body:{...contact,email:'invalid'}},res)
assert.equal(res.code,400)
assert.equal(writes.length,1)
const result=await gdpr(new Request(mock+'/api/gdpr-request',{method:'POST',body:JSON.stringify({email:contact.email,request_type:'access',elapsed_ms:5000})}))
assert.equal(result.status,200)
assert.equal(writes[1].table,'stolkwebdesign_gdpr_requests')
assert.equal(writes[1].data[0].status,'pending')
assert.equal(mails.length,2)
assert(mails[1].html.includes(writes[1].data[0].token))
console.log('Passed: lead, validation, CRM, confirmation, notification and privacy request. All endpoints mocked.')
