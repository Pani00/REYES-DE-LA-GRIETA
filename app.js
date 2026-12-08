/* ============================================================
   Flex Six — historial Flex de un grupo fijo de jugadores
   Datos: Riot API (account-v1, summoner-v4, league-v4, match-v5)
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------- */
  /* Configuración                                              */
  /* ---------------------------------------------------------- */
  const PLAYERS = [
    { name: 'DOMDRAVENXXX', tag: 'BLEED' },
    { name: 'yo te esperaré', tag: 'dozy' },
    { name: 'caraphernelia', tag: 'mauu' },
    { name: 'rainbow dash', tag: '24 04' },
    { name: 'ceegeecarieshoe', tag: 'scam' },
    { name: 'never true', tag: 'sow' },
  ];

  const FLEX_QUEUE = 440;

  const CLUSTER = {
    na1: 'americas', br1: 'americas', la1: 'americas', la2: 'americas', oc1: 'americas',
    kr: 'asia', jp1: 'asia',
    euw1: 'europe', eun1: 'europe', tr1: 'europe', ru: 'europe',
    ph2: 'sea', sg2: 'sea', th2: 'sea', tw2: 'sea', vn2: 'sea',
  };

  const TIERS = ['IRON', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM', 'EMERALD', 'DIAMOND', 'MASTER', 'GRANDMASTER', 'CHALLENGER'];
  const TIER_SHORT = { IRON: 'HIER', BRONZE: 'BRZ', SILVER: 'PLAT', GOLD: 'ORO', PLATINUM: 'PLA', EMERALD: 'ESM', DIAMOND: 'DIA', MASTER: 'MAST', GRANDMASTER: 'GM', CHALLENGER: 'CHAL', UNRANKED: 'S/R' };
  const TIER_ES = { IRON: 'Hierro', BRONZE: 'Bronce', SILVER: 'Plata', GOLD: 'Oro', PLATINUM: 'Platino', EMERALD: 'Esmeralda', DIAMOND: 'Diamante', MASTER: 'Master', GRANDMASTER: 'Gran Maestro', CHALLENGER: 'Challenger', UNRANKED: 'Sin clasificar' };
  const RANK_ES = { I: 'I', II: 'II', III: 'III', IV: 'IV' };
  const POS = { TOP: 'Top', JUNGLE: 'Jungla', MIDDLE: 'Mid', BOTTOM: 'Bot', UTILITY: 'Support', '': 'Flex' };
  const POS_ORDER = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

  const CHAMP_FIX = {
    "Kai'Sa": 'Kaisa', "Cho'Gath": 'Chogath', "K'Sante": 'KSante', "Bel'Veth": 'Belveth',
    'Renata Glasc': 'Renata', 'Dr. Mundo': 'DrMundo', 'Nunu & Willump': 'Nunu', 'Wukong': 'MonkeyKing',
    "Rek'Sai": 'RekSai', "Vel'Koz": 'Velkoz', "Kog'Maw": 'KogMaw', 'LeBlanc': 'Leblanc',
    'Miss Fortune': 'MissFortune', 'Tahm Kench': 'TahmKench', 'Xin Zhao': 'XinZhao',
    'Aurelion Sol': 'AurelionSol', 'Jarvan IV': 'JarvanIV', 'Lee Sin': 'LeeSin',
    'Master Yi': 'MasterYi', 'Twisted Fate': 'TwistedFate',
  };
  let DDV = '15.23.1';

  const $ = (sel) => document.querySelector(sel);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
  const keyOf = (name, tag) => norm(name + '#' + tag);
  const pct = (v) => (isFinite(v) ? Math.round(v * 100) + '%' : '—');
  const num = (v, d) => (isFinite(v) ? Number(v).toFixed(d == null ? 1 : d) : '—');
  const int = (v) => (isFinite(v) ? Math.round(v).toLocaleString('es-ES') : '—');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const STATE = {
    cfg: { key: '', platform: 'la1', count: 60, min: 5 },
    players: {},      // key -> { name, tag, puuid, rank, games }
    matches: [],      // partidas recortadas que cumplen el filtro
    analysis: null,
    champsFilter: { player: 'all', search: '', sort: 'games', dir: 1 },
    sortKey: null,
  };

  const log = (msg) => {
    const box = $('#logBox');
    if (!box) return;
    const line = document.createElement('div');
    line.textContent = '› ' + msg;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  };
  const setStatus = (text, p) => {
    $('#statusPanel').classList.remove('hidden');
    $('#statusText').textContent = text;
    const pc = clamp(Math.round((p || 0) * 1000) / 10, 0, 100);
    $('#statusPct').textContent = pc + '%';
    $('#progressBar').style.width = pc + '%';
  };

  /* ---------------------------------------------------------- */
  /* Utilidades de presentación                                 */
  /* ---------------------------------------------------------- */
  function champIcon(name, size) {
    const file = CHAMP_FIX[name] || String(name || '?').replace(/[^A-Za-z0-9]/g, '');
    const s = size || 26;
    return `<img src="https://ddragon.leagueoflegends.com/cdn/${DDV}/img/champion/${encodeURIComponent(file)}.png" width="${s}" height="${s}" alt="${esc(name)}" loading="lazy" onerror="this.style.visibility='hidden'">`;
  }
  function champCell(name, small) {
    if (!name) return '<span class="muted">—</span>';
    return `<span class="cell-champ">${champIcon(name, 26)}<span class="nm"><b>${esc(name)}</b>${small ? `<span>${esc(small)}</span>` : ''}</span></span>`;
  }
  function wrBar(wr, games) {
    const p = clamp(Math.round(wr * 100), 0, 100);
    return `<span class="wr-wrap"><span class="bar ${p < 50 ? 'low' : ''}"><i style="width:${p}%"></i></span><b class="${p >= 50 ? 'win-txt' : 'loss-txt'}">${p}%</b></span>`;
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }
  function fmtDur(sec) {
    const m = Math.floor(sec / 60), s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  function ago(ts) {
    const d = Math.floor((Date.now() - ts) / 86400000);
    if (d <= 0) return 'hoy';
    if (d === 1) return 'ayer';
    if (d < 30) return `hace ${d} días`;
    return `hace ${Math.round(d / 30)} meses`;
  }
  function kdaOf(k, d, a) { return (k + a) / Math.max(1, d); }

  /* ---------------------------------------------------------- */
  /* LP hasta Master                                            */
  /* ---------------------------------------------------------- */
  function totalLp(tier, rank, lp) {
    const ti = TIERS.indexOf(tier);
    if (ti < 0) return null;
    if (ti >= TIERS.indexOf('MASTER')) return 2800;
    const divs = { IV: 0, III: 1, II: 2, I: 3 }[rank];
    if (divs == null) return null;
    return ti * 400 + divs * 100 + (lp || 0);
  }
  function lpToMaster(rank) {
    if (!rank || !rank.tier) return null;
    const t = totalLp(rank.tier, rank.rank, rank.lp);
    if (t == null) return null;
    return { remaining: Math.max(0, 2800 - t), progress: clamp(t / 2800, 0, 1), done: t >= 2800 };
  }

  /* ---------------------------------------------------------- */
  /* API de Riot                                                */
  /* ---------------------------------------------------------- */
  const limiter = { stamps: [], window: 120000, max: 92, perSec: 18 };

  async function gate() {
    for (let i = 0; i < 900; i++) {
      const now = Date.now();
      limiter.stamps = limiter.stamps.filter((t) => now - t < limiter.window);
      const lastSec = limiter.stamps.filter((t) => now - t < 1000).length;
      if (limiter.stamps.length >= limiter.max) { await sleep(1500); continue; }
      if (lastSec >= limiter.perSec) { await sleep(130); continue; }
      limiter.stamps.push(now);
      return;
    }
  }

  async function riot(host, path, tries) {
    tries = tries || 0;
    await gate();
    const res = await fetch(`https://${host}${path}`, { headers: { 'X-Riot-Token': STATE.cfg.key } });
    if (res.status === 429 && tries < 4) {
      const wait = (Number(res.headers.get('Retry-After')) || 5) * 1000 + 400;
      log(`La llave llegó a su límite. Espero ${Math.round(wait / 1000)} s y sigo.`);
      await sleep(wait);
      return riot(host, path, tries + 1);
    }
    if (res.status === 404) return null;
    if (res.status === 401 || res.status === 403) throw new Error('La llave de Riot no es válida o ya caducó.');
    if (!res.ok) throw new Error(`Error ${res.status} al pedir ${path.split('?')[0]}`);
    return res.json();
  }

  /* caché de partidas recortadas */
  const CACHE_KEY = 'f6.matchcache.v1';
  let CACHE = {};
  try { CACHE = JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch (e) { CACHE = {}; }
  function saveCache() {
    try {
      const ids = Object.keys(CACHE);
      if (ids.length > 260) ids.slice(0, ids.length - 260).forEach((id) => delete CACHE[id]);
      localStorage.setItem(CACHE_KEY, JSON.stringify(CACHE));
    } catch (e) { /* cuota llena: seguimos sin caché */ }
  }

  function trimMatch(m) {
    const i = m.info;
    const parts = (i.participants || []).map((p) => ({
      puuid: p.puuid,
      name: p.riotIdGameName || p.summonerName || '',
      tag: p.riotIdTagline || '',
      champion: p.championName,
      teamId: p.teamId,
      pos: p.teamPosition || p.individualPosition || '',
      kills: p.kills || 0, deaths: p.deaths || 0, assists: p.assists || 0,
      cs: (p.totalMinionsKilled || 0) + (p.neutralMonstersKilled || 0),
      gold: p.goldEarned || 0, goldSpent: p.goldSpent || 0,
      vision: p.visionScore || 0, wardsP: p.wardsPlaced || 0, wardsK: p.wardsKilled || 0,
      ctrlWards: (p.challenges && p.challenges.controlWardsPlaced) || 0,
      dmg: p.totalDamageDealtToChampions || 0, dmgTaken: p.totalDamageTaken || 0,
      dmgMit: p.damageSelfMitigated || 0, cc: p.timeCCingOthers || 0, heal: p.totalHeal || 0,
      level: p.champLevel || 0,
      multik: [p.doubleKills || 0, p.tripleKills || 0, p.quadraKills || 0, p.pentaKills || 0],
      firstBlood: !!p.firstBloodKill, firstTower: !!p.firstTowerKill,
      turretDmg: p.damageDealtToTurrets || 0, objStolen: p.objectivesStolen || 0,
      timeDead: p.totalTimeSpentDead || 0,
      soloKills: (p.challenges && p.challenges.soloKills) || 0,
      keystone: (p.perks && p.perks.styles && p.perks.styles[0] && p.perks.styles[0].selections && p.perks.styles[0].selections[0] && p.perks.styles[0].selections[0].perk) || 0,
      spells: [p.summoner1Id || 0, p.summoner2Id || 0],
    }));
    const teams = (i.teams || []).map((t) => {
      const o = t.objectives || {};
      return {
        teamId: t.teamId, win: !!t.win,
        bans: (t.bans || []).map((b) => b.championId).filter(Boolean),
        kills: (o.champion && o.champion.kills) || 0,
        barons: (o.baron && o.baron.kills) || 0,
        dragons: (o.dragon && o.dragon.kills) || 0,
        towers: (o.tower && o.tower.kills) || 0,
        inhibs: (o.inhibitor && o.inhibitor.kills) || 0,
        heralds: (o.riftHerald && o.riftHerald.kills) || 0,
      };
    });
    teams.forEach((t) => { t.gold = parts.filter((p) => p.teamId === t.teamId).reduce((s, p) => s + p.gold, 0); });
    return {
      id: m.metadata.matchId, creation: i.gameCreation, duration: i.gameDuration || 0,
      version: i.gameVersion || '', queue: i.queueId, teams, participants: parts,
    };
  }

  /* ---------------------------------------------------------- */
  /* Carga de datos reales                                      */
  /* ---------------------------------------------------------- */
  async function loadFromRiot() {
    const cfg = STATE.cfg;
    const cluster = CLUSTER[cfg.platform] || 'americas';
    STATE.players = {};
    $('#logBox').innerHTML = '';
    setStatus('Conectando con Riot…', 0.02);
    $('#btnLoad').disabled = true;

    try {
      const idsByPlayer = {};
      const perPlayer = 4;
      const totalPre = PLAYERS.length * perPlayer;
      let step = 0;

      for (const p of PLAYERS) {
        const k = keyOf(p.name, p.tag);
        STATE.players[k] = { name: p.name, tag: p.tag, rank: null, puuid: null, level: null, error: null };
        setStatus(`Buscando la cuenta ${p.name}#${p.tag}…`, step / (totalPre + 30));
        let acc = null;
        try {
          acc = await riot(cluster, `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(p.name)}/${encodeURIComponent(p.tag)}`);
        } catch (e) {
          STATE.players[k].error = e.message;
          throw e;
        }
        step++;
        if (!acc) {
          STATE.players[k].error = 'Cuenta no encontrada. Revisa el nombre, el tag y el servidor.';
          log(`${p.name}#${p.tag}: no existe en ${cfg.platform.toUpperCase()}.`);
          step += 3;
          continue;
        }
        STATE.players[k].puuid = acc.puuid;

        const sum = await riot(cfg.platform, `/lol/summoner/v4/summoners/by-puuid/${acc.puuid}`);
        step++;
        if (sum) STATE.players[k].level = sum.summonerLevel;

        let entries = await riot(cfg.platform, `/lol/league/v4/entries/by-puuid/${acc.puuid}`);
        step++;
        if (!entries && sum && sum.id) entries = await riot(cfg.platform, `/lol/league/v4/entries/by-summoner/${sum.id}`);
        step++;
        const flex = (entries || []).find((e) => e.queueType === 'RANKED_FLEX_SR');
        if (flex) {
          STATE.players[k].rank = { tier: flex.tier, rank: flex.rank, lp: flex.leaguePoints, wins: flex.wins, losses: flex.losses };
        }

        const ids = await riot(cluster, `/lol/match/v5/matches/by-puuid/${acc.puuid}/ids?queue=${FLEX_QUEUE}&type=ranked&start=0&count=${cfg.count}`);
        idsByPlayer[k] = ids || [];
        log(`${p.name}: ${idsByPlayer[k].length} partidas Flex recientes, ${flex ? `${TIER_ES[flex.tier]} ${flex.rank} ${flex.leaguePoints} LP` : 'sin clasificar'}.`);
        renderStrip();
      }

      /* candidatas: las que aparecen en el historial de al menos N jugadores */
      const counts = {};
      Object.values(idsByPlayer).forEach((ids) => ids.forEach((id) => { counts[id] = (counts[id] || 0) + 1; }));
      let candidates = Object.keys(counts).filter((id) => counts[id] >= Math.max(2, cfg.min - 2));
      const tsOf = (id) => Number(String(id).split('_')[1]) || 0;
      candidates.sort((a, b) => tsOf(b) - tsOf(a));
      candidates = candidates.slice(0, Math.min(candidates.length, cfg.count + 10));

      const missing = candidates.filter((id) => !CACHE[id]);
      log(`${candidates.length} partidas candidatas, ${missing.length} por leer.`);
      const totalSteps = totalPre + missing.length + 4;
      setStatus(`Leyendo ${candidates.length} partidas Flex…`, totalPre / totalSteps);

      let done = 0;
      const out = [];
      for (const id of candidates) {
        let m = CACHE[id];
        if (!m) {
          const raw = await riot(cluster, `/lol/match/v5/matches/${id}`);
          if (raw) { m = trimMatch(raw); CACHE[id] = m; }
        }
        done++;
        if (done % 5 === 0) { setStatus(`Leyendo partidas… ${done}/${candidates.length}`, (totalPre + done) / totalSteps); saveCache(); }
        if (m && m.queue === FLEX_QUEUE) out.push(m);
      }
      saveCache();

      const keep = out.filter((m) => ourParticipants(m).length >= Math.max(2, cfg.min));
      keep.sort((a, b) => b.creation - a.creation);
      if (keep.length) DDV = (keep[0].version || DDV).split('.').slice(0, 3).join('.');

      STATE.matches = keep;
      log(`Listo: ${keep.length} partidas Flex con ${cfg.min} o más del grupo.`);
      setStatus('Listo.', 1);
      renderAll();
    } catch (e) {
      setStatus('Error: ' + e.message, 0);
      log('Error: ' + e.message);
      $('#emptyState').classList.remove('hidden');
      throw e;
    } finally {
      $('#btnLoad').disabled = false;
    }
  }

  /* ---------------------------------------------------------- */
  /* Análisis                                                   */
  /* ---------------------------------------------------------- */
  function rosterIndex() {
    const byKey = {}, byPuuid = {};
    PLAYERS.forEach((p) => { byKey[keyOf(p.name, p.tag)] = keyOf(p.name, p.tag); });
    Object.keys(STATE.players).forEach((k) => {
      const pl = STATE.players[k];
      if (pl && pl.puuid) byPuuid[pl.puuid] = k;
    });
    return { byKey, byPuuid };
  }
  function ourParticipants(m) {
    const idx = rosterIndex();
    return m.participants.filter((p) => {
      const k = keyOf(p.name, p.tag);
      return idx.byKey[k] || idx.byPuuid[p.puuid] || false;
    });
  }
  function keyFor(p) {
    const idx = rosterIndex();
    return idx.byKey[keyOf(p.name, p.tag)] || idx.byPuuid[p.puuid] || null;
  }

  function analyze(matches) {
    const rows = [];
    const perMatch = [];
    const objRows = [];
    const duoMap = {};
    const playerMap = {};
    PLAYERS.forEach((p) => {
      const k = keyOf(p.name, p.tag);
      playerMap[k] = { key: k, name: p.name, tag: p.tag, rows: [], champs: {} };
    });

    matches.forEach((m) => {
      const ours = ourParticipants(m);
      if (!ours.length) return;
      const keySet = new Set(ours.map((p) => keyFor(p)).filter(Boolean));
      const teamCount = {};
      ours.forEach((p) => { teamCount[p.teamId] = (teamCount[p.teamId] || 0) + 1; });
      const mainTeam = Object.keys(teamCount).sort((a, b) => teamCount[b] - teamCount[a])[0];
      const mainTeamObj = m.teams.find((t) => String(t.teamId) === String(mainTeam)) || { win: false };

      const teamKills = {}, teamGold = {}, teamDmg = {};
      m.teams.forEach((t) => {
        const ps = m.participants.filter((p) => p.teamId === t.teamId);
        teamKills[t.teamId] = ps.reduce((s, p) => s + p.kills, 0) || 1;
        teamGold[t.teamId] = ps.reduce((s, p) => s + p.gold, 0) || 1;
        teamDmg[t.teamId] = ps.reduce((s, p) => s + p.dmg, 0) || 1;
      });

      const durMin = Math.max(1, (m.duration || 1) / 60);

      ours.forEach((p) => {
        const k = keyFor(p);
        if (!k || !playerMap[k]) return;
        const enemies = m.participants.filter((e) => e.teamId !== p.teamId);
        const lane = enemies.find((e) => e.pos && e.pos === p.pos) || null;
        const myTeam = m.teams.find((t) => t.teamId === p.teamId) || {};
        const row = {
          key: k, matchId: m.id, creation: m.creation, duration: m.duration, win: !!myTeam.win,
          champion: p.champion, pos: p.pos,
          kills: p.kills, deaths: p.deaths, assists: p.assists,
          cs: p.cs, gold: p.gold, vision: p.vision, wardsP: p.wardsP, wardsK: p.wardsK,
          ctrlWards: p.ctrlWards, dmg: p.dmg, dmgTaken: p.dmgTaken, dmgMit: p.dmgMit,
          cc: p.cc, heal: p.heal, level: p.level, turretDmg: p.turretDmg,
          multik: p.multik, firstBlood: p.firstBlood, firstTower: p.firstTower,
          soloKills: p.soloKills, timeDead: p.timeDead, goldSpent: p.goldSpent,
          kp: (p.kills + p.assists) / teamKills[p.teamId],
          dmgShare: p.dmg / teamDmg[p.teamId],
          goldShare: p.gold / teamGold[p.teamId],
          csMin: p.cs / durMin, gpm: p.gold / durMin, dpm: p.dmg / durMin, vspm: p.vision / durMin,
          laneChamp: lane ? lane.champion : null,
          enemyChamps: enemies.map((e) => e.champion),
          teamObj: myTeam,
          goldDiff: (teamGold[p.teamId] || 0) - (teamGold[enemies[0] ? enemies[0].teamId : 0] || 0),
        };
        rows.push(row);
        playerMap[k].rows.push(row);
        if (!playerMap[k].champs[p.champion]) playerMap[k].champs[p.champion] = [];
        playerMap[k].champs[p.champion].push(row);
      });

      /* duos: jugadores del grupo en el mismo equipo */
      const byTeam = {};
      ours.forEach((p) => {
        const k = keyFor(p);
        if (!k) return;
        const t = (byTeam[p.teamId] = byTeam[p.teamId] || []);
        if (!t.includes(k)) t.push(k);
      });
      const teamObjOf = (t) => m.teams.find((x) => String(x.teamId) === String(t)) || {};
      Object.keys(byTeam).forEach((t) => {
        const list = byTeam[t].slice().sort();
        const teamWin = !!teamObjOf(t).win;
        for (let a = 0; a < list.length; a++) {
          for (let b = a + 1; b < list.length; b++) {
            const pk = list[a] + '|' + list[b];
            if (!duoMap[pk]) duoMap[pk] = { a: list[a], b: list[b], games: 0, wins: 0 };
            duoMap[pk].games++;
            if (teamWin) duoMap[pk].wins += 1;
          }
        }
      });

      perMatch.push({
        id: m.id, creation: m.creation, duration: m.duration, queue: m.queue,
        ourCount: ours.length, win: !!mainTeamObj.win, teams: m.teams,
        participants: m.participants, ourKeys: [...keySet],
      });
      objRows.push({ win: !!mainTeamObj.win, team: mainTeamObj, duration: m.duration });
    });

    /* resumen por jugador */
    const players = Object.values(playerMap).map((p) => {
      const s = summarize(p.rows);
      const champs = Object.keys(p.champs).map((c) => champSummary(c, p.champs[c]));
      champs.sort((a, b) => b.games - a.games || b.wr - a.wr);
      const ranked = champs.filter((c) => c.games >= 2);
      const best = ranked.slice().sort((a, b) => b.wr - a.wr || b.games - a.games)[0] || null;
      const worst = ranked.slice().sort((a, b) => a.wr - b.wr || b.games - a.games)[0] || null;
      const positions = {};
      p.rows.forEach((r) => { positions[r.pos || ''] = (positions[r.pos || ''] || 0) + 1; });
      return { ...p, ...s, champs, best, worst, positions };
    });
    const total = summarize(rows);

    /* campeones en conjunto */
    const champAll = {};
    rows.forEach((r) => {
      (champAll[r.champion] = champAll[r.champion] || []).push(r);
    });
    const champsAll = Object.keys(champAll).map((c) => champSummary(c, champAll[c]));
    champsAll.sort((a, b) => b.games - a.games);

    /* enfrentamientos */
    const laneMap = {}, enemyMap = {}, pairMap = {};
    rows.forEach((r) => {
      if (r.laneChamp) {
        const l = (laneMap[r.laneChamp] = laneMap[r.laneChamp] || { games: 0, wins: 0, keys: new Set() });
        l.games++; if (r.win) l.wins++; l.keys.add(r.key);
        const pk = r.champion + '|' + r.laneChamp;
        const pr = (pairMap[pk] = pairMap[pk] || { my: r.champion, enemy: r.laneChamp, games: 0, wins: 0 });
        pr.games++; if (r.win) pr.wins++;
      }
      const seen = new Set();
      r.enemyChamps.forEach((c) => {
        if (!c || seen.has(c)) return;
        seen.add(c);
        const e = (enemyMap[c] = enemyMap[c] || { games: 0, wins: 0 });
        e.games++; if (r.win) e.wins++;
      });
    });
    const toRows = (map, nameKey) => Object.keys(map).map((k) => ({
      name: map[k][nameKey] || k, games: map[k].games, wins: map[k].wins, wr: map[k].wins / map[k].games,
    })).sort((a, b) => b.games - a.games);

    const duos = Object.values(duoMap).map((d) => ({
      a: d.a, b: d.b, games: d.games, wins: d.wins, wr: d.wins / Math.max(1, d.games),
    })).sort((x, y) => y.games - x.games || y.wr - x.wr);

    const wins = perMatch.filter((m) => m.win).length;
    const objectives = {
      duration: avg(objRows.map((o) => o.duration)),
      barons: avg(objRows.map((o) => o.team.barons || 0)),
      dragons: avg(objRows.map((o) => o.team.dragons || 0)),
      towers: avg(objRows.map((o) => o.team.towers || 0)),
      heralds: avg(objRows.map((o) => o.team.heralds || 0)),
      inhibs: avg(objRows.map((o) => o.team.inhibs || 0)),
      kills: avg(objRows.map((o) => o.team.kills || 0)),
    };

    let streak = 0;
    for (const m of perMatch) { if (m.win === perMatch[0].win) streak++; else break; }

    return {
      games: perMatch.length, wins, losses: perMatch.length - wins,
      wr: wins / Math.max(1, perMatch.length),
      players, champsAll, total, perMatch,
      vsLane: toRows(laneMap, 'name'), vsEnemy: toRows(enemyMap, 'name'),
      pairs: Object.values(pairMap).map((p) => ({ ...p, wr: p.wins / p.games })).sort((a, b) => b.games - a.games),
      duos, objectives, streak, firstMatch: perMatch.length ? perMatch[perMatch.length - 1].creation : null,
    };
  }

  function avg(list) { const v = list.filter((x) => isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; }
  function sum(list) { return list.reduce((a, b) => a + b, 0); }

  function summarize(rows) {
    const n = rows.length;
    const wins = rows.filter((r) => r.win).length;
    const k = sum(rows.map((r) => r.kills)), d = sum(rows.map((r) => r.deaths)), a = sum(rows.map((r) => r.assists));
    return {
      games: n, wins, losses: n - wins, wr: wins / Math.max(1, n),
      kills: k, deaths: d, assists: a,
      kAvg: k / Math.max(1, n), dAvg: d / Math.max(1, n), aAvg: a / Math.max(1, n),
      kda: (k + a) / Math.max(1, d),
      csMin: avg(rows.map((r) => r.csMin)),
      gpm: avg(rows.map((r) => r.gpm)),
      dpm: avg(rows.map((r) => r.dpm)),
      vspm: avg(rows.map((r) => r.vspm)),
      kp: avg(rows.map((r) => r.kp)),
      dmgShare: avg(rows.map((r) => r.dmgShare)),
      goldShare: avg(rows.map((r) => r.goldShare)),
      cs: avg(rows.map((r) => r.cs)),
      gold: avg(rows.map((r) => r.gold)),
      dmg: avg(rows.map((r) => r.dmg)),
      dmgTaken: avg(rows.map((r) => r.dmgTaken)),
      dmgMit: avg(rows.map((r) => r.dmgMit)),
      heal: avg(rows.map((r) => r.heal)),
      cc: avg(rows.map((r) => r.cc)),
      vision: avg(rows.map((r) => r.vision)),
      wardsP: avg(rows.map((r) => r.wardsP)),
      wardsK: avg(rows.map((r) => r.wardsK)),
      ctrlWards: avg(rows.map((r) => r.ctrlWards)),
      level: avg(rows.map((r) => r.level)),
      turretDmg: avg(rows.map((r) => r.turretDmg)),
      firstBloodPct: rows.length ? rows.filter((r) => r.firstBlood).length / rows.length : 0,
      firstTowerPct: rows.length ? rows.filter((r) => r.firstTower).length / rows.length : 0,
      double: sum(rows.map((r) => r.multik[0])), triple: sum(rows.map((r) => r.multik[1])),
      quadra: sum(rows.map((r) => r.multik[2])), penta: sum(rows.map((r) => r.multik[3])),
      timeDeadPct: avg(rows.map((r) => (r.timeDead || 0) / Math.max(1, r.duration))),
    };
  }

  function champSummary(champ, rows) {
    const s = summarize(rows);
    const keys = {};
    rows.forEach((r) => { keys[r.key] = 1; });
    return { champion: champ, players: Object.keys(keys).length, ...s };
  }

  function playerName(k) {
    const p = PLAYERS.find((x) => keyOf(x.name, x.tag) === k);
    return p ? p.name : k;
  }

  /* ---------------------------------------------------------- */
  /* Render: tira de jugadores                                  */
  /* ---------------------------------------------------------- */
  function renderStrip() {
    const strip = $('#playerStrip');
    const items = PLAYERS.map((p) => {
      const k = keyOf(p.name, p.tag);
      const st = STATE.players[k] || {};
      const rank = st.rank;
      const has = !!st.puuid;
      const rankTxt = rank ? `${TIER_ES[rank.tier]} ${rank.rank} · ${rank.lp} LP` : (st.error ? 'error' : 'sin datos');
      return `<div class="pchip ${st.error ? 'err' : ''}">
        <div class="av">${esc(p.name.slice(0, 2).toUpperCase())}</div>
        <div class="meta"><b>${esc(p.name)}</b><i>#${esc(p.tag)}</i></div>
        <div class="right"><b>${esc(rankTxt)}</b><span class="muted">${has ? 'Flex' : '—'}</span></div>
      </div>`;
    });
    strip.innerHTML = items.join('');
    strip.classList.remove('hidden');
  }

  /* ---------------------------------------------------------- */
  /* Render: resumen                                            */
  /* ---------------------------------------------------------- */
  function renderSummary(a) {
    $('#summarySub').textContent = a.games
      ? `${a.games} partidas Flex con 5 o más del grupo · última ${ago(a.perMatch[0].creation)}`
      : 'No hay partidas que cumplan el filtro.';

    const kpis = [
      { l: 'Partidas', v: a.games, s: `${a.wins}W · ${a.losses}L` },
      { l: 'Winrate del grupo', v: pct(a.wr), s: 'equipo con más del grupo', cls: a.wr >= 0.5 ? 'pos' : 'neg' },
      { l: 'KDA medio', v: num(a.total.kda, 2), s: `${num(a.total.kAvg)} / ${num(a.total.dAvg)} / ${num(a.total.aAvg)}` },
      { l: 'CS / min', v: num(a.total.csMin, 1), s: `${int(a.total.cs)} por partida` },
      { l: 'Oro / min', v: int(a.total.gpm), s: `${int(a.total.gold)} por partida` },
      { l: 'Daño / min', v: int(a.total.dpm), s: `${pct(a.total.dmgShare)} del daño del equipo` },
      { l: 'Visión / min', v: num(a.total.vspm, 2), s: `${int(a.total.vision)} de visión` },
      { l: 'Participación en kills', v: pct(a.total.kp), s: 'media del grupo' },
      { l: 'Primera sangre', v: pct(a.total.firstBloodPct), s: `${pct(a.total.firstTowerPct)} primera torre` },
      { l: 'Duración media', v: fmtDur(a.objectives.duration), s: `${int(a.objectives.kills)} kills del equipo` },
      { l: 'Dragones / partida', v: num(a.objectives.dragons, 1), s: `${num(a.objectives.barons, 1)} barones` },
      { l: 'Torres / partida', v: num(a.objectives.towers, 1), s: `${num(a.objectives.inhibs, 1)} inhibidores` },
      { l: 'Multikills', v: a.total.triple + a.total.quadra + a.total.penta, s: `${a.total.penta} penta${a.total.penta === 1 ? '' : 's'}` },
      { l: 'Racha actual', v: a.streak + (a.perMatch.length && a.perMatch[0].win ? 'W' : 'L'), s: a.perMatch.length && a.perMatch[0].win ? 'victorias seguidas' : 'derrotas seguidas', cls: a.perMatch.length && a.perMatch[0].win ? 'pos' : 'neg' },
    ];
    $('#kpis').innerHTML = kpis.map((k) => `<div class="kpi"><div class="k-label">${esc(k.l)}</div><div class="k-val ${k.cls || ''}">${esc(String(k.v))}</div><div class="k-sub">${esc(k.s)}</div></div>`).join('');

    /* LP a Master */
    $('#lpList').innerHTML = PLAYERS.map((p) => {
      const k = keyOf(p.name, p.tag);
      const st = STATE.players[k] || {};
      const rank = st.rank;
      const lm = lpToMaster(rank);
      const tierCls = rank ? rank.tier : 'UNRANKED';
      const tierTxt = rank ? `${TIER_SHORT[rank.tier] || ''}<br>${rank.rank || ''}` : 'S/R';
      const sub = rank
        ? `${TIER_ES[rank.tier]} ${rank.rank} · ${rank.lp} LP${rank.wins != null ? ` · ${rank.wins}W ${rank.losses}L` : ''}`
        : 'Flex sin clasificar';
      let big, small, fill;
      if (!rank) { big = '—'; small = 'sin datos de rango'; fill = 0; }
      else if (lm.done) { big = 'MASTER'; small = 'ya está en Master o más'; fill = 100; }
      else { big = `faltan ${lm.remaining} LP`; small = `≈ ${Math.max(1, Math.ceil(lm.remaining / 25))} victorias a +25 LP`; fill = Math.round(lm.progress * 1000) / 10; }
      return `<div class="lp-row">
        <div class="tier ${tierCls}">${tierTxt}</div>
        <div class="lp-mid">
          <div class="who">${esc(p.name)} <span class="muted">#${esc(p.tag)}</span></div>
          <div class="sub">${esc(sub)}</div>
          <div class="lp-track"><div class="lp-fill" style="width:${fill}%"></div></div>
        </div>
        <div class="lp-right"><div class="big ${lm && lm.done ? 'done' : ''}">${esc(big)}</div><div class="sm">${esc(small)}</div></div>
      </div>`;
    }).join('');

    /* duos */
    const top = a.duos.slice(0, 15);
    $('#duoList').innerHTML = top.length ? top.map((d) => {
      const p = Math.round(d.wr * 100);
      return `<div class="duo">
        <div class="names"><b>${esc(shortName(d.a))}</b> <span>+</span> <b>${esc(shortName(d.b))}</b></div>
        <div class="wl">${d.wins}-${d.games - d.wins}</div>
        <div class="bar ${p < 50 ? 'low' : ''}" title="${p}%"><i style="width:${p}%"></i></div>
      </div>`;
    }).join('') : '<p class="muted">Sin duos todavía.</p>';

    const o = a.objectives;
    const mini = [
      ['Duración media', fmtDur(o.duration)],
      ['Barones', num(o.barons, 2)],
      ['Dragones', num(o.dragons, 2)],
      ['Heraldo', num(o.heralds, 2)],
      ['Torres', num(o.towers, 2)],
      ['Inhibidores', num(o.inhibs, 2)],
      ['Muertes del grupo', int(a.total.deaths)],
      ['Tiempo muerto', pct(a.total.timeDeadPct)],
      ['Primera sangre', pct(a.total.firstBloodPct)],
      ['Daño recibido', int(a.total.dmgTaken)],
      ['Daño mitigado', int(a.total.dmgMit)],
      ['Curaciones', int(a.total.heal)],
      ['CC aplicado (s)', int(a.total.cc)],
      ['Wards puestas', num(a.total.wardsP, 1)],
      ['Wards destruidas', num(a.total.wardsK, 1)],
      ['Control wards', num(a.total.ctrlWards, 1)],
      ['Nivel medio', num(a.total.level, 1)],
      ['Daño a torres', int(a.total.turretDmg)],
      ['Oro por partida', int(a.total.gold)],
      ['Asistencias', num(a.total.aAvg, 1)],
    ];
    $('#objectiveGrid').innerHTML = mini.map(([l, v]) => `<div class="mini"><div class="l">${esc(l)}</div><div class="v">${esc(String(v))}</div></div>`).join('');
  }

  function shortName(k) {
    return playerName(k);
  }

  /* ---------------------------------------------------------- */
  /* Render: jugadores                                          */
  /* ---------------------------------------------------------- */
  function renderPlayers(a) {
    $('#playerGrid').innerHTML = a.players.map((p) => {
      const lm = lpToMaster((STATE.players[p.key] || {}).rank);
      const rankTxt = (STATE.players[p.key] || {}).rank
        ? `${TIER_ES[(STATE.players[p.key]).rank.tier]} ${(STATE.players[p.key]).rank.rank}`
        : 'Sin clasificar';
      const bars = [
        ['CS/min', p.csMin, 12, num(p.csMin, 1)],
        ['Oro/min', p.gpm, 600, int(p.gpm)],
        ['Daño/min', p.dpm, 2000, int(p.dpm)],
        ['Visión/min', p.vspm, 4, num(p.vspm, 2)],
        ['Participación', p.kp, 1, pct(p.kp)],
        ['Daño del equipo', p.dmgShare, 0.5, pct(p.dmgShare)],
        ['Oro del equipo', p.goldShare, 0.4, pct(p.goldShare)],
      ];
      const champs = p.champs.slice(0, 4);
      return `<div class="card pcard">
        <div class="pc-top">
          <div class="av">${esc(p.name.slice(0, 2).toUpperCase())}</div>
          <div class="id"><b>${esc(p.name)}</b><span>#${esc(p.tag)} · ${esc(rankTxt)}</span></div>
          <div class="wr"><b class="${p.wr >= 0.5 ? 'win-txt' : 'loss-txt'}">${pct(p.wr)}</b><span>${p.wins}W ${p.losses}L</span></div>
        </div>
        <div class="pc-stats">
          <div class="s"><div class="l">KDA</div><div class="v">${num(p.kda, 2)}</div></div>
          <div class="s"><div class="l">K/D/A</div><div class="v">${num(p.kAvg)}/${num(p.dAvg)}/${num(p.aAvg)}</div></div>
          <div class="s"><div class="l">Partidas</div><div class="v">${p.games}</div></div>
        </div>
        <div class="pc-body">
          ${bars.map(([l, v, max, txt]) => `<div class="pc-line"><span class="l">${esc(l)}</span><span class="pc-track"><i style="width:${clamp(Math.round((v / max) * 100), 3, 100)}%"></i></span><span class="v">${esc(String(txt))}</span></div>`).join('')}
          <div class="pc-champs">${champs.length ? champs.map((c) => `<span class="cpill">${champIcon(c.champion, 20)}${esc(c.champion)} <b class="${c.wr >= 0.5 ? 'win-txt' : 'loss-txt'}">${pct(c.wr)}</b></span>`).join('') : '<span class="muted">Sin campeones</span>'}</div>
          <div class="pc-tags">
            ${p.best ? `<span class="chip ok">Mejor: ${esc(p.best.champion)} · ${pct(p.best.wr)}</span>` : ''}
            ${p.worst && (!p.best || p.worst.champion !== p.best.champion) ? `<span class="chip warn">Peor: ${esc(p.worst.champion)} · ${pct(p.worst.wr)}</span>` : ''}
            <span class="chip">${p.firstBloodPct ? `1ª sangre ${pct(p.firstBloodPct)}` : ''}</span>
            <span class="chip">Penta ${p.penta}</span>
            ${lm && !lm.done ? `<span class="chip">Faltan ${lm.remaining} LP</span>` : (lm && lm.done ? '<span class="chip ok">Master ✓</span>' : '')}
          </div>
        </div>
      </div>`;
    }).join('');
  }

  /* ---------------------------------------------------------- */
  /* Render: campeones                                          */
  /* ---------------------------------------------------------- */
  function champRowsFor(a) {
    const f = STATE.champsFilter;
    let list;
    if (f.player === 'all') {
      list = a.champsAll.slice();
    } else {
      const p = a.players.find((x) => x.key === f.player);
      list = p ? p.champs.map((c) => ({ ...c, players: 1 })) : [];
    }
    if (f.search) {
      const q = norm(f.search);
      list = list.filter((c) => norm(c.champion).includes(q));
    }
    const dir = f.dir;
    list.sort((x, y) => {
      const val = (c) => {
        if (f.sort === 'wr') return c.wr;
        if (f.sort === 'kda') return c.kda;
        if (f.sort === 'dpm') return c.dpm;
        if (f.sort === 'gpm') return c.gpm;
        if (f.sort === 'cs') return c.csMin;
        return c.games;
      };
      return (val(y) - val(x)) * dir;
    });
    return list;
  }

  function renderChamps(a) {
    const sel = $('#champPlayer');
    if (!sel.options.length || sel.options.length !== a.players.length + 1) {
      sel.innerHTML = `<option value="all">Todos</option>` + a.players.map((p) => `<option value="${esc(p.key)}">${esc(p.name)}</option>`).join('');
      sel.value = STATE.champsFilter.player;
    }
    const list = champRowsFor(a);
    const multi = STATE.champsFilter.player === 'all';

    const head = ['Campeón', 'Partidas', 'W-L', 'Winrate', 'KDA', 'CS/min', 'Oro/min', 'Daño/min', 'Visión/min', 'KP', '1ª sangre', 'Pentas'].concat(multi ? ['Jugadores'] : [] );
    $('#champTable').innerHTML = `<thead><tr>${head.map((h, i) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${list.length ? list.map((c) => `<tr>
        <td>${champCell(c.champion)}</td>
        <td>${c.games}</td>
        <td><span class="win-txt">${c.wins}</span>-<span class="loss-txt">${c.losses}</span></td>
        <td>${wrBar(c.wr, c.games)}</td>
        <td>${num(c.kda, 2)}</td>
        <td>${num(c.csMin, 1)}</td>
        <td>${int(c.gpm)}</td>
        <td>${int(c.dpm)}</td>
        <td>${num(c.vspm, 2)}</td>
        <td>${pct(c.kp)}</td>
        <td>${pct(c.firstBloodPct)}</td>
        <td>${c.penta}</td>
        ${multi ? `<td>${c.players}</td>` : ''}
      </tr>`).join('') : `<tr><td colspan="${head.length}" class="muted">Sin datos con este filtro.</td></tr>`}</tbody>`;

    const ranked = list.filter((c) => c.games >= 2);
    const best = ranked.slice().sort((x, y) => y.wr - x.wr || y.games - x.games).slice(0, 6);
    const worst = ranked.slice().sort((x, y) => x.wr - y.wr || y.games - x.games).slice(0, 6);
    const item = (c) => `<div class="rank-item">${champIcon(c.champion, 28)}
      <div class="nm">${esc(c.champion)}<span>${num(c.kda, 2)} KDA · ${int(c.dpm)} daño/min</span></div>
      <div class="wr-tag ${c.wr >= 0.5 ? 'win-txt' : 'loss-txt'}">${pct(c.wr)}</div>
      <div class="g">${c.wins}-${c.losses}</div></div>`;
    $('#bestChamps').innerHTML = best.length ? best.map(item).join('') : '<p class="muted">Hacen falta 2 partidas con un campeón.</p>';
    $('#worstChamps').innerHTML = worst.length ? worst.map(item).join('') : '<p class="muted">Hacen falta 2 partidas con un campeón.</p>';
  }

  /* ---------------------------------------------------------- */
  /* Render: enfrentamientos                                    */
  /* ---------------------------------------------------------- */
  function renderMatchups(a) {
    const mk = (list, firstLabel) => {
      if (!list.length) return `<tbody><tr><td class="muted">Sin datos.</td></tr></tbody>`;
      return `<thead><tr><th>${firstLabel}</th><th>Partidas</th><th>W-L</th><th>Winrate</th></tr></thead>
      <tbody>${list.slice(0, 80).map((c) => `<tr>
        <td>${champCell(c.champion || c.name)}</td>
        <td>${c.games}</td>
        <td><span class="win-txt">${c.wins}</span>-<span class="loss-txt">${c.games - c.wins}</span></td>
        <td>${wrBar(c.wr, c.games)}</td>
      </tr>`).join('')}</tbody>`;
    };
    $('#vsLaneTable').innerHTML = mk(a.vsLane, 'Rival de línea');
    $('#vsEnemyTable').innerHTML = mk(a.vsEnemy, 'Campeón enemigo');

    const pairs = a.pairs.filter((p) => p.games >= 2).slice(0, 120);
    $('#pairTable').innerHTML = `<thead><tr><th>Duelo</th><th>Partidas</th><th>W-L</th><th>Winrate</th></tr></thead>
      <tbody>${pairs.length ? pairs.map((p) => `<tr>
        <td><span class="cell-champ">${champIcon(p.my, 22)}<b>${esc(p.my)}</b><span class="muted">vs</span>${champIcon(p.enemy, 22)}<b>${esc(p.enemy)}</b></span></td>
        <td>${p.games}</td>
        <td><span class="win-txt">${p.wins}</span>-<span class="loss-txt">${p.games - p.wins}</span></td>
        <td>${wrBar(p.wr, p.games)}</td>
      </tr>`).join('') : `<tr><td class="muted" colspan="4">Sin duelos con 2 o más partidas.</td></tr>`}</tbody>`;
  }

  /* ---------------------------------------------------------- */
  /* Render: partidas                                           */
  /* ---------------------------------------------------------- */
  function renderMatches(a) {
    $('#matchesSub').textContent = `${a.perMatch.length} partidas Flex con 5 o más del grupo. Abre una para ver la tabla completa.`;
    $('#matchList').innerHTML = a.perMatch.map((m) => {
      const ours = m.participants.filter((p) => m.ourKeys.includes(keyFor(p)));
      const durMin = Math.max(1, m.duration / 60);
      const ourK = ours.reduce((s, p) => s + p.kills, 0);
      const ourD = ours.reduce((s, p) => s + p.deaths, 0);
      const ourA = ours.reduce((s, p) => s + p.assists, 0);
      const slots = ours.map((p) => `<span class="m-slot">${champIcon(p.champion, 24)}
        <span class="t"><b>${esc(p.name)}</b><span>${p.kills}/${p.deaths}/${p.assists} · ${num((p.cs) / durMin, 1)} cs/min</span></span></span>`).join('');
      const teamsHtml = m.teams.map((t) => {
        const ps = m.participants.filter((p) => p.teamId === t.teamId)
          .sort((x, y) => POS_ORDER.indexOf(x.pos) - POS_ORDER.indexOf(y.pos));
        return `<div class="team">
          <h4><span class="${t.win ? 'win-txt' : 'loss-txt'}">${t.win ? 'Victoria' : 'Derrota'}</span>
            · ${t.kills || 0} kills · ${t.towers || 0} torres · ${t.dragons || 0} dragones · ${t.barons || 0} barones</h4>
          ${ps.map((p) => `<div class="row-p ${m.ourKeys.includes(keyFor(p)) ? 'ours' : ''}">
            ${champIcon(p.champion, 22)}
            <span class="n">${esc(p.name)}</span>
            <span class="kda">${p.kills}/${p.deaths}/${p.assists}</span>
            <span class="num">${int(p.cs)} cs</span>
            <span class="num hide-sm">${num(p.dmg / 1000, 1)}k</span>
            <span class="num hide-sm">${num(p.vision, 0)} vis</span>
            <span class="num hide-sm">${int(p.gold)}</span>
          </div>`).join('')}
        </div>`;
      }).join('');
      return `<details class="match ${m.win ? 'win' : 'loss'}">
        <summary>
          <div class="m-res"><b class="${m.win ? 'w' : 'l'}">${m.win ? 'Victoria' : 'Derrota'}</b><span>${fmtDate(m.creation)} · ${ago(m.creation)}</span></div>
          <div class="m-our">${slots}</div>
          <div class="m-right">
            <span class="dur">${fmtDur(m.duration)}</span>
            <span>${ourK}/${ourD}/${ourA}</span>
            <span class="m-open">›</span>
          </div>
        </summary>
        <div class="score">${teamsHtml}</div>
      </details>`;
    }).join('');
  }

  /* ---------------------------------------------------------- */
  /* Render: todo                                               */
  /* ---------------------------------------------------------- */
  function renderAll() {
    const a = analyze(STATE.matches);
    STATE.analysis = a;
    if (!a.games) {
      $('#emptyState').classList.remove('hidden');
      $('#dashboard').classList.add('hidden');
      $('#emptyState').querySelector('h2').textContent = 'Ninguna partida cumple el filtro';
      $('#emptyState').querySelector('p').textContent = 'Prueba con más partidas por jugador o baja el mínimo de jugadores del grupo.';
      return;
    }
    $('#emptyState').classList.add('hidden');
    $('#dashboard').classList.remove('hidden');
    $('#setupPanel').classList.add('hidden');
    renderStrip();
    renderSummary(a);
    renderPlayers(a);
    renderChamps(a);
    renderMatchups(a);
    renderMatches(a);
  }

  /* ---------------------------------------------------------- */
  /* Eventos                                                    */
  /* ---------------------------------------------------------- */
  function switchView(view) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === view));
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('hidden', v.id !== 'view-' + view));
  }

  function readCfg() {
    STATE.cfg.key = $('#inpKey').value.trim();
    STATE.cfg.platform = $('#inpPlatform').value;
    STATE.cfg.count = clamp(parseInt($('#inpCount').value, 10) || 60, 20, 100);
    STATE.cfg.min = clamp(parseInt($('#inpMin').value, 10) || 5, 2, 6);
    try { localStorage.setItem('f6.cfg', JSON.stringify({ platform: STATE.cfg.platform, count: STATE.cfg.count, min: STATE.cfg.min })); } catch (e) {}
  }

  function loadDemo() {
    if (!window.DEMO) return;
    STATE.players = {};
    PLAYERS.forEach((p) => {
      const k = keyOf(p.name, p.tag);
      const r = window.DEMO.ranks[k];
      STATE.players[k] = { name: p.name, tag: p.tag, puuid: k, rank: r ? { ...r } : null };
    });
    STATE.matches = window.DEMO.matches.filter((m) => ourParticipants(m).length >= 5);
    DDV = '15.23.1';
    $('#statusPanel').classList.add('hidden');
    renderAll();
    switchView('summary');
    setTimeout(() => $('#dashboard').scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  }

  function bind() {
    $('#tabs').addEventListener('click', (e) => {
      const t = e.target.closest('.tab');
      if (t) switchView(t.dataset.view);
    });
    const openSetup = () => {
      $('#setupPanel').classList.remove('hidden');
      $('#setupPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('#btnConfig').addEventListener('click', openSetup);
    $('#btnConfig2').addEventListener('click', openSetup);
    $('#btnCloseSetup').addEventListener('click', () => $('#setupPanel').classList.add('hidden'));
    $('#btnDemo').addEventListener('click', loadDemo);
    $('#btnDemo2').addEventListener('click', loadDemo);

    $('#btnLoad').addEventListener('click', async () => {
      readCfg();
      if (!STATE.cfg.key) { $('#inpKey').focus(); log('Falta la llave de Riot.'); return; }
      try { await loadFromRiot(); } catch (e) { /* el estado ya muestra el error */ }
    });

    $('#champPlayer').addEventListener('change', (e) => { STATE.champsFilter.player = e.target.value; renderChamps(STATE.analysis); });
    $('#champSearch').addEventListener('input', (e) => { STATE.champsFilter.search = e.target.value; renderChamps(STATE.analysis); });
    $('#champSort').addEventListener('change', (e) => { STATE.champsFilter.sort = e.target.value; renderChamps(STATE.analysis); });

    const cfg = (() => { try { return JSON.parse(localStorage.getItem('f6.cfg') || '{}'); } catch (e) { return {}; } })();
    if (window.RIOT_KEY) $('#inpKey').value = window.RIOT_KEY;
    if (cfg.platform) $('#inpPlatform').value = cfg.platform;
    if (cfg.count) $('#inpCount').value = cfg.count;
    if (cfg.min) $('#inpMin').value = cfg.min;
    $('#budgetHint').textContent =
      `Lecturas necesarias: unas ${PLAYERS.length * 4 + (parseInt($('#inpCount').value, 10) || 60)}. ` +
      'Una llave de desarrollo lo hace en 2 o 3 minutos.';
    $('#inpCount').addEventListener('input', () => {
      $('#budgetHint').textContent =
        `Lecturas necesarias: unas ${PLAYERS.length * 4 + (parseInt($('#inpCount').value, 10) || 60)}. ` +
        'Una llave de desarrollo lo hace en 2 o 3 minutos.';
    });
  }

  /* versión actual de los iconos */
  fetch('https://ddragon.leagueoflegends.com/api/versions.json')
    .then((r) => r.json())
    .then((v) => { if (Array.isArray(v) && v[0]) DDV = v[0]; })
    .catch(() => {});

  bind();
})();
