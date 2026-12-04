// Nightfall Rush · leitor da live do TikTok (programa separado do jogo, licença AGPL-3.0, veja LICENSE).
// Quando tentar de novo depois de uma queda, e quando desistir.

const DELAYS = [5000, 10000, 20000, 60000];
/** erros seguidos de "live fora do ar" antes de parar de tentar */
const OFFLINE_LIMIT = 3;

export function retryDelay(attempt) {
  return DELAYS[Math.min(attempt, DELAYS.length - 1)];
}

/** 'offline': a live não está no ar ou o @ não existe; 'rede': qualquer outra falha. */
export function classify(err) {
  const name = err?.name ?? '';
  const msg = String(err?.message ?? '').toLowerCase();
  // "sem Room ID" / user_not_found: é como o tiktok-live-connector 2.5 responde para conta fora do ar ou @ inexistente
  if (
    name === 'UserOfflineError' ||
    /offline|isn't online|not online|not found|not_found|does not exist|no live|retrieve room id/.test(msg)
  )
    return 'offline';
  return 'rede';
}

export class Reconnect {
  attempt = 0;
  offline = 0;

  ok() {
    this.attempt = 0;
    this.offline = 0;
  }

  /** @returns {{stop: boolean, delay: number}} */
  fail(kind) {
    if (kind === 'offline') this.offline++;
    else this.offline = 0;
    if (this.offline >= OFFLINE_LIMIT) return { stop: true, delay: 0 };
    return { stop: false, delay: retryDelay(this.attempt++) };
  }
}
