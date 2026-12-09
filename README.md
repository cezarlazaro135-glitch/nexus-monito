# Nexus Monitor

Bot Discord e painel web para cadastro e acompanhamento de parcerias.

## Railway
Runtime: Node.js 20+
Instalação: `npm install`
Inicialização: `npm start`
Registre comandos uma vez com `npm run register`, após configurar as variáveis.

## Variáveis privadas
`BOT_TOKEN`, `CLIENT_ID`, `OWNER_DISCORD_ID`, `ALERT_CHANNEL_ID`, `DASHBOARD_PASSWORD`.

Nunca publique `.env` nem compartilhe o Bot Token.

## Limitação importante
Sem o bot instalado nos servidores parceiros ou uma integração autorizada com eles, o sistema não consegue observar canais, mensagens ou remoção de anúncios. Ele verifica apenas se o convite público cadastrado continua consultável. Uma falha não prova que a parceria terminou.
