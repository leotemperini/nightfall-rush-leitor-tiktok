// Nightfall Rush · leitor da live do TikTok.
// Copyright (C) 2026 Nightfall Rush. Licença AGPL-3.0 (veja LICENSE); usa a biblioteca tiktok-live-connector.
//
// Programa separado do jogo. O jogo o abre e conversa com ele por linhas JSON:
//   entrada (stdin):  {"cmd":"connect","user":"fulano"}   {"cmd":"disconnect"}
//   saída  (stdout):  {"status":"conectado"|"reconectando"|"erro"|"desligado","msg":"..."}   {"event":{...}}
import { createInterface } from 'node:readline';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { normalize } from './normalize.mjs';
import { classify, Reconnect } from './retry.mjs';

const send = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const status = (s, msg) => send(msg ? { status: s, msg } : { status: s });

let conn = null;
let user = '';
let timer = null;
let session = 0; // muda a cada conectar/desconectar: eventos de uma conexão velha são ignorados
const retry = new Reconnect();

function stop() {
  session++;
  clearTimeout(timer);
  timer = null;
  const c = conn;
  conn = null;
  if (c) Promise.resolve().then(() => c.disconnect()).catch(() => {});
}

function failed(err, id) {
  if (id !== session) return;
  // detalhe técnico para quem investiga (o jogo mostra só o aviso curto)
  process.stderr.write(`falha: ${err?.message ?? err}
`);
  const kind = classify(err);
  const next = retry.fail(kind);
  const c = conn;
  conn = null;
  if (c) Promise.resolve().then(() => c.disconnect()).catch(() => {});
  if (next.stop) {
    status('erro', `Não achei live ativa em @${user}. Confira o @ e se a live está no ar, e clique em Conectar de novo.`);
    return;
  }
  const s = Math.round(next.delay / 1000);
  status('reconectando', kind === 'offline' ? `Não achei live ativa em @${user}; tento de novo em ${s} s` : `Conexão caiu; tento de novo em ${s} s`);
  timer = setTimeout(() => open(id), next.delay);
}

function open(id) {
  if (id !== session) return;
  const c = new TikTokLiveConnection(user, {});
  conn = c;
  const forward = (kind) => (data) => {
    if (id !== session) return;
    const e = normalize(kind, data);
    // combo em andamento não vai: o jogo só conta o fim
    if (e && (e.tipo !== 'presente' || e.fimCombo)) send({ event: e });
  };
  c.on(WebcastEvent.GIFT, forward('gift'));
  c.on(WebcastEvent.LIKE, forward('like'));
  c.on(WebcastEvent.FOLLOW, forward('follow'));
  c.on(WebcastEvent.SHARE, forward('share'));
  c.on(WebcastEvent.STREAM_END, () => failed(new Error('stream ended: offline'), id));
  c.on(ControlEvent.DISCONNECTED, () => {
    if (id === session && conn === c) failed(new Error('disconnected'), id);
  });
  c.connect().then(
    () => {
      if (id !== session) return;
      retry.ok();
      status('conectado', `@${user}`);
    },
    (err) => failed(err, id),
  );
}

createInterface({ input: process.stdin }).on('line', (line) => {
  let m;
  try {
    m = JSON.parse(line);
  } catch {
    return;
  }
  if (m?.cmd === 'connect' && typeof m.user === 'string') {
    stop();
    user = m.user.trim().replace(/^@/, '').slice(0, 40);
    retry.ok();
    status('reconectando', `conectando em @${user}`);
    open(session);
  } else if (m?.cmd === 'disconnect') {
    stop();
    status('desligado');
  }
});
// o jogo fechou: o leitor fecha junto
process.stdin.on('end', () => {
  stop();
  process.exit(0);
});
process.on('uncaughtException', (err) => status('erro', String(err?.message ?? err)));
process.on('unhandledRejection', (err) => status('erro', String(err?.message ?? err)));
status('desligado');
