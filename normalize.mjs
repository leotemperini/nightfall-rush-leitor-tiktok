// Nightfall Rush · leitor da live do TikTok (programa separado do jogo, licença AGPL-3.0, veja LICENSE).
// Converte os eventos da biblioteca tiktok-live-connector no formato que o jogo entende.

const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const count = (v, min) => (Number.isFinite(v) ? Math.max(min, Math.floor(v)) : min);

function person(data) {
  const u = data?.user ?? {};
  // biblioteca 2.x entrega o formato do TikTok: @ em displayId e foto em avatarThumb.urlList
  // (uniqueId/profilePicture eram do formato antigo; ficam como reserva)
  const url = u.avatarThumb?.urlList?.[0] ?? u.avatarLarge?.urlList?.[0] ?? u.profilePicture?.urls?.[0];
  return {
    usuario: text(u.displayId, 40) || text(u.uniqueId, 40) || text(u.nickname, 40) || 'alguém',
    foto: typeof url === 'string' && url.startsWith('https://') ? url.slice(0, 500) : '',
  };
}

/**
 * @param {string} kind nome do evento da biblioteca ('gift', 'like', 'follow', 'share'...)
 * @returns {{tipo: string, usuario: string, foto: string, moedas: number, quantidade: number, fimCombo: boolean} | null}
 */
export function normalize(kind, data) {
  const p = person(data);
  switch (kind) {
    case 'gift': {
      const d = data?.giftDetails ?? {};
      // presente de combo (tipo 1) só conta quando o combo termina
      const combo = d.giftType === 1;
      return { tipo: 'presente', ...p, moedas: count(d.diamondCount, 0), quantidade: count(data?.repeatCount, 1), fimCombo: !combo || !!data?.repeatEnd };
    }
    case 'like': {
      // TikTok cru (biblioteca 2.x): count; formato antigo: likeCount
      const n = count(data?.count ?? data?.likeCount, 0);
      return n > 0 ? { tipo: 'curtida', ...p, moedas: 0, quantidade: n, fimCombo: true } : null;
    }
    case 'follow':
      return { tipo: 'seguiu', ...p, moedas: 0, quantidade: 1, fimCombo: true };
    case 'share':
      return { tipo: 'compartilhou', ...p, moedas: 0, quantidade: 1, fimCombo: true };
    default:
      return null;
  }
}
