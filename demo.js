/* ============================================================
   demo.js — datos de prueba con la misma forma que la API real.
   Se usan para ver el diseño sin llave de Riot.
   ============================================================ */
(function () {
  const ROSTER = [
    { name: 'DOMDRAVENXXX', tag: 'BLEED', pos: 'BOTTOM', alt: 'MIDDLE' },
    { name: 'yo te esperaré', tag: 'dozy', pos: 'JUNGLE', alt: 'TOP' },
    { name: 'caraphernelia', tag: 'mauu', pos: 'MIDDLE', alt: 'BOTTOM' },
    { name: 'rainbow dash', tag: '24 04', pos: 'TOP', alt: 'JUNGLE' },
    { name: 'ceegeecarieshoe', tag: 'scam', pos: 'UTILITY', alt: 'MIDDLE' },
    { name: 'never true', tag: 'sow', pos: 'JUNGLE', alt: 'MIDDLE' },
  ];

  const POOL = {
    TOP: ['Aatrox', 'Darius', 'Garen', 'Fiora', 'Camille', 'Jax', 'Malphite', 'Ornn', 'Sett', 'Renekton', "K'Sante", 'Gwen', 'Mordekaiser'],
    JUNGLE: ['Lee Sin', 'Vi', 'Viego', 'Sejuani', 'Nidalee', 'Jarvan IV', 'Hecarim', 'Rammus', 'Zac', "Bel'Veth", 'Nocturne', 'Elise'],
    MIDDLE: ['Ahri', 'Syndra', 'Orianna', 'Azir', 'Viktor', 'Yone', 'Sylas', 'Akali', 'Talon', 'Zed', 'Hwei', 'Aurora', 'Vex'],
    BOTTOM: ['Jinx', "Kai'Sa", 'Aphelios', 'Caitlyn', 'Ezreal', 'Xayah', 'Samira', 'Zeri', 'Ashe', 'Sivir', 'Draven', 'Nilah'],
    UTILITY: ['Thresh', 'Nautilus', 'Lulu', 'Nami', 'Rakan', 'Braum', 'Leona', 'Milio', 'Renata Glasc', 'Janna', 'Karma', 'Rell'],
  };

  const RANKS = {
    'domdravenxxx#bleed': { tier: 'DIAMOND', rank: 'III', lp: 42, wins: 61, losses: 54 },
    'yoteesperaré#dozy': { tier: 'EMERALD', rank: 'I', lp: 76, wins: 88, losses: 91 },
    'caraphernelia#mauu': { tier: 'DIAMOND', rank: 'IV', lp: 12, wins: 44, losses: 47 },
    'rainbowdash#2404': { tier: 'PLATINUM', rank: 'II', lp: 88, wins: 39, losses: 41 },
    'ceegeecarieshoe#scam': { tier: 'EMERALD', rank: 'II', lp: 5, wins: 52, losses: 60 },
    'nevertrue#sow': { tier: 'DIAMOND', rank: 'II', lp: 90, wins: 73, losses: 58 },
  };

  let seed = 987654321;
  function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
  function pick(a) { return a[Math.floor(rnd() * a.length)]; }
  function int(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
  function round(v, d) { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; }

  const norm = (s) => s.toLowerCase().replace(/\s+/g, '');
  const kOf = (p) => norm(p.name + '#' + p.tag);

  function championFor(pos) { return pick(POOL[pos]); }

  function makePlayer(p, pos, teamId, side) {
    const base = {
      TOP: { k: [5, 9], d: [3, 7], a: [4, 9], cs: [180, 260], gold: [11500, 15500], dmg: [16000, 28000], vis: [18, 34], taken: [18000, 30000] },
      JUNGLE: { k: [4, 8], d: [3, 7], a: [8, 14], cs: [120, 190], gold: [10000, 13500], dmg: [11000, 21000], vis: [22, 40], taken: [17000, 28000] },
      MIDDLE: { k: [6, 11], d: [3, 6], a: [5, 10], cs: [180, 270], gold: [12000, 16000], dmg: [20000, 34000], vis: [18, 32], taken: [14000, 24000] },
      BOTTOM: { k: [6, 12], d: [3, 7], a: [5, 10], cs: [190, 290], gold: [12500, 17000], dmg: [22000, 38000], vis: [16, 28], taken: [12000, 22000] },
      UTILITY: { k: [1, 5], d: [4, 9], a: [11, 20], cs: [25, 55], gold: [7500, 10500], dmg: [6000, 14000], vis: [38, 66], taken: [11000, 20000] },
    }[pos];
    return {
      puuid: kOf(p),
      name: p.name,
      tag: p.tag,
      champion: championFor(pos),
      teamId,
      pos,
      kills: int(base.k[0], base.k[1]),
      deaths: int(base.d[0], base.d[1]),
      assists: int(base.a[0], base.a[1]),
      cs: int(base.cs[0], base.cs[1]),
      gold: int(base.gold[0], base.gold[1]),
      vision: int(base.vis[0], base.vis[1]),
      wardsP: int(9, 26),
      wardsK: int(2, 8),
      ctrlWards: int(1, 5),
      dmg: int(base.dmg[0], base.dmg[1]),
      dmgTaken: int(base.taken[0], base.taken[1]),
      dmgMit: int(9000, 32000),
      cc: int(8, 45),
      heal: int(600, 5200),
      level: int(13, 18),
      multik: [int(0, 2), int(0, 1), rnd() > 0.9 ? 1 : 0, rnd() > 0.985 ? 1 : 0],
      firstBlood: rnd() > 0.78,
      firstTower: rnd() > 0.7,
      turretDmg: int(600, 4200),
      objStolen: rnd() > 0.9 ? 1 : 0,
      timeDead: int(180, 620),
      soloKills: int(0, 4),
      goldSpent: 0,
      keystone: pick([8005, 8112, 8010, 8214, 8437, 9923]),
      spells: [int(1, 14), int(1, 14)],
      side,
    };
  }

  function makeMatch(index) {
    const shuffled = ROSTER.slice().sort(() => rnd() - 0.5);
    const sitOut = rnd() > 0.62 ? shuffled.pop() : null; // a veces juegan 5
    const players = shuffled.slice(0, 6);
    const winTeam = rnd() > 0.45 ? 100 : 200;
    const duration = int(21 * 60, 38 * 60);
    const teams = [100, 200].map((teamId) => ({
      teamId,
      win: teamId === winTeam,
      kills: 0, barons: int(0, 2), dragons: int(1, 5), towers: int(2, 11),
      inhibs: int(0, 3), heralds: int(0, 2),
    }));

    const participants = [];
    players.forEach((p, i) => {
      // 5 del grupo en un equipo; si juegan 6, el sexto va al otro lado
      const teamId = i < 5 ? 100 : 200;
      const pos = rnd() > 0.88 ? p.alt : p.pos;
      const row = makePlayer(p, pos, teamId, teamId);
      if (teamId === winTeam) {
        row.gold = Math.round(row.gold * 1.07);
        row.kills = Math.round(row.kills * 1.25);
        row.deaths = Math.max(1, Math.round(row.deaths * 0.72));
        row.assists = Math.round(row.assists * 1.15);
      }
      participants.push(row);
    });

    // relleno hasta 10 jugadores
    const filledPositions = participants.map((p) => p.pos);
    const need = { 100: 5 - participants.filter((p) => p.teamId === 100).length, 200: 5 - participants.filter((p) => p.teamId === 200).length };
    [100, 200].forEach((teamId) => {
      for (let n = 0; n < need[teamId]; n++) {
        const openPos = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'].find((q) => {
          const used = participants.filter((p) => p.teamId === teamId && p.pos === q).length;
          return used === 0;
        }) || 'UTILITY';
        const fake = makePlayer({ name: pick(['random', 'soloq', 'flexguy', 'anon']), tag: String(int(100, 999)) }, openPos, teamId, teamId);
        fake.puuid = 'fake-' + Math.random();
        participants.push(fake);
      }
    });

    teams.forEach((t) => {
      t.kills = participants.filter((p) => p.teamId === t.teamId).reduce((s, p) => s + p.kills, 0);
      t.gold = participants.filter((p) => p.teamId === t.teamId).reduce((s, p) => s + p.gold, 0);
    });
    participants.forEach((p) => { p.goldSpent = Math.round(p.gold * 0.93); });

    const creation = Date.now() - (index * 1.7 + rnd() * 1.4) * 86400000;
    return {
      id: 'LA1_' + Math.floor(creation / 1000) + index,
      creation: Math.floor(creation),
      duration,
      version: '15.23.1',
      queue: 440,
      teams,
      participants,
      sitOut: sitOut ? sitOut.name : null,
    };
  }

  const matches = [];
  for (let i = 0; i < 27; i++) matches.push(makeMatch(i));

  window.DEMO = {
    players: ROSTER.map((p) => ({ name: p.name, tag: p.tag })),
    matches,
    ranks: RANKS,
    platform: 'la1',
    keyOf: kOf,
  };
})();
