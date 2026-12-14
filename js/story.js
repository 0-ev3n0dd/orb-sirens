/* Orb Sirens v2.0 - Story Mode: visual-novel chapters unlocked by progress, plus flirty (never explicit) bond stories for every heroine. */
(function () {
  'use strict';
  var C = window.OSCore, D = C.D, $ = C.$, $$ = C.$$, HERO = C.HERO, M = window.OSModes, ART = window.OS_ART;
  function S() { return C.S; }
  function raidClear(id) { return function () { return (S().raid.clears[id + ':n'] || 0) > 0; }; }
  var CH = [
    { id: 'c1', name: 'A Splash of Destiny', req: 0, bg: 'assets/bg/onsen.jpg', lines: [
      ['nar', 'The orb café is empty except for three heroines and a very confused new commander: you.'],
      ['akane', 'So you\u2019re the one the orbs chose? You look… softer than I expected.'],
      ['shizuku', 'Akane! Be nice. Welcome, Commander. We match orbs, the orbs make magic, the magic beats monsters.'],
      ['midori', 'And then we come back here for tea. That part is mandatory.'],
      ['akane', 'Line up three of a kind and we\u2019ll do the rest. Try to keep up, okay?'],
      ['nar', 'Somewhere far below, five realms stir. The Sirens\u2019 adventure begins.']] },
    { id: 'c2', name: 'Caldera Heat', req: 3, bg: 'assets/bg/caldera.jpg', lines: [
      ['rin', 'Hah! Fresh meat for the Caldera. Don\u2019t melt, Commander.'],
      ['akane', 'Rin, stop flexing at the new guy.'],
      ['rin', 'I\u2019m not flexing. This is my resting pose.'],
      ['nar', 'The ground trembles. Something enormous breathes in the magma.'],
      ['akane', 'That\u2019s Ignis. Stay behind me. Or beside me. Just… stay close.']] },
    { id: 'c3', name: 'Dragon\u2019s Ember', req: 5, bg: 'assets/bg/caldera.jpg', lines: [
      ['boss:ignis', 'SMALL ONES. YOU EXTINGUISHED ME. …IMPRESSIVE.'],
      ['akane', 'We had a good commander. Don\u2019t tell him I said that.'],
      ['rin', 'She definitely said that.'],
      ['boss:ignis', 'THE ONSEN QUEEN WILL NOT BE SO KIND. SHE HATES VISITORS.'],
      ['shizuku', 'Then we\u2019ll bring her a gift. And maybe a towel.']] },
    { id: 'c4', name: 'Moonlit Waters', req: 8, bg: 'assets/bg/onsen.jpg', lines: [
      ['marina', 'Ahoy! Lost, sailor? The Moonlit Onsen is no place for landlubbers.'],
      ['shizuku', 'He\u2019s with me, Marina. Mostly.'],
      ['marina', '“Mostly”? Oh, I like where this is going.'],
      ['nar', 'Steam curls across the water. Poison bubbles rise where the serpent sleeps.'],
      ['shizuku', 'Clear the poison orbs carefully. Mizuchi bites when you rush.']] },
    { id: 'c5', name: 'Serpent Queen', req: 10, bg: 'assets/bg/onsen.jpg', lines: [
      ['boss:mizuchi', 'You trespassed in my bath. Do you have any idea how rude that is?'],
      ['ondine', 'Your Majesty, the Commander only wanted to say hello. Loudly. With magic.'],
      ['boss:mizuchi', '…Hmph. Fine. You fight well. The fox at the shrine will test you next.'],
      ['shizuku', 'Commander, a faint glow is rising from the sea. Something older is singing down there.'],
      ['nar', 'Rumors spread of a drowned palace: the Abyssal Reef. A raid, they whisper.']] },
    { id: 'c6', name: 'Shrine of Nine Tails', req: 13, bg: 'assets/bg/shrine.jpg', lines: [
      ['midori', 'The Emerald Shrine. Watch the vines. They\u2019re affectionate.'],
      ['hana', 'Welcome, Commander. I\u2019ve been expecting you for three hundred years. You\u2019re late.'],
      ['midori', 'Hana, you\u2019re twenty-eight.'],
      ['hana', 'In fox years, darling. In fox years.'],
      ['nar', 'Beyond the shrine, Kuzunoha\u2019s barriers shimmer like heat.']] },
    { id: 'c7', name: 'Foxfire Bargain', req: 15, bg: 'assets/bg/shrine.jpg', lines: [
      ['boss:kuzunoha', 'You broke my barriers with crooked little L-shapes. How cute.'],
      ['hana', 'Sister, you lost fair and square.'],
      ['boss:kuzunoha', 'Then a bargain. Climb the Spire and judge the Arbiter for me.'],
      ['midori', 'She just wants us to do her chores.'],
      ['hana', 'She absolutely does.']] },
    { id: 'c8', name: 'Stairway to Heaven', req: 18, bg: 'assets/bg/spire.jpg', lines: [
      ['hikari', 'Lights, camera, Commander! The Celestial Spire is my stage!'],
      ['aurelia', 'Hikari, please. This is a holy place.'],
      ['hikari', 'A holy place with GREAT acoustics.'],
      ['aurelia', '…I will allow one song. After we survive the Arbiter\u2019s shields.'],
      ['nar', 'High above, the Seraph Arbiter raises a wall of combo shields.']] },
    { id: 'c9', name: 'Judgement', req: 20, bg: 'assets/bg/spire.jpg', lines: [
      ['boss:arbiter', 'VERDICT: ACCEPTABLE. YOU MAY PASS.'],
      ['aurelia', 'That is the warmest thing it has ever said.'],
      ['hikari', 'Encore! Encore!'],
      ['boss:arbiter', 'BEWARE THE SANCTUM. THE EMPRESS DOES NOT JUDGE. SHE DEVOURS.'],
      ['nar', 'A tower of trials appears on the horizon, its top lost in the clouds.']] },
    { id: 'c10', name: 'Into the Sanctum', req: 23, bg: 'assets/bg/sanctum.jpg', lines: [
      ['noire', 'Master. The Obsidian Sanctum. I\u2019ve dusted the entrance for you.'],
      ['yoru', 'Mm. The shadows here taste like old secrets.'],
      ['lilith', 'And unpaid rent. Nyx owes me three centuries of it.'],
      ['noire', 'Please stay within arm\u2019s reach, Master. For your safety. Strictly professional.'],
      ['nar', 'Jammers, poison and darkness: everything the realms taught you, at once.']] },
    { id: 'c11', name: 'Empress of the Void', req: 25, bg: 'assets/bg/sanctum.jpg', lines: [
      ['boss:nyx', 'So the little commander reaches my throne. How… delicious.'],
      ['lilith', 'Rent, Nyx. Now.'],
      ['boss:nyx', 'Ha! Very well. You\u2019ve earned the realms. But beyond them, the raids awaken.'],
      ['akane', 'Raids? Bigger fights? With all of us?'],
      ['boss:nyx', 'Four citadels of legend. Bring everyone. Bring cross shields. Bring luck.'],
      ['nar', 'The five realms are free. The real trials begin.']] },
    { id: 'c12', name: 'Song from the Reef', reqFn: raidClear('thalassa'), reqText: 'Clear Thalassa (Raid, Normal)', bg: 'assets/bg/raid_reef.jpg', lines: [
      ['nerissa', 'You silenced the Drowned Queen. Do you know how long I waited for someone like you?'],
      ['shizuku', 'Nerissa? The siren from the old songs?'],
      ['nerissa', 'The very same. I\u2019d like to join you, Commander. I sing better with an audience.'],
      ['akane', 'Another one. Great. Just great.'],
      ['nerissa', 'Jealous already, little flame? How sweet.']] },
    { id: 'c13', name: 'The Eclipse Beyond', reqFn: raidClear('eclipsia'), reqText: 'Clear Eclipsia (Raid, Normal)', bg: 'assets/bg/raid_citadel.jpg', lines: [
      ['nocturne', 'The eclipse is over. You kept your gauge up the whole fight. I noticed.'],
      ['valka', 'We noticed too. You fight like a champion, Commander.'],
      ['sylvie', 'And you only got lost in the Citadel twice.'],
      ['nocturne', 'I harvest shadows, Commander. Yours, I think, I\u2019ll keep.'],
      ['nar', 'Every raid is conquered on Normal. Savage awaits the brave.']] }
  ];
  D.STORY = CH;
  var BOND = {
    akane: ['You trained with me again? You\u2019re hopeless.', 'Here. A kunai. My first one. Don\u2019t lose it.', 'It means you\u2019re… part of my clan now. Idiot.'],
    shizuku: ['The tide is calm tonight. Walk with me?', 'I wrote your name in the sand. The waves took it.', 'So I\u2019ll just have to keep writing it, forever.'],
    midori: ['I grew this flower for you. It blooms only at night.', 'Like some people I know. Who stay up late. With me.', 'Water it every day, okay? And visit the gardener.'],
    sunny: ['Race you to the hill! Loser buys crepes!', 'You let me win. Don\u2019t lie, I saw you slow down.', 'Fine. I\u2019ll buy. But only because it\u2019s a date.'],
    noire: ['Your tea, Master. Exactly 72 degrees.', 'I memorized how you take it. And your schedule. And your laugh.', 'Strictly professional, of course. Mostly.'],
    fern: ['Lie down. Your shoulders are a disaster.', 'There. Better? You fell asleep for an hour.', 'You talk in your sleep, by the way. You said my name.'],
    rin: ['Arm wrestle me. Winner picks dinner.', 'You lost on purpose. I know because you\u2019re blushing.', 'Dinner\u2019s on me then. And maybe dessert.'],
    marina: ['Captain\u2019s orders: stargazing on deck tonight.', 'That one\u2019s the Siren\u2019s Star. Sailors follow it home.', 'I think I\u2019ve found mine. Don\u2019t make it weird.'],
    sakura: ['Bartender\u2019s special: something sweet, just for you.', 'I named the cocktail after you. It\u2019s a bestseller.', 'Of course it is. It\u2019s my favorite too.'],
    hikari: ['Front row seat, reserved forever. Your name\u2019s on it.', 'I looked for you in the crowd during the ballad.', 'You were the only one I was singing to.'],
    yoru: ['The moon is pretty tonight. So are… never mind.', 'I cast a fortune spell. It keeps showing your face.', 'I tried recasting it. Ten times. Same result. I\u2019m not complaining.'],
    kagura: ['Kneel. Ha, I\u2019m joking. Sit by me instead.', 'An empress rarely shares her throne cushion.', 'Consider it an honor. A very warm one.'],
    ondine: ['Encore performance? Private, of course.', 'I sang the new aria for you first. Before the opera house.', 'Your applause is the only one I really hear.'],
    lumi: ['Prism check! Your aura is… pink today. Interesting.', 'It turns pinker when I stand close. Science!', 'I\u2019m going to need to run this experiment a lot.'],
    lilith: ['Rent is due. You can pay in compliments.', 'That was a generous payment. Overpaid, really.', 'I\u2019ll keep a tab open for you. Indefinitely.'],
    tsubaki: ['Your stance is better. Slightly.', 'I cooked dinner. Do not mention it to my soldiers.', 'A shogun keeps few close. You are one of them.'],
    hana: ['Tail brushing time. Gently. Gently!', 'Only my favorite person gets to touch the ninth tail.', 'Congratulations. That means you.'],
    aurelia: ['Valhalla can wait. Let\u2019s get dinner.', 'I\u2019ve escorted a thousand heroes. None made me laugh like you.', 'Perhaps I\u2019ll extend my shore leave. Indefinitely.'],
    nerissa: ['Sit on the rocks with me. I\u2019ll sing the tide in.', 'Most who hear this song forget their names.', 'You remembered mine instead. How unusual. How lovely.'],
    valka: ['Spar with me. No crowds, no rules.', 'You didn\u2019t back down once. Do you know how rare that is?', 'My laurel wreath. Wear it. You earned it.'],
    sylvie: ['I found a hidden glade in the maze. Shh.', 'I\u2019ve never shown anyone this place.', 'Now it\u2019s our place. If you can find it again.'],
    nocturne: ['Gauge check: full. Yours?', 'Most fear the reaper. You brought me tea.', 'Stay. I\u2019ll keep the shadows off you tonight.'],
    yukihime: ['Catch a snowflake on your tongue. Like this.', 'You\u2019re shivering. Here, take my scarf.', 'It\u2019s warmer when we share it. Obviously.'],
    momiji: ['One more dance before the lanterns go out!', 'You stepped on my foot. I\u2019ll forgive you for a sweet bun.', 'The festival ended hours ago. Let\u2019s keep dancing.'],
    stella: ['Wanna hear the new single before anyone else?', 'Do you like it? Be honest. Okay, be nice.', 'It\u2019s called “Commander”. Don\u2019t laugh!'],
    brynja: ['Eat. You\u2019re too thin to tank anything.', 'My shield has room behind it for exactly one person.', 'It has always been you, little one.'],
    ayane: ['Floor 49 again? I\u2019ll wait at the top.', 'I watched your climb tonight. Every floor.', 'Don\u2019t tell the other climbers I cheer for you.'],
    kaede: ['Hold the bow like this. Closer.', 'Your hands are steadier than mine right now.', 'The next maple leaf has a message on it. Read it later.'],
    coralie: ['Swim test! Two laps, then sunscreen.', 'You\u2019re a strong swimmer. I\u2019m almost disappointed.', 'Almost. I\u2019d still dive in after you.'],
    mira: ['Close your eyes. Now open them. Ta-da, fire fans!', 'I don\u2019t usually dance this slowly.', 'But slow is nice. With you.'],
    vesper: ['Midnight ball, darling. You\u2019re my only guest.', 'I closed the curtains so the sun won\u2019t interrupt us.', 'Three hundred years and this is my favorite night.'],
    pia: ['Fortune: great blessing! …Again!', 'I stopped checking the box. It\u2019s always great with you.', 'Maybe the fortune is just… you.'],
    tamaki: ['Taste test! Too spicy? Be honest.', 'I made a new bowl. It\u2019s called the Commander Special.', 'Extra chashu. Always. Forever.'],
    ren: ['Pick a card. Any card. Okay, that one.', 'The queen of hearts. Every single time. Suspicious, right?', 'Maybe the deck knows something we don\u2019t.']
  };
  function unlocked(c) { return c.reqFn ? c.reqFn() : S().highest >= c.req; }
  function newCount() { return CH.filter(function (c) { return unlocked(c) && !S().story.seen[c.id]; }).length + bondNew().length; }
  function bondNew() { var s = S(); return Object.keys(s.roster).filter(function (id) { return BOND[id] && s.roster[id].bond >= 4 && !s.story.bonds[id]; }); }
  function speakerInfo(sp) {
    if (sp === 'nar') return null;
    if (sp.indexOf('boss:') === 0) { var b = D.BOSSES[sp.slice(5)]; return { name: b.name, pic: '<img src="' + b.art + '" alt="">' }; }
    var h = HERO[sp]; return h ? { name: h.name, pic: ART.portrait(h) } : null;
  }
  function play(lines, title, bg, onDone) {
    var i = 0;
    function draw() {
      var L = lines[i], sp = speakerInfo(L[0]);
      C.showModal('<div class="vn noclose" style="--bg:url(\'' + OSAbs(bg) + '\')"><div class="vn-title">' + title + '<small>' + (i + 1) + '/' + lines.length + '</small></div>' +
        (sp ? '<div class="vn-pic">' + sp.pic + '</div>' : '') + '<div class="vn-box' + (sp ? '' : ' nar') + '">' + (sp ? '<b>' + sp.name + '</b>' : '') + '<p>' + L[1] + '</p></div>' +
        '<div class="modal-actions"><button id="vnNext" class="big">' + (i < lines.length - 1 ? 'Next ▶' : 'Finish ♡') + '</button><button id="vnSkip" class="ghost">Skip</button></div></div>', 'vn-card');
      $('#vnNext').onclick = function () { if (i < lines.length - 1) { i++; C.sfx('click'); draw(); } else { C.closeModal(); onDone(); } };
      $('#vnSkip').onclick = function () { C.closeModal(); onDone(); };
    }
    draw();
  }
  function playChapter(id) {
    var c = CH.filter(function (x) { return x.id === id; })[0]; if (!c || !unlocked(c)) return false;
    play(c.lines, 'Chapter ' + (CH.indexOf(c) + 1) + ' · ' + c.name, c.bg, function () {
      var s = S(); if (!s.story.seen[c.id]) { s.story.seen[c.id] = 1; s.gems += 30; C.toast('📜 Chapter complete: +30 ◆'); C.save(); }
      C.renderAll();
    });
    return true;
  }
  function playBond(id) {
    var h = HERO[id], s = S(); if (!BOND[id] || !s.roster[id] || s.roster[id].bond < 4) return false;
    play(BOND[id].map(function (t) { return [id, t]; }), '♡ ' + h.name + ' · Bond Story', 'assets/bg/onsen.jpg', function () {
      if (!s.story.bonds[id]) { s.story.bonds[id] = 1; s.gems += 20; C.gainBond(id, 2, []); C.toast('♡ Bond story: +20 ◆'); C.save(); }
      C.renderAll();
    });
    return true;
  }
  M.page('story', {
    name: 'Story', icon: '📜', order: 50, color: '#ff8ac4', art: 'assets/bg/onsen.jpg',
    sub: function () { var n = CH.filter(unlocked).length, k = newCount(); return n + '/' + CH.length + ' chapters' + (k ? ' · ' + k + ' new' : ''); },
    dot: function () { return newCount() > 0; },
    render: function (host) {
      var s = S();
      host.innerHTML = '<p class="hint">Chapters unlock as you clear realm floors and raids. First read: +30 ◆. Bond stories unlock at Bond 4 with each heroine (+20 ◆).</p><div class="story-list">' +
        CH.map(function (c, i) { var u = unlocked(c), seen = s.story.seen[c.id]; return '<div class="st-ch' + (u ? '' : ' locked') + (seen ? ' seen' : '') + '" style="--bg:url(\'' + OSAbs(c.bg) + '\')"><span>' + (i + 1) + '</span><b>' + c.name + '</b><small>' + (u ? (seen ? 'Read ✓' : 'NEW') : '🔒 ' + (c.reqText || 'Clear floor ' + c.req)) + '</small><button class="small" data-ch="' + c.id + '"' + (u ? '' : ' disabled') + '>' + (seen ? 'Replay' : 'Read') + '</button></div>'; }).join('') + '</div>' +
        '<h3>♡ Bond Stories</h3><div class="bond-list">' + D.HEROES.filter(function (h) { return BOND[h.id]; }).map(function (h) {
          var e = s.roster[h.id], u = e && e.bond >= 4, seen = s.story.bonds[h.id];
          return '<button class="bond-st' + (u ? '' : ' locked') + (u && !seen ? ' new' : '') + '" data-bd="' + h.id + '"' + (u ? '' : ' disabled') + ' title="' + (e ? 'Bond ' + e.bond + '/4 needed' : 'Not recruited') + '">' + ART.portrait(h) + '<small>' + (e ? h.name : '???') + (u ? (seen ? ' ✓' : ' ♡') : ' 🔒') + '</small></button>';
        }).join('') + '</div>';
      $$('[data-ch]').forEach(function (b) { b.onclick = function () { playChapter(b.dataset.ch); }; });
      $$('[data-bd]').forEach(function (b) { b.onclick = function () { playBond(b.dataset.bd); }; });
    }
  });
  window.OSStory = { CH: CH, BOND: BOND, unlocked: unlocked, playChapter: playChapter, playBond: playBond, newCount: newCount };
})();
