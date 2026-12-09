// JavaScript, register-commands.js, Node.js 20+, registra comandos globais do Nexus Monitor.
require("dotenv").config();
const { REST, Routes, SlashCommandBuilder } = require("discord.js");
const commands = [
  new SlashCommandBuilder().setName("parceria").setDescription("Gerencia parcerias.")
    .addSubcommand(s => s.setName("adicionar").setDescription("Cadastra uma parceria.")
      .addStringOption(o => o.setName("servidor").setDescription("Nome do servidor").setRequired(true))
      .addStringOption(o => o.setName("convite").setDescription("Convite público Discord").setRequired(true))
      .addStringOption(o => o.setName("observacao").setDescription("Observação opcional")))
    .addSubcommand(s => s.setName("remover").setDescription("Marca parceria removida.")
      .addIntegerOption(o => o.setName("id").setDescription("ID do registro").setRequired(true))
      .addStringOption(o => o.setName("motivo").setDescription("Motivo")))
    .addSubcommand(s => s.setName("verificar").setDescription("Verifica convites agora.")),
  new SlashCommandBuilder().setName("parcerias").setDescription("Lista as parcerias.")
].map(x => x.toJSON());
(async () => {
  if (!process.env.BOT_TOKEN || !process.env.CLIENT_ID) throw new Error("Configure BOT_TOKEN e CLIENT_ID.");
  const rest = new REST({version:"10"}).setToken(process.env.BOT_TOKEN);
  await rest.put(Routes.applicationCommands(process.env.CLIENT_ID), {body:commands});
  console.log("Comandos registrados.");
})().catch(e => { console.error(e); process.exit(1); });
