/* Orb Sirens v3.0 - one drawn icon family (24px grid, 1.8 stroke) replacing mixed unicode and emoji glyphs. */
window.OSIcons = (function () {
  'use strict';
  var P = {
    guild: '<path class="f" d="M5 3.500h14v10L12 20.500 5 13.500z"/><path d="M5 3.500h14v10L12 20.500 5 13.500zM12 7v7M9 10h6"/>',
    ascend: '<path d="M12 21V8M7 13l5-5 5 5"/><path class="f" d="M12 1.800l1.200 2.700 2.900.3-2.200 1.900.700 2.900-2.600-1.500-2.600 1.500.700-2.900-2.200-1.900 2.900-.3z"/><path d="M4 21h16"/>',
    altar: '<circle cx="8.500" cy="11" r="5.500"/><circle cx="15.500" cy="11" r="5.500"/><path class="f" d="M12 6.800a5.500 5.500 0 0 1 0 8.400 5.500 5.500 0 0 1 0-8.400z"/><path d="M6 21h12"/>',
    season: '<circle class="f" cx="12" cy="12" r="4"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3M5.300 5.300l2.100 2.100M16.600 16.600l2.100 2.100M18.700 5.300l-2.100 2.100M7.400 16.600l-2.100 2.100"/>',
    gauntlet: '<path d="M3 8l4.500 4L12 4.500l4.500 7.500L21 8l-2 11H5z"/><path class="f" d="M7 15h10l-.500 2.500h-9z"/>',
    relic0: '<path class="f" d="M12 3l6 7-6 11L6 10z"/><path d="M6 10h12M12 3v18"/>', relic1: '<path d="M7 3h10v3c0 3-2.500 4.500-3.500 6 1 1.500 3.500 3 3.500 6v3H7v-3c0-3 2.500-4.500 3.500-6C9.500 10.500 7 9 7 6z"/><path class="f" d="M9 19c.5-2 2-3 3-3s2.500 1 3 3z"/>', relic2: '<path d="M6 4h12v5a6 6 0 0 1-12 0zM12 15v4M8 21h8"/><path class="f" d="M8 7h8v2a4 4 0 0 1-8 0z"/>', relic3: '<circle cx="12" cy="13" r="7"/><path class="f" d="M12 9l1.200 2.800 2.800 1.200-2.800 1.200L12 17l-1.200-2.800L8 13l2.800-1.200z"/><path d="M9.500 6V3h5v3"/>',
    battle: '<path d="M4 4l9.5 9.5M4 4v3.4l8 8M4 4h3.400l8 8"/><path d="M20 4l-6 6M20 4h-3.400l-4 4M20 4v3.400l-4 4"/><path d="M6 14l4 4M5 19l3-3M18 14l-4 4M19 19l-3-3"/>',
    hub: '<circle cx="12" cy="12" r="8.500"/><path class="f" d="M15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z"/><path d="M12 1.800v2M12 20.200v2M1.800 12h2M20.200 12h2"/>',
    realms: '<path d="M2.500 5.500c5 1.600 14 1.600 19 0M4.500 10h15"/><path d="M7 7v14M17 7v14M12 7v3"/>',
    heroines: '<path class="f" d="M12 20.500C5.500 16 3 12.600 3 9.200 3 6.500 5 4.500 7.500 4.500c1.900 0 3.500 1 4.500 2.700 1-1.700 2.600-2.700 4.500-2.700C19 4.500 21 6.500 21 9.200c0 3.400-2.500 6.800-9 11.300z"/>',
    summon: '<path class="f" d="M12 2.500l2.300 7.200 7.200 2.300-7.200 2.300L12 21.500l-2.300-7.200L2.500 12l7.200-2.300z"/><path d="M19 3v3.600M17.200 4.800h3.600M5 17.500v3M3.500 19h3"/>',
    forge: '<path d="M3 9.500h4.500V8H20v2.200c-2.600 0-4.500 1.700-4.500 4.300H11C10.400 11.600 6.500 12.500 3 9.500z"/><path d="M13 14.500v3M8.500 20.500h9l-1.500-3h-6z"/><path d="M12 5.200V3M15.500 5.200l1-1.700M8.500 5.200l-1-1.700"/>',
    quests: '<path d="M6 3.500h11.500v14a3 3 0 0 0 3 3H8.500a3 3 0 0 1-3-3V6.500h-2V5A1.700 1.700 0 0 1 6 3.500z"/><path d="M9.500 8.500h5M9.500 12h5"/><path d="M17.500 17.500h3.500v.5a2.500 2.500 0 0 1-2.500 2.500"/>',
    coin: '<circle cx="12" cy="12" r="9" fill="#ffc23c" stroke="#a86300"/><circle cx="12" cy="12" r="6" fill="none" stroke="#a86300" stroke-width="1.300"/><path d="M12 8.300l1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" fill="#fff3c4" stroke="none"/>',
    gem: '<path d="M7 4h10l4.500 6L12 21 2.500 10z" fill="#3fd3ff" stroke="#0b5d8f"/><path d="M7 4l5 6 5-6M2.500 10h19M12 10v11" fill="none" stroke="#0b5d8f" stroke-width="1.200"/><path d="M7 4h10l-5 6z" fill="#c6f5ff" stroke="none"/>',
    soul: '<path d="M12 2c4 4.500 6.500 7.500 6.500 11.500a6.500 6.500 0 0 1-13 0c0-2.500 1.200-4 2.500-5 .3 1.800 1 2.700 2 3C9.500 8 10 5 12 2z" fill="#c48bff" stroke="#5a1ea0"/><circle cx="12" cy="14.500" r="2.200" fill="#fff" stroke="none"/>',
    sound: '<path class="f" d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.300a8 8 0 0 1 0 11.400"/><path class="no" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/>',
    music: '<path d="M9 17.500V5.500l10-2v12"/><ellipse class="f" cx="6.500" cy="17.500" rx="2.600" ry="2.100"/><ellipse class="f" cx="16.500" cy="15.500" rx="2.600" ry="2.100"/><path class="no" d="M4 4l16 16"/>',
    prev: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', next: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
    repeat: '<path d="M4 11a7.500 7.500 0 0 1 13-4.500L19.500 9M20 13a7.500 7.500 0 0 1-13 4.500L4.500 15"/><path d="M19.500 4.500V9H15M4.500 19.500V15H9"/>',
    flag: '<path d="M5.500 21V3.500M5.500 4.500c4-2 7 2 13 0v9c-6 2-9-2-13 0"/>',
    path: '<circle class="f" cx="5" cy="18" r="2.300"/><circle cx="19" cy="6" r="2.300"/><path d="M7.300 18H14a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6.700"/>',
    solve: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="5.500"/><circle class="f" cx="12" cy="12" r="1.600"/>',
    play: '<path class="f" d="M7.500 4.500v15l12-7.500z"/>', stop: '<rect class="f" x="6" y="6" width="12" height="12" rx="1.500"/>',
    bolt: '<path class="f" d="M13.500 2.500L5 13.500h5.500L9.500 21.500 19 10h-6z"/>',
    gear: '<circle cx="12" cy="12" r="3.200"/><path d="M12 2.800l1.200 2.700 2.900-.8 1 2.800 2.900.7-.6 2.900 2 2.100-2 2-.1 3-2.900.4-1.300 2.600-2.900-1-2.900 1-1.300-2.600-2.900-.4-.1-3-2-2 2-2.100-.6-2.900 2.900-.7 1-2.800 2.900.8z" transform="translate(.7 .2) scale(.94)"/>',
    pattern: '<circle class="f" cx="12" cy="5" r="2.300"/><circle class="f" cx="5" cy="12" r="2.300"/><circle class="f" cx="12" cy="12" r="2.300"/><circle class="f" cx="19" cy="12" r="2.300"/><circle class="f" cx="12" cy="19" r="2.300"/>',
    lock: '<rect class="f" x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
    login: '<rect x="3.500" y="5" width="17" height="15.500" rx="2"/><path d="M3.500 10h17M8 2.800v4M16 2.800v4"/><path class="f" d="M12 12.200l.9 1.900 2 .3-1.500 1.400.4 2-1.800-1-1.800 1 .4-2-1.500-1.400 2-.3z"/>',
    raid: '<path d="M4 9.500C3 6 4 3.500 6 2.500c0 2 1 3.500 3 4.500M20 9.500c1-3.500 0-6-2-7 0 2-1 3.500-3 4.500"/><path d="M5 12c0-3.500 3-5.500 7-5.500s7 2 7 5.500c0 2-.8 3.200-2 4l-.5 4.500h-9L7 16c-1.200-.8-2-2-2-4z"/><path class="f" d="M8 11.500l3 1.500-2.500 1.200zM16 11.500l-3 1.500 2.500 1.200z"/><path d="M10.500 20.500v-2M13.500 20.500v-2"/>',
    event: '<path d="M9 5h6M9 19h6M12 2v3M12 19v3"/><path d="M9 5c-4 2.500-5 11 0 14M15 5c4 2.500 5 11 0 14M12 5v14"/><path d="M5.800 12h12.400"/>',
    wb: '<circle class="f" cx="16" cy="8" r="4.500"/><path d="M11.500 9.500L3 17M13.500 12L6 20.500M10.500 6L5 10.500"/>',
    tower: '<path d="M6.500 21V9.500h11V21M4.500 21h15"/><path d="M5.500 9.500V5h2.700v2h2.400V5h2.800v2h2.400V5h2.700v4.500z"/><path class="f" d="M10 21v-4a2 2 0 0 1 4 0v4z"/>',
    exp: '<path d="M3 19.500L12 4l9 15.500z"/><path d="M12 4v4M8.500 19.500L12 12l3.500 7.500"/><path d="M12 4l3-1.500"/>',
    story: '<path d="M12 6C9.500 4 6 3.800 3 4.500v14c3-.7 6.500-.5 9 1.500 2.500-2 6-2.200 9-1.500v-14c-3-.7-6.500-.5-9 1.500zM12 6v14"/>',
    arena: '<path d="M4 5h16v4.500c0 5.500-3.500 9-8 11-4.500-2-8-5.500-8-11z"/><path d="M8 9l8 7M16 9l-8 7"/>',
    codex: '<path d="M5 3.500h13.500v17H6.500A1.800 1.800 0 0 1 4.700 18.700V5"/><path d="M4.800 18.500c0-1 .8-1.600 1.800-1.600h11.900"/><path class="f" d="M12 7l1.100 2.200 2.400.4-1.700 1.700.4 2.400-2.200-1.100-2.200 1.100.4-2.400-1.700-1.700 2.400-.4z"/>',
    clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', up: '<path d="M12 20V5M5.500 11.500L12 5l6.500 6.500"/>',
    sword: '<path d="M20 4l-1 4-9 9-3-3 9-9zM5.500 12.500l6 6M8 16l-4 4"/>', plus: '<path class="f" d="M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z"/>',
    chain: '<path d="M10 14l4-4"/><path d="M8.500 11L5.500 14a3.500 3.500 0 0 0 5 5l3-3M15.500 13l3-3a3.500 3.500 0 0 0-5-5l-3 3"/>',
    moon: '<path class="f" d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>', cup: '<path d="M4 8.500h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 10h1.500a2.500 2.500 0 0 1 0 5H17M8 5.500v-2M12.500 5.500v-2"/>',
    prism: '<path d="M12 3l8.500 16h-17z"/><path d="M12 3v16M12 13l8.500 6M12 13l-8.500 6"/>', medal: '<circle cx="12" cy="15" r="5.500"/><path d="M8.500 10.500L5.500 3h4l2.500 5.500L14.500 3h4l-3 7.500"/>'
  };
  var UPG = { time: 'clock', hp: 'heroines', atk: 'sword', rcv: 'plus', crit: 'summon', combo: 'pattern', chain: 'chain', skill: 'bolt', skyamp: 'wb', enhpow: 'summon', fxrate: 'prism', gold: 'coin', idle: 'cup', xp: 'up', gem: 'gem', offcap: 'moon', offrate: 'moon', offdrill: 'moon',
    evcur: 'event', raidsig: 'raid', wbmed: 'medal', towerrw: 'tower', expspeed: 'hub', expslot: 'exp', forge: 'soul', hearth: 'cup', chrono: 'clock', archive: 'story', fxplus: 'prism', dilate: 'clock',
    bossdmg: 'sword', critdmg: 'summon', skillpow: 'bolt', goldx: 'coin', soulgold: 'soul', dustgold: 'prism', essgold: 'gem', paragold: 'up', loot: 'exp', soulPrism: 'soul', dustPrism: 'prism', coreSmith: 'gem', paraTome: 'story', temperArt: 'sword', shardLure: 'summon', capAsc: 'up', bossBane: 'raid' };
  function svg(k, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[k] || P.summon) + '</svg>'; }
  function apply(root) { Array.prototype.forEach.call((root || document).querySelectorAll('[data-ic]'), function (n) { if (n.dataset.icDone) return; n.dataset.icDone = 1; n.insertAdjacentHTML('afterbegin', svg(n.dataset.ic)); }); }
  return { svg: svg, apply: apply, upg: function (k) { return svg(UPG[k] || 'summon'); }, hasUpg: function (k) { return !!UPG[k]; }, has: function (k) { return !!P[k]; } };
})();
OSIcons.apply(document);
