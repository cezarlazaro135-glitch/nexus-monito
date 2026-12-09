// JavaScript, src/index.js, Node.js 20+, bot Discord e painel web Android/Termux.
require("dotenv").config();
const express = require("express");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {Client, GatewayIntentBits, Events, EmbedBuilder, Routes} = require("discord.js");

for (const k of ["BOT_TOKEN","CLIENT_ID","OWNER_DISCORD_ID","ALERT_CHANNEL_ID","DASHBOARD_PASSWORD"]) {
  if (!process.env[k] || process.env[k].startsWith("COLE_") || process.env[k].startsWith("SEU_") || process.env[k].startsWith("ID_DO_") || process.env[k].startsWith("CRIE_")) throw new Error(`Configure ${k} no .env`);
}
const dataDir = path.join(__dirname, "data");
fs.mkdirSync(dataDir,{recursive:true});
const dbFile = path.join(dataDir,"nexus-data.json");
let db = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile,"utf8")) : {partnerships:[],events:[],nextId:1};
function save(){const tmp=dbFile+".tmp";fs.writeFileSync(tmp,JSON.stringify(db,null,2));fs.renameSync(tmp,dbFile);}
const now=()=>new Date().toISOString();
function event(pid,kind,details){db.events.unshift({id:db.events.length+1,partnershipId:pid,kind,details,createdAt:now()});db.events=db.events.slice(0,500);save();}
const client=new Client({intents:[GatewayIntentBits.Guilds]});
const owner=process.env.OWNER_DISCORD_ID;
const isOwner=i=>i.user.id===owner;
function inviteCode(v){const m=v.trim().match(/(?:discord\.gg\/|discord(?:app)?\.com\/invite\/)?([A-Za-z0-9-]+)/i);if(!m)throw Error("Convite inválido. Use discord.gg/...");
return m[1];}
async function alert(title,description,color=0x8b5cf6){
 try{const ch=await client.channels.fetch(process.env.ALERT_CHANNEL_ID);if(ch?.isTextBased())await ch.send({embeds:[new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setTimestamp().setFooter({text:"Nexus Community • Nexus Monitor"})]});}
 catch(e){console.error("Falha no alerta:",e.message);}
}
async function verify(){
 for(const p of db.partnerships.filter(x=>x.status==="ACTIVE")){
  try{await client.rest.get(Routes.invite(p.code));p.checkedAt=now();p.lastError=null;save();}
  catch(e){p.checkedAt=now();p.lastError=`Convite não confirmado (HTTP ${e.status||"erro"}).`;save();event(p.id,"INVITE_CHECK_FAILED",p.lastError);
   await alert("⚠️ Convite com problema",`**Servidor:** ${p.name}\n**Registro:** #${p.id}\n**Detalhe:** ${p.lastError}\n\nConfirme manualmente. Isso não prova que a parceria foi encerrada.`,0xf59e0b);}
 }
}
client.once(Events.ClientReady,async c=>{
 console.log(`Nexus Monitor conectado: ${c.user.tag}`);
 setInterval(()=>verify().catch(console.error),Math.max(5,Number(process.env.CHECK_INTERVAL_MINUTES||30))*60000);
 await verify();
});
client.on(Events.InteractionCreate,async i=>{
 if(!i.isChatInputCommand())return;
 if(!isOwner(i))return i.reply({content:"Acesso exclusivo ao proprietário.",ephemeral:true});
 try{
  if(i.commandName==="parcerias"){
   const list=db.partnerships.slice(-25).reverse();
   return i.reply({content:list.length?list.map(p=>`**#${p.id} ${p.name}** — ${p.status==="ACTIVE"?"🟢 Ativa":"🔴 Removida"}\n${p.invite}`).join("\n\n").slice(0,1900):"Nenhuma parceria cadastrada.",ephemeral:true});
  }
  const sub=i.options.getSubcommand();
  if(sub==="adicionar"){
   const name=i.options.getString("servidor",true).trim(),invite=i.options.getString("convite",true).trim();
   const p={id:db.nextId++,name,invite,code:inviteCode(invite),notes:i.options.getString("observacao")||"",status:"ACTIVE",createdAt:now(),checkedAt:null,lastError:null};
   db.partnerships.push(p);save();event(p.id,"CREATED",`Parceria cadastrada: ${name}`);
   await i.reply({content:`Parceria **${name}** cadastrada como #${p.id}.`,ephemeral:true});
   await alert("🤝 Nova parceria cadastrada",`**Servidor:** ${name}\n**Registro:** #${p.id}`);return;
  }
  if(sub==="remover"){
   const id=i.options.getInteger("id",true),p=db.partnerships.find(x=>x.id===id);
   if(!p)return i.reply({content:"Registro não encontrado.",ephemeral:true});
   p.status="REMOVED";save();const reason=i.options.getString("motivo")||"Motivo não informado";
   event(id,"REMOVED",reason);await i.reply({content:`Parceria **${p.name}** marcada como removida.`,ephemeral:true});
   await alert("🚨 Parceria removida",`**Servidor:** ${p.name}\n**Registro:** #${id}\n**Motivo:** ${reason}`,0xef4444);return;
  }
  if(sub==="verificar"){await i.deferReply({ephemeral:true});await verify();return i.editReply("Verificação concluída. Confira os alertas.");}
 }catch(e){console.error(e);const msg=e.message||"Erro";if(i.deferred)return i.editReply(msg);if(i.replied)return i.followUp({content:msg,ephemeral:true});return i.reply({content:msg,ephemeral:true});}
});

