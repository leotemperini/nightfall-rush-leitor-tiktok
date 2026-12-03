# Leitor da live do TikTok (Nightfall Rush)

Programa pequeno e **separado do jogo** que lê os eventos de uma live do TikTok (presentes, curtidas, seguir, compartilhar) e os repassa ao Nightfall Rush. Usa a biblioteca [tiktok-live-connector](https://github.com/zerodytrash/TikTok-Live-Connector), licença AGPL-3.0; por isso este leitor também é AGPL-3.0 (texto em `LICENSE`) e seu código fica aberto. O jogo em si é outro programa e só conversa com o leitor por linhas JSON:

- entrada: `{"cmd":"connect","user":"fulano"}` e `{"cmd":"disconnect"}`
- saída: `{"status":"conectado|reconectando|erro|desligado","msg":"..."}` e `{"event":{"tipo","usuario","foto","moedas","quantidade","fimCombo"}}`

Rodar sozinho: `npm install` e depois `node index.mjs`, digitando os comandos acima.

Conexão não oficial: o TikTok não tem API pública para isso. Quando ele muda algo, a biblioteca precisa ser atualizada.
