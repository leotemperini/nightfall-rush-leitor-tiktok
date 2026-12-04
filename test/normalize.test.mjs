import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize } from '../normalize.mjs';

// formato real do tiktok-live-connector 2.5 (proto do TikTok): o @ vem em displayId e a foto em avatarThumb
const user = { displayId: 'fulano', nickname: 'Fulano', avatarThumb: { urlList: ['https://p16.tiktokcdn.com/a.webp', 'https://x/b.jpg'] } };
const gift = (o) => ({ user, repeatCount: 1, repeatEnd: 0, giftDetails: { giftName: 'Rose', giftType: 1, diamondCount: 1 }, ...o });

test('rosa em combo ainda não terminou', () => {
  assert.deepEqual(normalize('gift', gift({ repeatCount: 3 })), {
    tipo: 'presente', usuario: 'fulano', foto: 'https://p16.tiktokcdn.com/a.webp', moedas: 1, quantidade: 3, fimCombo: false,
  });
});

test('rosa no fim do combo', () => {
  const e = normalize('gift', gift({ repeatCount: 10, repeatEnd: 1 }));
  assert.equal(e.fimCombo, true);
  assert.equal(e.quantidade, 10);
});

test('presente sem combo conta na hora', () => {
  const e = normalize('gift', gift({ giftDetails: { giftType: 2, diamondCount: 500 } }));
  assert.equal(e.fimCombo, true);
  assert.equal(e.moedas, 500);
});

test('curtida, seguir e compartilhar', () => {
  assert.deepEqual(normalize('like', { user, likeCount: 15 }), {
    tipo: 'curtida', usuario: 'fulano', foto: 'https://p16.tiktokcdn.com/a.webp', moedas: 0, quantidade: 15, fimCombo: true,
  });
  assert.equal(normalize('follow', { user }).tipo, 'seguiu');
  assert.equal(normalize('share', { user }).tipo, 'compartilhou');
});

test('tipo desconhecido é ignorado e usuário sem nome vira alguém', () => {
  assert.equal(normalize('chat', { user, comment: 'oi' }), null);
  const e = normalize('follow', {});
  assert.equal(e.usuario, 'alguém');
  assert.equal(e.foto, '');
});

test('foto que não é https não passa; números estranhos viram valores seguros', () => {
  const e = normalize('gift', gift({ user: { uniqueId: 'x', profilePicture: { urls: ['http://inseguro/a.jpg'] } }, repeatCount: -4, giftDetails: { giftType: 2, diamondCount: 'muito' } }));
  assert.equal(e.foto, '');
  assert.equal(e.quantidade, 1);
  assert.equal(e.moedas, 0);
});

test('curtida sem quantidade não vira evento', () => {
  assert.equal(normalize('like', { likeCount: 0 }), null);
  assert.equal(normalize('like', {}), null);
});

test('formato antigo (uniqueId + profilePicture) continua valendo', () => {
  const old = { uniqueId: 'velho', profilePicture: { urls: ['https://p16.tiktokcdn.com/v.webp'] } };
  const e = normalize('follow', { user: old });
  assert.equal(e.usuario, 'velho');
  assert.equal(e.foto, 'https://p16.tiktokcdn.com/v.webp');
});

test('sem @ usa o apelido antes de cair em alguém', () => {
  assert.equal(normalize('follow', { user: { displayId: '', nickname: 'Maria' } }).usuario, 'Maria');
});

// visto numa live real em 03/12/2026: o TikTok cru manda a quantidade de curtidas em "count"
test('curtidas no formato do TikTok cru (count)', () => {
  const e = normalize('like', { user, count: 14, total: '170884' });
  assert.equal(e.tipo, 'curtida');
  assert.equal(e.quantidade, 14);
});