const app=express();
app.use(express.urlencoded({extended:false}));
const sessions=new Map();
function page(rows,events){
 const active=rows.filter(x=>x.status==="ACTIVE").length;
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 return `<!doctype html><html lang="pt-br"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nexus Monitor</title><style>
 *{box-sizing:border-box}body{margin:0;background:#090711;color:#eee;font:14px Arial}header{padding:22px;background:linear-gradient(110deg,#1b0c32,#090711);border-bottom:1px solid #7437c8}h1{color:#c49aff;margin:0}main{padding:16px;max-width:1200px;margin:auto}.cards{display:flex;gap:10px;flex-wrap:wrap}.card,.panel{background:#151020;border:1px solid #54258e;border-radius:13px;padding:15px}.card{flex:1;min-width:110px}.n{font-size:27px;font-weight:bold}.panel{margin-top:16px;overflow:auto}table{width:100%;border-collapse:collapse;min-width:700px}td,th{text-align:left;padding:11px;border-bottom:1px solid #30223d}th{color:#c49aff}a{color:#c49aff}li{padding:8px;border-bottom:1px solid #30223d}small{color:#aaa}</style>
 <header><h1>♛ Nexus Monitor</h1><p>Gerenciamento de parcerias • Nexus Community</p></header><main>
 <div class="cards"><div class="card"><div class="n">${active}</div>🟢 Ativas</div><div class="card"><div class="n">${rows.length-active}</div>🔴 Removidas</div><div class="card"><div class="n">${rows.length}</div>📁 Total</div></div>
 <section class="panel"><h2>Tabela de parcerias</h2><p>Verificação de validade dos convites; não confirma se a divulgação permanece publicada.</p><table><tr><th>ID</th><th>Servidor</th><th>Status</th><th>Cadastro</th><th>Última verificação</th><th>Observação</th></tr>
 ${rows.map(p=>`<tr><td>#${p.id}</td><td>${esc(p.name)}</td><td>${p.status==="ACTIVE"?"🟢 Ativa":"🔴 Removida"}</td><td>${new Date(p.createdAt).toLocaleDateString("pt-BR")}</td><td>${p.checkedAt?new Date(p.checkedAt).toLocaleString("pt-BR"):"Pendente"}</td><td>${esc(p.lastError||"")}</td></tr>`).join("")||"<tr><td colspan=6>Nenhuma parceria cadastrada.</td></tr>"}</table></section>
 <section class="panel"><h2>Histórico recente</h2><ul>${events.slice(0,15).map(e=>`<li><b>${esc(e.kind)}</b> — ${esc(e.details)} <small>${new Date(e.createdAt).toLocaleString("pt-BR")}</small></li>`).join("")||"<li>Sem eventos.</li>"}</ul></section></main></html>`;
}
app.get("/login",(req,res)=>res.send(`<meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#090711;color:white;font:16px Arial;padding:30px"><h2 style="color:#c49aff">Nexus Monitor</h2><form method="post"><input name="password" type="password" placeholder="Senha do painel" required style="padding:13px"><button style="padding:13px;background:#7137c8;color:white">Entrar</button></form></body>`));
app.post("/login",(req,res)=>{if(req.body.password!==process.env.DASHBOARD_PASSWORD)return res.status(401).send("Senha incorreta. <a href='/login'>Voltar</a>");const token=crypto.randomBytes(32).toString("hex");sessions.set(token,Date.now());res.setHeader("Set-Cookie",`nexus_session=${token}; HttpOnly; SameSite=Strict; Path=/`);res.redirect("/");});
app.get("/logout",(req,res)=>{const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("nexus_session="))?.split("=")[1];if(token)sessions.delete(token);res.setHeader("Set-Cookie","nexus_session=; Max-Age=0; Path=/; HttpOnly");res.redirect("/login");});
app.get("/",(req,res)=>{const token=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("nexus_session="))?.split("=")[1];if(!token||!sessions.has(token))return res.redirect("/login");res.send(page(db.partnerships,db.events));});
app.listen(Number(process.env.PORT||3000),"0.0.0.0",()=>console.log(`Painel disponível na porta ${process.env.PORT||3000}`));
client.login(process.env.BOT_TOKEN);
