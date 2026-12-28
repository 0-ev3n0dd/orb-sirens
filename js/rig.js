/* Orb Sirens v3.1 - character rig. Turns each flat 560x840 painting into a jointed figure without repainting it:
   hand-placed joints per heroine, distance-based vertex weights, spring-driven hair and cloth, blinking, and relighting.
   Shared by the battle stage (gl-stage.js) and the showcase stages (live2d.js). Joint order in j (source px):
   head, neck, waist, hip, L shoulder, L elbow, L hand, R shoulder, R elbow, R hand, L foot, R foot (L/R = image side). p = held props. */
window.OSRig = (function () {
  'use strict';
  var DATA = {
    akane: {"j":[260,147,264,197,273,320,267,400,193,233,147,300,213,347,333,233,349,300,357,207,173,787,400,767],"p":[["R",347,193,420,273,16]],"b":[186,118],"e":[[242,150,11,7]],"l":[0.133,0.199,0.22,0.5]},
    astrea: {"j":[309,147,313,197,340,320,309,400,240,233,227,307,147,429,387,227,440,280,380,167,296,753,344,787],"p":[],"b":[252,104],"e":[[291,135,10,6],[325,138,9,5]],"l":[0.334,0.5,0.179,0.1]},
    aurelia: {"j":[284,149,287,197,283,313,273,400,220,247,180,313,133,280,357,240,400,300,313,349,173,767,317,787],"p":[["L",87,53,189,627,19]],"b":[223,117],"e":[[264,152,8,6],[295,147,10,6]],"l":[0.199,0.5,0.126,0.209]},
    ayane: {"j":[309,144,316,193,304,300,304,387,260,200,240,273,173,287,380,200,400,293,357,349,313,773,300,787],"p":[["L",127,233,213,260,40]],"b":[251,101],"e":[[292,136,8,5],[323,130,9,5]],"l":[0.145,0.326,0.105,0.242]},
    brynja: {"j":[240,140,243,187,263,313,253,387,167,207,113,287,200,327,327,213,349,313,393,413,160,780,367,773],"p":[["N",373,493,373,693,100]],"b":[191,85],"e":[[229,114,9,6],[265,120,8,5]],"l":[0.148,0.184,0.057,0.101]},
    coralie: {"j":[247,133,253,180,267,300,247,387,173,200,113,293,200,327,317,200,349,300,367,400,253,787,267,780],"p":[["R",367,333,447,407,37]],"b":[193,88],"e":[[232,116,10,7],[266,124,8,6]],"l":[0.097,0.199,0.104,0.209]},
    fern: {"j":[276,113,283,173,300,287,287,367,220,200,200,307,200,413,349,193,387,260,320,167,280,747,313,793],"p":[],"b":[233,80],"e":[[273,108,11,7],[305,116,7,6]],"l":[0.049,0.088,0.158,0.107]},
    hana: {"j":[289,144,307,193,323,313,303,393,243,220,187,307,260,347,387,240,413,287,420,220,273,747,320,793],"p":[["R",433,127,420,213,21]],"b":[238,112],"e":[[275,143,13,9],[314,146,9,7]],"l":[0.105,0.231,0.181,0.5]},
    hikari: {"j":[237,133,256,187,263,313,247,387,187,227,133,287,160,227,327,227,363,313,427,380,220,760,267,787],"p":[["L",133,240,207,173,17]],"b":[154,106],"e":[[210,138,11,9]],"l":[0.15,0.09,0.126,0.459]},
    juniper: {"j":[287,140,291,187,303,313,287,400,227,207,173,300,247,347,353,213,367,313,387,440,273,787,300,767],"p":[["L",247,340,220,413,13]],"b":[234,111],"e":[[274,141,11,7],[307,146,8,6]],"l":[0.072,0.124,0.081,0.135]},
    kaede: {"j":[260,133,267,187,283,293,267,387,193,213,180,307,120,440,327,213,340,313,400,413,233,760,267,787],"p":[["L",60,327,167,580,21],["R",500,153,460,320,45],["R",460,320,400,413,45],["R",400,413,300,533,29]],"b":[207,103],"e":[[247,132,10,6],[280,139,8,5]],"l":[0.072,0.121,0.104,0.413]},
    kagura: {"j":[287,140,291,193,323,307,307,387,220,207,173,287,260,340,387,220,407,287,440,213,287,793,427,780],"p":[],"b":[241,113],"e":[[281,143,10,6],[313,148,8,5]],"l":[0.118,0.179,0.296,0.5]},
    lilith: {"j":[287,127,284,187,320,300,313,387,220,227,180,300,267,340,380,220,400,267,440,207,213,787,433,773],"p":[["R",453,220,457,287,12]],"b":[242,100],"e":[[282,130,11,6],[314,134,8,5]],"l":[0.141,0.199,0.404,0.5]},
    lumi: {"j":[273,133,280,193,260,307,267,387,200,240,140,300,140,273,367,240,387,293,300,320,233,787,287,767],"p":[["L",133,253,173,280,21]],"b":[210,105],"e":[[250,141,8,5],[282,133,11,6]],"l":[0.181,0.206,0.162,0.229]},
    marina: {"j":[267,140,273,193,287,320,273,387,207,220,133,300,227,353,353,240,387,307,387,353,180,787,400,773],"p":[["N",367,387,233,587,19]],"b":[215,113],"e":[[254,142,11,7],[288,149,8,6]],"l":[0.118,0.181,0.158,0.305]},
    midori: {"j":[283,113,280,180,300,307,287,387,207,200,180,293,233,220,353,200,380,300,349,200,280,793,304,767],"p":[],"b":[230,87],"e":[[267,115,12,9],[305,124,10,7]],"l":[0.258,0.176,0.247,0.222]},
    mira: {"j":[280,147,287,200,300,300,287,387,227,227,207,307,127,407,353,227,373,313,433,380,260,767,313,793],"p":[["L",80,447,127,440,69],["R",433,387,483,387,69]],"b":[229,118],"e":[[270,147,10,5],[300,154,7,5]],"l":[0.076,0.113,0.087,0.131]},
    momiji: {"j":[273,120,273,180,233,307,233,387,173,227,133,260,140,193,340,200,380,287,460,293,207,787,300,767],"p":[["L",140,167,193,147,48]],"b":[202,86],"e":[[243,122,6,6],[274,114,12,7]],"l":[0.1,0.074,0.116,0.487]},
    morrigan: {"j":[307,140,313,193,313,313,313,387,240,233,207,293,140,207,387,227,413,287,367,336,267,787,420,773],"p":[],"b":[250,99],"e":[[291,128,10,5],[321,134,8,5]],"l":[0.441,0.5,0.195,0.323]},
    nereia: {"j":[280,123,313,180,340,300,300,387,240,213,220,307,200,433,367,220,360,320,387,400,273,727,340,787],"p":[],"b":[232,84],"e":[[271,113,11,7],[306,120,8,6]],"l":[0.048,0.079,0.058,0.107]},
    nerissa: {"j":[293,147,296,197,307,300,300,387,220,227,160,300,247,349,380,233,400,313,427,273,253,787,413,767],"p":[["R",453,53,387,560,17],["R",444,93,436,180,40]],"b":[239,108],"e":[[279,137,11,6],[311,144,9,5]],"l":[0.12,0.18,0.131,0.225]},
    nocturne: {"j":[273,133,273,187,263,307,267,387,200,220,153,287,147,233,347,207,373,293,300,333,267,787,247,800],"p":[["C",27,327,447,153,16],["C",400,93,493,173,35],["C",493,173,480,293,27]],"b":[215,97],"e":[[257,133,7,4],[286,125,11,5]],"l":[0.167,0.356,0.114,0.23]},
    noire: {"j":[277,133,273,187,296,313,280,387,207,213,140,287,233,347,349,220,360,300,387,193,247,787,400,787],"p":[],"b":[221,97],"e":[[261,126,11,6],[294,133,9,5]],"l":[0.119,0.158,0.299,0.5]},
    ondine: {"j":[247,113,253,180,280,313,260,387,200,200,167,293,227,193,320,207,347,307,413,387,227,760,293,793],"p":[],"b":[203,80],"e":[[242,111,11,6],[276,114,6,6]],"l":[0.187,0.215,0.157,0.5]},
    perla: {"j":[253,133,260,193,240,307,240,373,193,227,140,287,173,220,307,213,333,313,400,349,227,787,280,747],"p":[["L",160,240,197,171,17]],"b":[191,95],"e":[[230,132,9,7],[265,123,11,7]],"l":[0.151,0.091,0.112,0.491]},
    pia: {"j":[273,127,283,187,249,313,260,387,207,227,173,287,147,220,367,220,407,287,313,333,267,787,320,767],"p":[["L",157,203,197,187,27],["L",173,127,173,173,13]],"b":[222,87],"e":[[260,124,9,8],[296,115,10,8]],"l":[0.271,0.182,0.134,0.187]},
    prisma: {"j":[273,127,273,187,253,300,267,387,200,227,147,273,157,153,353,220,387,287,300,327,253,787,273,760],"p":[],"b":[211,95],"e":[[250,132,8,7],[285,123,11,8]],"l":[0.152,0.099,0.134,0.243]},
    ren: {"j":[287,113,293,180,273,313,287,387,220,200,193,293,184,173,367,207,413,287,327,333,193,773,313,787],"p":[["L",171,120,207,140,32]],"b":[232,86],"e":[[271,122,9,5],[306,114,10,5]],"l":[0.178,0.098,0.137,0.202]},
    rin: {"j":[283,147,273,193,260,313,267,387,193,220,160,287,163,220,367,220,407,287,320,340,133,780,433,780],"p":[["C",100,247,453,127,27]],"b":[225,111],"e":[[266,147,7,5],[297,140,10,7]],"l":[0.172,0.5,0.116,0.172]},
    saffron: {"j":[280,120,280,180,240,307,260,387,207,207,167,267,193,173,347,213,367,287,300,320,233,793,307,767],"p":[],"b":[212,85],"e":[[253,122,6,5],[283,113,11,6]],"l":[0.163,0.107,0.146,0.345]},
    sakura: {"j":[280,167,283,220,280,340,280,427,220,253,193,333,167,260,353,253,400,320,320,376,167,780,300,787],"p":[["L",160,180,173,267,24]],"b":[226,146],"e":[[265,183,8,7],[299,173,12,8]],"l":[0.28,0.218,0.133,0.2]},
    shizuku: {"j":[291,120,287,173,313,287,300,367,233,213,220,293,140,433,380,213,400,267,380,193,267,747,320,787],"p":[["R",324,140,349,193,19]],"b":[246,81],"e":[[286,109,10,6],[318,117,8,5]],"l":[0.083,0.132,0.126,0.085]},
    solaria: {"j":[267,147,273,193,300,313,280,387,200,220,153,300,227,344,367,227,360,300,400,220,240,787,407,773],"p":[],"b":[206,116],"e":[[246,146,10,7],[279,151,8,6]],"l":[0.107,0.184,0.192,0.409]},
    stella: {"j":[260,140,267,197,253,300,260,387,187,227,160,287,207,193,340,213,363,287,393,220,267,793,287,760],"p":[["L",167,240,227,187,17]],"b":[222,106],"e":[[278,138,12,12]],"l":[0.161,0.093,0.206,0.154]},
    sunny: {"j":[287,140,300,193,300,320,287,400,220,213,160,287,167,187,380,220,400,313,347,367,240,753,293,793],"p":[],"b":[241,102],"e":[[297,134,12,12]],"l":[0.188,0.123,0.104,0.212]},
    sylvara: {"j":[303,120,300,187,307,300,313,387,233,213,213,293,147,393,380,220,387,313,440,387,307,753,333,793],"p":[],"b":[248,85],"e":[[287,115,10,6],[321,120,9,5]],"l":[0.09,0.146,0.092,0.234]},
    sylvie: {"j":[264,127,273,180,287,307,273,380,207,220,153,287,233,333,340,220,347,300,407,280,240,727,273,787],"p":[["R",400,47,413,173,35],["R",413,173,393,360,37],["R",393,360,353,447,24]],"b":[209,91],"e":[[250,120,10,7],[281,127,8,6]],"l":[0.169,0.213,0.197,0.466]},
    tamaki: {"j":[277,123,280,173,293,300,267,387,207,200,160,273,149,220,360,200,407,287,327,333,193,787,387,787],"p":[],"b":[220,88],"e":[[257,125,10,6],[295,115,10,6]],"l":[0.242,0.469,0.099,0.157]},
    tsubaki: {"j":[271,127,280,180,293,293,287,380,200,200,153,293,233,333,353,200,373,293,387,413,253,787,307,760],"p":[["N",280,293,473,587,16]],"b":[214,97],"e":[[255,127,9,6],[286,132,8,5]],"l":[0.102,0.19,0.062,0.097]},
    valka: {"j":[304,140,291,193,280,313,280,393,220,220,213,293,173,433,373,213,420,280,333,333,193,787,433,787],"p":[["L",180,427,103,653,21]],"b":[253,104],"e":[[292,133,10,7],[326,139,8,6]],"l":[0.057,0.072,0.126,0.179]},
    vesper: {"j":[273,113,280,187,300,293,280,380,213,220,160,287,227,313,360,213,373,267,400,187,260,747,300,793],"p":[["R",400,127,400,220,27]],"b":[222,77],"e":[[263,106,9,5],[293,113,8,5]],"l":[0.144,0.223,0.5,0.5]},
    vespera: {"j":[287,133,287,187,313,313,287,387,213,213,187,307,127,407,373,213,387,307,447,400,280,780,320,793],"p":[],"b":[233,100],"e":[[272,129,10,7],[307,135,9,6]],"l":[0.082,0.15,0.083,0.154]},
    yoru: {"j":[267,167,253,220,233,333,253,413,187,247,147,293,149,180,320,247,367,320,287,347,227,800,253,760],"p":[],"b":[201,125],"e":[[242,162,7,5],[273,152,11,6]],"l":[0.17,0.144,0.12,0.255]},
    yukihime: {"j":[287,123,283,187,300,293,287,380,213,220,187,293,247,327,353,200,387,240,309,157,273,760,317,793],"p":[],"b":[226,86],"e":[[265,116,10,6],[299,121,10,6]],"l":[0.135,0.286,0.149,0.093]}
  };
  var W = 560, H = 840, GX = 30, GY = 45, FOOT = 806;
  function ss(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function seg(px, py, ax, ay, bx, by, out) { var dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)); if (out) out.t = t; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }

  var idx = null;
  function indices() {
    if (idx) return idx; idx = new Uint16Array(GX * GY * 6); var k = 0, r = GX + 1;
    for (var y = 0; y < GY; y++) for (var x = 0; x < GX; x++) { var a = y * r + x; idx[k++] = a; idx[k++] = a + r; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = a + r; idx[k++] = a + r + 1; }
    return idx;
  }
  // blink atlas cells: painted heroines in id order, then the Mythic forms, who share their base's skeleton
  Object.keys(DATA).sort().forEach(function (k, i) { DATA[k].cell = i; });
  ['solaria', 'nereia', 'sylvara', 'astrea', 'vespera', 'kagura', 'yukihime', 'nerissa', 'hana', 'morrigan'].forEach(function (k, i) { DATA['m_' + k] = Object.assign({}, DATA[k], { cell: 44 + i }); });
  // v4.0.1: the Mythic forms have their own new art, so each gets its own skeleton, blink box and eye regions
  var MYTHIC_RIG = {
    m_solaria: {"j":[340,136,333,190,326,310,320,395,250,220,272,298,300,326,398,220,432,272,452,218,300,792,468,784],"b":[268,108],"e":[[306,138,11,6],[343,141,10,6]]},
    m_nereia: {"j":[292,124,290,176,285,300,290,390,228,210,185,245,122,240,350,210,400,295,448,338,292,705,330,792],"b":[226,90],"e":[[264,118,11,7],[300,124,10,6]]},
    m_sylvara: {"j":[292,140,292,190,290,310,295,395,230,215,185,275,150,255,350,215,385,320,430,385,276,760,322,795],"b":[233,98],"e":[[272,128,10,6],[306,131,10,6]]},
    m_astrea: {"j":[300,176,305,222,300,330,295,410,242,250,190,270,158,228,360,250,350,320,336,356,274,780,310,800],"b":[235,154],"e":[[273,184,10,6],[310,187,10,6]]},
    m_vespera: {"j":[298,124,300,180,305,310,300,390,235,215,190,232,140,208,365,220,410,330,440,385,284,770,322,795],"b":[232,93],"e":[[270,122,10,6],[306,126,10,6]]},
    m_kagura: {"j":[285,172,285,222,290,340,285,420,225,250,160,330,90,376,350,245,385,160,402,78,228,640,300,795],"b":[215,144],"e":[[252,176,10,6],[290,174,10,6]]},
    m_yukihime: {"j":[285,140,285,190,290,310,290,395,225,220,175,320,108,390,345,215,372,192,330,176,270,760,306,795],"b":[220,108],"e":[[256,136,10,6],[296,142,10,6]]},
    m_nerissa: {"j":[305,198,305,246,300,360,305,440,240,270,175,320,140,310,370,265,420,230,446,194,200,790,430,785],"b":[239,150],"e":[[278,178,10,6],[313,185,10,6]],"p":[["L",100,150,92,800,40]]},
    m_hana: {"j":[295,165,295,216,290,340,290,420,230,250,180,280,146,240,360,250,410,270,426,230,280,770,322,795],"b":[233,129],"e":[[270,159,11,7],[309,161,10,6]],"p":[["R",452,128,420,212,24]]},
    m_morrigan: {"j":[305,172,305,222,300,340,300,420,240,255,180,250,140,234,365,255,370,330,350,360,280,790,326,795],"b":[236,137],"e":[[276,166,10,6],[308,171,10,6]]}
  };
  Object.keys(MYTHIC_RIG).forEach(function (k) { Object.assign(DATA[k], MYTHIC_RIG[k]); });

  // v4.4.0 Mythic Awakening: enhanced art for the original heroines. Each m_<id> keeps her base's hair/cloth springs (l), gets her own
  // skeleton, blink box and eye regions, and a blink cell 54-87 (fixed order of js/mythic-evo.js's 34 unlinked heroines; cells 0-53 untouched).
  // A heroine without an entry here keeps her classic art after awakening.
  var AWAKEN_RIG = {
    m_akane: {"j":[298,176,301,220,309,345,304,423,240,245,195,330,160,420,345,245,370,300,380,220,285,795,325,790],"b":[233,151],"e":[[282,179,10,6]],"cell":54},
    m_aurelia: {"j":[293,192,295,229,292,348,284,431,240,250,220,320,175,310,355,250,380,320,360,380,280,790,315,790],"b":[245,167],"e":[[277,194,6,5],[301,190,8,5]],"cell":69},
    m_ayane: {"j":[284,133,291,177,280,295,280,385,225,215,190,290,160,370,340,215,370,300,395,370,250,795,285,790],"b":[232,94],"e":[[269,126,7,5],[297,120,8,5]],"cell":76},
    m_brynja: {"j":[282,172,284,207,299,342,291,414,230,230,185,310,155,395,345,235,380,310,400,380,245,775,405,765],"b":[245,131],"e":[[273,152,7,5],[300,157,6,4]],"cell":75},
    m_coralie: {"j":[275,119,280,158,291,293,275,384,225,215,190,290,140,370,335,215,365,300,385,350,268,800,290,795],"b":[230,82],"e":[[262,105,8,6],[290,112,7,5]],"cell":78},
    m_fern: {"j":[291,142,296,190,310,310,300,388,240,215,225,290,185,285,335,215,375,280,430,400,290,790,325,790],"b":[256,115],"e":[[288,138,9,6],[314,144,6,5]],"cell":59},
    m_hikari: {"j":[281,161,297,207,303,337,290,409,250,230,215,300,205,230,350,235,375,330,420,380,275,770,320,790],"b":[210,138],"e":[[258,165,9,8]],"cell":63},
    m_juniper: {"j":[300,124,303,161,312,305,300,396,235,200,195,250,160,295,325,200,355,270,360,340,289,800,310,779],"b":[259,102],"e":[[290,125,9,5],[315,129,6,5]],"cell":86},
    m_kaede: {"j":[280,136,286,182,300,298,286,394,235,195,215,285,210,360,335,195,350,280,345,345,257,773,286,800],"b":[235,110],"e":[[269,135,9,5],[297,141,7,4]],"cell":77},
    m_lilith: {"j":[309,146,307,197,337,317,331,403,250,230,215,310,165,285,375,230,395,300,370,350,255,780,330,760],"b":[271,123],"e":[[305,148,9,5],[332,152,7,4]],"cell":67},
    m_lumi: {"j":[282,178,287,222,272,343,277,419,240,240,215,310,175,395,330,240,350,310,340,355,245,790,290,770],"b":[234,156],"e":[[264,184,6,4],[288,178,8,5]],"cell":66},
    m_marina: {"j":[312,185,316,226,327,356,316,420,250,250,220,320,195,400,350,250,385,320,370,350,285,800,355,790],"b":[271,164],"e":[[302,186,9,5],[328,192,6,5]],"cell":61},
    m_midori: {"j":[317,125,314,177,330,317,320,397,245,215,200,300,160,300,360,215,380,310,390,380,295,795,305,785],"b":[276,104],"e":[[304,126,9,7],[334,133,8,5]],"cell":56},
    m_mira: {"j":[285,104,291,152,303,269,291,363,245,185,225,265,200,225,345,185,370,265,400,270,267,772,314,800],"b":[239,78],"e":[[276,104,9,5],[303,111,6,5]],"cell":79},
    m_momiji: {"j":[286,158,286,206,254,338,254,415,245,225,205,270,180,260,345,230,380,300,435,310,270,790,330,770],"b":[230,130],"e":[[262,159,5,5],[287,153,10,6]],"cell":73},
    m_nocturne: {"j":[296,162,296,205,288,329,291,405,240,235,195,270,180,245,355,235,370,310,335,345,275,790,305,790],"b":[250,133],"e":[[283,162,6,4],[306,156,9,4]],"cell":72},
    m_noire: {"j":[312,192,309,233,327,359,314,428,255,235,215,320,170,435,345,235,365,310,400,290,290,790,330,780],"b":[269,164],"e":[[300,186,9,5],[325,192,7,4]],"cell":58},
    m_ondine: {"j":[288,148,293,203,316,340,299,411,250,220,220,300,180,290,360,220,380,330,420,400,275,780,330,790],"b":[252,121],"e":[[284,146,9,5],[312,149,5,5]],"cell":65},
    m_perla: {"j":[287,148,293,200,276,321,276,387,235,241,188,301,217,234,334,227,357,327,416,363,264,800,311,760],"b":[233,114],"e":[[267,147,8,6],[298,139,10,6]],"cell":85},
    m_pia: {"j":[286,150,294,197,268,334,276,406,235,215,220,290,215,240,335,210,365,290,375,360,281,800,323,780],"b":[247,119],"e":[[276,148,7,6],[304,141,8,6]],"cell":81},
    m_prisma: {"j":[278,109,278,156,263,290,273,381,245,200,235,290,210,255,350,200,380,265,355,310,263,800,278,772],"b":[230,84],"e":[[260,113,6,5],[287,106,9,6]],"cell":87},
    m_ren: {"j":[273,118,278,170,263,321,273,395,240,200,205,280,195,195,325,200,365,270,405,285,201,786,294,800],"b":[231,97],"e":[[261,125,7,4],[288,119,8,4]],"cell":83},
    m_rin: {"j":[292,171,284,209,273,336,279,410,230,240,205,320,150,390,350,240,380,310,365,370,270,780,320,790],"b":[244,142],"e":[[278,171,6,4],[304,165,8,6]],"cell":60},
    m_saffron: {"j":[289,119,289,165,258,308,273,389,232,207,201,267,221,172,341,213,356,288,304,321,252,800,310,774],"b":[236,91],"e":[[268,120,5,4],[291,113,9,5]],"cell":84},
    m_sakura: {"j":[278,162,281,205,278,340,278,429,235,220,200,295,165,215,335,225,370,310,330,350,245,780,300,760],"b":[234,144],"e":[[266,175,7,6],[294,166,10,7]],"cell":62},
    m_shizuku: {"j":[307,156,303,199,325,317,314,394,245,245,225,320,185,430,365,240,375,330,410,400,290,775,330,790],"b":[269,123],"e":[[302,146,8,5],[329,153,7,4]],"cell":55},
    m_stella: {"j":[281,121,286,167,275,288,281,378,225,190,195,250,165,200,335,195,365,290,420,370,255,790,290,775],"b":[250,94],"e":[[295,120,10,10]],"cell":74},
    m_sunny: {"j":[295,165,306,211,306,340,295,418,250,220,200,290,205,200,355,225,380,320,355,375,265,775,300,790],"b":[255,132],"e":[[304,160,11,11]],"cell":57},
    m_sylvie: {"j":[267,149,274,192,285,327,274,399,225,230,190,290,140,380,330,230,370,300,395,290,265,790,285,790],"b":[223,121],"e":[[256,144,8,6],[280,149,6,5]],"cell":71},
    m_tamaki: {"j":[289,152,291,190,301,325,282,410,230,210,200,270,165,285,320,210,355,280,330,330,226,800,372,800],"b":[246,126],"e":[[274,154,8,5],[302,146,8,5]],"cell":82},
    m_tsubaki: {"j":[305,119,313,167,325,291,320,380,225,215,195,300,160,375,345,215,370,300,410,370,185,790,300,780],"b":[254,92],"e":[[291,119,8,5],[319,124,7,5]],"cell":68},
    m_valka: {"j":[292,179,282,220,274,345,274,422,225,230,210,300,195,430,335,230,370,300,395,330,280,790,305,785],"b":[253,151],"e":[[283,173,8,5],[309,178,6,5]],"cell":70},
    m_vesper: {"j":[292,115,298,176,314,296,298,384,235,205,215,280,225,330,330,205,350,280,340,330,281,754,314,800],"b":[250,86],"e":[[284,109,7,4],[308,115,7,4]],"cell":80},
    m_yoru: {"j":[291,189,279,233,262,349,279,426,235,240,190,310,155,300,335,240,365,310,390,330,265,790,290,770],"b":[236,154],"e":[[270,185,6,4],[296,176,9,5]],"cell":64}
  };
  Object.keys(AWAKEN_RIG).forEach(function (k) { var b = DATA[k.slice(2)]; DATA[k] = Object.assign({ p: [], l: b ? b.l : [0.15, 0.2, 0.15, 0.25] }, AWAKEN_RIG[k]); });
  var DEF = { j: [280, 140, 280, 190, 285, 305, 280, 390, 210, 220, 170, 295, 200, 350, 355, 220, 390, 295, 380, 360, 240, 785, 320, 785], p: [], b: [0, 0], e: [], l: [0.3, 0.3, 0.3, 0.3] };
  // 10 floats per vertex: position | chest, head, loose, legPin | armL, foreL, armR, foreR
  function build(id) {
    var R = DATA[id] || DEF, j = R.j, v = new Float32Array((GX + 1) * (GY + 1) * 10), k = 0, o = {};
    for (var gy = 0; gy <= GY; gy++) for (var gx = 0; gx <= GX; gx++) {
      var x = gx / GX * W, y = gy / GY * H, arm = [0, 0], fore = [0, 0], dArmMin = 1e9;
      var dTorso = seg(x, y, j[2], j[3] + 25, j[6], j[7]) - 62;
      for (var s = 0; s < 2; s++) {
        var b = 8 + s * 6, hx = j[b + 4] + (j[b + 4] - j[b + 2]) * 0.22, hy = j[b + 5] + (j[b + 5] - j[b + 3]) * 0.22;
        var dU = seg(x, y, j[b], j[b + 1], j[b + 2], j[b + 3], o), tU = o.t, dF = seg(x, y, j[b + 2], j[b + 3], hx, hy), dA = Math.min(dU, dF + 2);
        dArmMin = Math.min(dArmMin, dA);
        var w = (1 - ss(24, 58, dA)) * ss(-26, 14, dTorso - (dA - 18));
        arm[s] = w * Math.max(ss(0.02, 0.4, tU), dF < dU ? 1 : 0); fore[s] = w * ss(-16, 16, dU - dF);
      }
      var chest = Math.max(ss(j[5] + 60, j[5] - 45, y), arm[0], arm[1]);
      var head = ss(j[3] + 22, j[3] - 26, y) * (1 - ss(105, 170, Math.abs(x - j[0]))) * (1 - Math.min(1, arm[0] + arm[1]));
      var dHead = Math.hypot(x - j[0], (y - j[1]) * 0.9) - 62;
      var l1 = seg(x, y, j[6] - 34, j[7] - 10, j[20], j[21], o) - (74 - 40 * o.t), l2 = seg(x, y, j[6] + 34, j[7] - 10, j[22], j[23], o) - (74 - 40 * o.t);
      var loose = ss(6, 120, Math.min(dTorso, dHead, dArmMin - 26, l1, l2)), pin = ss(j[21] - 45, j[7] + 10, y);
      R.p.forEach(function (p) {
        var w2 = 1 - ss(p[5], p[5] + 22, seg(x, y, p[1], p[2], p[3], p[4])); w2 *= 1 - (1 - ss(6, 60, Math.min(l1, l2))) * ss(j[7] - 30, j[7] + 80, y); if (w2 <= 0) return; // a weapon crossing a leg stays with the leg
        loose *= 1 - w2; var i = p[0] === 'L' ? 0 : p[0] === 'R' ? 1 : -1;
        if (i >= 0) { arm[i] = Math.max(arm[i], w2); fore[i] = Math.max(fore[i], w2); arm[1 - i] *= 1 - w2; fore[1 - i] *= 1 - w2; head *= 1 - w2; chest = Math.max(chest, w2); pin = Math.max(pin, w2); }
        else if (p[0] === 'C') { chest = Math.max(chest, w2); head *= 1 - w2; }
        else { chest *= 1 - w2 * 0.8; }
      });
      v[k++] = x; v[k++] = y; v[k++] = chest; v[k++] = head; v[k++] = loose; v[k++] = pin; v[k++] = arm[0]; v[k++] = fore[0]; v[k++] = arm[1]; v[k++] = fore[1];
    }
    return v;
  }

  // ---------------------------------------------------------------- shaders (WebGL2)
  var VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB;
  uniform vec2 uJ[10]; uniform vec4 uHip; uniform vec4 uUp; uniform vec4 uArm; uniform vec4 uWind; uniform vec4 uBody; uniform vec2 uTurn;
  uniform vec4 uModel; uniform vec4 uModel2; uniform vec4 uView; uniform vec4 uCam;
  out vec2 vPx; out float vLoose; out vec2 vPos;
  vec2 rot(vec2 p, vec2 o, float a){ float c=cos(a), s=sin(a); p-=o; return o+vec2(c*p.x-s*p.y, s*p.x+c*p.y); }
  void main(){
    vec2 p=aP; float L=aA.z;
    p=rot(p,uJ[5],uArm.y*aB.y); p=rot(p,uJ[8],uArm.w*aB.w);
    p=rot(p,uJ[4],uArm.x*aB.x); p=rot(p,uJ[7],uArm.z*aB.z);
    p=rot(p,uJ[1],uUp.z*aA.y);
    vec2 c=uJ[2]; float br=aA.x*(1.-aA.y);
    p.x+=(p.x-c.x)*uUp.y*.55*br; p.y-=uUp.y*150.*aA.x*(.35+.65*smoothstep(c.y+40.,uJ[1].y,aP.y));
    p=rot(p,c,uUp.x*aA.x);
    // false-perspective turn: nearer parts slide further than the silhouette edge
    float dep=1.-min(1.,pow((aP.x-c.x)/170.,2.)); p.x+=uTurn.x*(5.+9.*dep*aA.x+9.*aA.y)*aA.w; p.y+=uTurn.y*(3.*aA.x+5.*aA.y);
    // hair and cloth: travelling wave + spring lag + updraft
    float ph=aP.y*.016+aP.x*.007-uWind.x*2.7; float amp=L*(.35+.65*L)*uWind.y;
    p+=vec2(sin(ph)+.45*sin(ph*2.1+1.3), .35*cos(ph*.9+.6))*amp*13.;
    p+=uWind.zw*L*(.4+.6*L);
    p.y-=uBody.w*L*(18.+10.*sin(ph*1.7)); p.x+=uBody.w*sign(aP.x-c.x)*L*16.*(1.+.3*sin(ph*2.));
    vec2 q=rot(p,uJ[3],uHip.z)+uHip.xy; p=mix(p,q,aA.w);
    p.y=806.+(p.y-806.)*uBody.x; p.x=c.x+(p.x-c.x)*uBody.y; p.x+=(806.-p.y)*uBody.z;
    vPx=aP; vLoose=L;
    vec2 m=(p-vec2(280.,806.))*uModel.z; m.x*=uModel2.y; m=rot(m,vec2(0.),uModel.w); m.y*=uModel2.x;
    vec2 s=uModel.xy+m; s=(s-uCam.xy)*uCam.z+uCam.xy+uView.zw; s=rot(s,uCam.xy,uCam.w); vPos=s;
    gl_Position=vec4(s.x/uView.x*2.-1.,1.-s.y/uView.y*2.,0.,1.);
  }`;
  var FS = `#version 300 es
  precision highp float;
  in vec2 vPx; in float vLoose; in vec2 vPos; out vec4 o;
  uniform sampler2D uTex, uBlinkTex, uNoise; uniform vec4 uEye[2]; uniform vec4 uBlink; uniform vec2 uCell;
  uniform vec3 uEl, uAmb, uKey; uniform vec4 uKeyDir; uniform vec4 uFx; uniform vec4 uFx2; uniform vec3 uTintTo; uniform float uTime, uAlpha, uFlip;
  void main(){
    vec2 uv=vPx/vec2(560.,840.); vec4 t=texture(uTex,uv); 
    if(uBlink.x>.01){ vec2 b=(vPx-uBlink.yz)/vec2(112.,64.);
      if(b.x>.005&&b.x<.995&&b.y>.005&&b.y<.995){ vec4 e=abs(vPx.x-uEye[0].x)<abs(vPx.x-uEye[1].x)?uEye[0]:uEye[1];
        float lid=e.y-e.w*1.35+e.w*2.75*uBlink.x; vec4 s=texture(uBlinkTex,(uCell+b)/vec2(8.,12.)); float on=uBlink.x>.93?1.:smoothstep(lid+.8,lid-.8,vPx.y);
        vec3 pc=s.rgb; t.rgb=mix(t.rgb,pc*t.a,s.a*on);
        if(uBlink.x<.93) t.rgb*=1.-.85*s.a*smoothstep(1.9,.4,abs(vPx.y-lid))*step(abs(vPx.x-e.x),e.z); } }
    if(t.a<.004) discard;
    vec3 col=t.rgb/max(t.a,.001); float lum=dot(col,vec3(.299,.587,.114));
    // close the ink line where the cutout has eaten it, so close-ups keep the painted outline
    col=mix(col,min(col,vec3(.085,.035,.07)),.8*smoothstep(.90,.55,textureLod(uTex,uv,1.35).a)); lum=dot(col,vec3(.299,.587,.114));
    // rounded normal from the blurred silhouette: gives a real light direction to flat cel art
    vec2 e1=vec2(7./560.,0.), e2=vec2(0.,7./840.);
    vec2 g=vec2(textureLod(uTex,uv-e1,2.5).a-textureLod(uTex,uv+e1,2.5).a, textureLod(uTex,uv-e2,2.5).a-textureLod(uTex,uv+e2,2.5).a);
    g+=.5*vec2(textureLod(uTex,uv-e1*2.4,4.).a-textureLod(uTex,uv+e1*2.4,4.).a, textureLod(uTex,uv-e2*2.4,4.).a-textureLod(uTex,uv+e2*2.4,4.).a);
    g.x*=uFlip; float edge=clamp(length(g),0.,1.); vec2 n=edge>.001?g/max(edge,.001)*-1.:vec2(0.);
    float lit=dot(-n,uKeyDir.xy);
    col*=mix(vec3(1.),uAmb,.5*(1.-.35*lum));
    col*=1.-.30*smoothstep(.15,.9,edge*max(0.,-lit));
    col+=uKey*uKeyDir.z*smoothstep(.12,.75,edge*max(0.,lit))*(.35+.65*lum);
    col+=uEl*uKeyDir.w*smoothstep(.2,.9,edge)*(.6+.4*sin(uTime*5.+vPx.y*.03));
    // ground bounce and grounding shade
    col*=1.-.22*smoothstep(560.,806.,vPx.y)*(1.-uFx2.w);
    // travelling sheen
    float sw=fract(uTime*.13)*3.-1.; col+=vec3(1.)*uFx2.z*exp(-pow((uv.x+uv.y*.7-sw)*6.,2.))*(.25+.75*lum);
    if(uFx.y<.999){ float ed=smoothstep(.1,.7,edge); vec3 sil=vec3(.025,.012,.05)+uEl*(.06+1.5*ed); float w=texture(uNoise,uv*vec2(1.2,1.8)).r*.35+uv.y*.65; float r=smoothstep(w-.12,w+.02,uFx.y*1.15); col=mix(sil,col,r); col+=uEl*2.2*exp(-pow((uFx.y*1.15-w)*14.,2.))*step(.001,uFx.y); }
    col=mix(col,uTintTo,uFx2.x);
    col=mix(col,mix(vec3(1.),uEl,.18)*1.35,uFx.x);
    float a=t.a;
    if(uFx.z>.001){ float d=texture(uNoise,uv*vec2(2.,3.)).g*.7+texture(uNoise,uv*5.).r*.3; a*=smoothstep(uFx.z*1.1-.02,uFx.z*1.1+.04,d); col+=uEl*3.*exp(-pow((d-uFx.z*1.1)*16.,2.)); }
    a*=uAlpha; o=vec4(col*a,a*(1.-uFx2.y));
  }`;
  var UN = 'uHip uUp uArm uWind uBody uTurn uModel uModel2 uView uCam uTex uBlinkTex uNoise uBlink uCell uEl uAmb uKey uKeyDir uFx uFx2 uTintTo uTime uAlpha uFlip'.split(' ');

  function compile(gl, vs, fs) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { var m = gl.getShaderInfoLog(h); if (!gl.isContextLost()) throw new Error('shader: ' + m); } gl.attachShader(p, h); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p)); return p;
  }
  function uniforms(gl, p, names) { var u = {}; names.forEach(function (n) { u[n] = gl.getUniformLocation(p, n); }); return u; }
  function texture(gl, src, o) {
    o = o || {}; var t = gl.createTexture(); t.ready = false; t.w = t.h = 1; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    var im = new Image(); im.decoding = 'async'; im.onload = function () {
      if (gl.isContextLost() || t.dead) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!o.pre); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch (e) { bad(); return; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      t.w = im.naturalWidth; t.h = im.naturalHeight; t.ready = true; if (o.done) o.done(t);
    }; im.onerror = function () { t.failed = true; };
    // the browser refused the picture: tell the stage, so the game never sits on an empty scene
    function bad() { t.failed = true; if (window.OSGL && window.OSGL.refuse) window.OSGL.refuse(); }
    if (window.OSLocal) window.OSLocal.resolve(src, function (u) { if (u) im.src = u; else bad(); }); else im.src = src; return t;
  }
  // tiling noise: r = soft fbm, g = finer fbm, b = cellular, a = white
  var noiseData = null;
  function noise(gl) {
    var N = 256; if (!noiseData) {
      noiseData = new Uint8Array(N * N * 4); var layers = [4, 8, 16, 32, 64].map(function (f) { var a = new Float32Array(f * f); for (var i = 0; i < a.length; i++) a[i] = Math.random(); return { f: f, a: a }; });
      var S = function (L, x, y) { var f = L.f, X = x / N * f, Y = y / N * f, x0 = X | 0, y0 = Y | 0, u = X - x0, v = Y - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); var x1 = (x0 + 1) % f, y1 = (y0 + 1) % f, a = L.a; return (a[y0 * f + x0] * (1 - u) + a[y0 * f + x1] * u) * (1 - v) + (a[y1 * f + x0] * (1 - u) + a[y1 * f + x1] * u) * v; };
      var pts = []; for (var i = 0; i < 40; i++) pts.push([Math.random() * N, Math.random() * N]);
      for (var y = 0, k = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var l = layers.map(function (L) { return S(L, x, y); }), d = 1e9; for (i = 0; i < 40; i++) { var dx = Math.abs(x - pts[i][0]), dy = Math.abs(y - pts[i][1]); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); d = Math.min(d, dx * dx + dy * dy); }
        noiseData[k++] = 255 * Math.max(0, Math.min(1, ((l[0] * 0.5 + l[1] * 0.27 + l[2] * 0.15 + l[3] * 0.08) - 0.5) * 1.7 + 0.5)); noiseData[k++] = 255 * Math.max(0, Math.min(1, ((l[1] * 0.4 + l[2] * 0.3 + l[3] * 0.2 + l[4] * 0.1) - 0.5) * 1.8 + 0.5)); noiseData[k++] = Math.min(255, Math.sqrt(d) * 9); noiseData[k++] = Math.random() * 255;
      }
    }
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, noiseData); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); t.ready = true; return t;
  }

  // ---------------------------------------------------------------- pose solver: idle life + one-shot actions, all blended
  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t); }
  function out(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
  function env(t, a, b, c, d) { return t < a || t > d ? 0 : t < b ? ease((t - a) / (b - a)) : t < c ? 1 : 1 - ease((t - c) / (d - c)); }
  var DUR = { strike: 0.72, cast: 1.5, hurt: 0.55, cheer: 1.25, tap: 0.9, ult: 9 };
  function Actor(id, seed) {
    this.id = id; this.R = DATA[id] || DEF; this.seed = seed == null ? Math.random() * 100 : seed; this.act = null; this.at = 0; this.lx = 0; this.ly = 0; this.vx = 0; this.vy = 0; this.px = null; this.pr = 0; this.blinkAt = 1 + Math.random() * 3; this.blink = 0; this.turn = [0, 0]; this.wind = 1; this.lift = 0; this.ko = 0; this.tired = 0;
    var p = this.R.p.filter(function (q) { return q[0] === 'L' || q[0] === 'R'; })[0]; this.hand = p ? p[0] : 'R'; this.heavy = this.R.p.some(function (q) { return q[0] === 'N' && q[5] > 60; });
  }
  Actor.prototype.play = function (a) { this.act = a; this.at = 0; };
  // x: current stage x in source px (drives cloth lag). Returns the uniform block.
  Actor.prototype.step = function (dt, T, x) {
    var t = T + this.seed, s = Math.sin, P = { hx: 0, hy: 0, hr: 0, cr: 0, br: 0, hd: 0, aL: 0, fL: 0, aR: 0, fR: 0, sq: 1, sx: 1, lean: 0, dy: 0 }, S = this.seed;
    var slow = 1 - 0.35 * this.tired, b = s(t * 1.9 * (1 + 0.5 * this.tired));
    P.br = 0.018 + 0.020 * b * (1 + 0.8 * this.tired);
    P.hx = s(t * 0.83 * slow) * 5.5 + s(t * 0.37) * 2.5; P.hr = s(t * 0.83 * slow + 0.5) * 0.017; P.cr = -P.hr * 1.25 + s(t * 0.61) * 0.012 + 0.05 * this.tired; P.hd = s(t * 0.71 + 1.1) * 0.034 + s(t * 0.29 + S) * 0.026 - P.cr * 0.6 + 0.07 * this.tired;
    P.aL = s(t * 0.95 + 0.8) * 0.035 + b * 0.010; P.fL = s(t * 0.95 + 0.1) * 0.045; P.aR = -s(t * 0.89 + 1.9) * 0.035 - b * 0.010; P.fR = -s(t * 0.89 + 1.2) * 0.045;
    var glow = 0, wind = 1, lift = 0, a = this.act;
    if (a) {
      this.at += dt; var u = this.at / DUR[a];
      if (a === 'strike') { // anticipation, whip through, overshoot, settle
        var w = env(u, 0, 0.14, 0.2, 0.32), h = env(u, 0.2, 0.33, 0.48, 0.95), f = env(u, 0.3, 0.42, 0.5, 1), k = this.heavy ? 0.4 : 1;
        P.sq *= 1 - 0.07 * w + 0.045 * h; P.sx *= 1 + 0.05 * w - 0.03 * h; P.cr += -0.13 * w + 0.17 * h; P.hd += 0.10 * w - 0.12 * h; P.hx += -12 * w + 16 * h; P.lean += -0.05 * w + 0.13 * h; P.hr += -0.03 * w + 0.05 * f;
        if (this.hand === 'R') { P.aR += (-0.42 * w + 0.40 * h) * k; P.fR += (-0.30 * w + 0.34 * f) * k; P.aL += 0.16 * h; } else { P.aL += (-0.34 * w + 0.36 * h) * k; P.fL += (-0.26 * w + 0.30 * f) * k; P.aR += -0.16 * h; }
        wind = 1 + 1.6 * h; glow = h;
      } else if (a === 'cast' || a === 'ult') {
        var c = a === 'ult' ? out(this.at / 0.35) : env(u, 0, 0.16, 0.7, 1), q = s(this.at * 9) * 0.5 + 0.5;
        P.dy -= 16 * c + 3 * s(this.at * 4) * c; P.sq *= 1 + 0.025 * c; P.cr -= 0.045 * c; P.hd -= 0.06 * c; P.aL += 0.26 * c; P.fL += (0.20 + 0.03 * q) * c; P.aR -= 0.26 * c * (this.heavy ? 0.3 : 1); P.fR -= (0.20 + 0.03 * q) * c * (this.heavy ? 0.3 : 1); P.br += 0.02 * c; lift = c; wind = 1 + 1.5 * c; glow = c;
      } else if (a === 'hurt') {
        var r = env(u, 0, 0.12, 0.25, 1); P.cr -= 0.17 * r; P.hd += 0.16 * r; P.hx -= 15 * r; P.lean -= 0.07 * r; P.aL += 0.22 * r; P.aR -= 0.18 * r; P.sq *= 1 - 0.035 * r; wind = 1 + r;
      } else if (a === 'cheer' || a === 'tap') {
        var am = a === 'tap' ? 0.55 : 1, hop = Math.max(0, s(Math.min(1, u * 1.25) * Math.PI * 2)) * (1 - u * 0.4) * am, land = env(u, 0.38, 0.44, 0.46, 0.56) * am;
        P.dy -= 34 * hop; P.sq *= 1 + 0.045 * hop - 0.06 * land; P.sx *= 1 - 0.02 * hop + 0.04 * land; var e2 = env(u, 0, 0.2, 0.6, 1) * am; P.aL += 0.30 * e2; P.fL += 0.22 * e2; P.aR -= 0.30 * e2; P.fR -= 0.22 * e2; P.hd += 0.07 * s(this.at * 7) * e2; lift = hop * 0.6; wind = 1 + e2;
      }
      if (u >= 1) { this.act = null; this.at = 0; }
    }
    var lim = this.R.l, self = this; [['aL', 0], ['fL', 1], ['aR', 2], ['fR', 3]].forEach(function (q) { var m = Math.max(0.012, lim[q[1]]), v = P[q[0]]; P[q[0]] = m * Math.tanh(v / m); if (q[1] % 2 === 0 && self.act === 'strike') P.cr += Math.max(-0.05, Math.min(0.07, (v - P[q[0]]) * 0.22)); });
    if (this.ko > 0) { P.sq *= 1 - 0.10 * this.ko; P.cr += 0.20 * this.ko; P.hd += 0.30 * this.ko; P.aL -= 0.1 * this.ko; P.aR += 0.1 * this.ko; }
    // cloth and hair lag: damped spring chasing the body's motion
    var tip = (x || 0) + P.hx + P.cr * 220 + P.lean * 420, ty = P.dy + P.hy; if (this.px === null) { this.px = tip; this.py = ty; }
    var ax = Math.max(-260, Math.min(260, (this.px - tip) * 1.0)), ay = Math.max(-120, Math.min(120, this.py - ty)); this.px = tip; this.py = ty;
    this.vx += ax * 9; this.vy += ay * 9; var n = Math.max(1, Math.ceil(dt / 0.008)), h2 = dt / n; for (var i = 0; i < n; i++) { this.vx += (-this.lx * 70 - this.vx * 7) * h2; this.vy += (-this.ly * 80 - this.vy * 8) * h2; this.lx += this.vx * h2; this.ly += this.vy * h2; }
    this.lx = Math.max(-95, Math.min(95, this.lx)); this.ly = Math.max(-60, Math.min(60, this.ly));
    this.blinkAt -= dt; if (this.blinkAt < 0) { this.bt = 0; this.blinkAt = Math.random() < 0.18 ? 0.28 : 2.2 + Math.random() * 4; }
    if (this.bt != null) { this.bt += dt; var m = this.bt; this.blink = m < 0.07 ? m / 0.07 : m < 0.12 ? 1 : m < 0.24 ? 1 - (m - 0.12) / 0.12 : 0; if (m > 0.24) this.bt = null; }
    if (this.act === 'hurt' && this.at < 0.26 || this.ko > 0.6) this.blink = 1;
    this.windNow = (this.windNow || 1) + (wind * this.wind - (this.windNow || 1)) * Math.min(1, dt * 7); this.liftNow = (this.liftNow || 0) + (Math.max(lift, this.lift) - (this.liftNow || 0)) * Math.min(1, dt * 8); this.glow = glow; this.P = P; this.T = T + this.seed; return P;
  };

  // one renderer per GL context
  function Renderer(gl) {
    var pr = compile(gl, VS, FS), U = uniforms(gl, pr, UN), uj = gl.getUniformLocation(pr, 'uJ'), ue = gl.getUniformLocation(pr, 'uEye'), ib = gl.createBuffer(), cache = {}, nz = noise(gl), me = this;
    var blinkT = texture(gl, 'assets/heroes/blink.webp?v=4.4.2');
    me.noise = nz;
    me.model = function (id, src) {
      if (cache[id]) return cache[id];
      var vao = gl.createVertexArray(); gl.bindVertexArray(vao); var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, build(id), gl.STATIC_DRAW);
      [[0, 2, 0], [1, 4, 8], [2, 4, 24]].forEach(function (a) { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 40, a[2]); });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices(), gl.STATIC_DRAW); gl.bindVertexArray(null);
      return cache[id] = { vao: vao, tex: texture(gl, src, { pre: true }), R: DATA[id] || DEF, cell: DATA[id] ? DATA[id].cell : -1 };
    };
    var J10 = new Float32Array(20);
    // o: {x,y,scale,rot,flip,squashY,alpha,view:[w,h,ox,oy],cam:[cx,cy,zoom,roll],el,amb,key,dir:[x,y,amt,aura],flash,reveal,dissolve,tint,tintAmt,additive,sheen,noGround}
    me.draw = function (m, A, o) {
      if (!m.tex.ready) return; var P = A.P, j = m.R.j; if (!P) return; gl.useProgram(pr); gl.bindVertexArray(m.vao);
      J10.set(j.slice(0, 20)); gl.uniform2fv(uj, J10); var e = m.R.e, e0 = e[0] || [0, 0, 1, 1], e1 = e[1] || e0; gl.uniform4fv(ue, e0.concat(e1));
      gl.uniform4f(U.uHip, P.hx, P.hy, P.hr, 0); gl.uniform4f(U.uUp, P.cr, P.br, P.hd, 0); gl.uniform4f(U.uArm, P.aL, P.fL, P.aR, P.fR); gl.uniform4f(U.uWind, A.T, A.windNow, A.lx, A.ly); gl.uniform4f(U.uBody, P.sq, P.sx, P.lean, A.liftNow); gl.uniform2f(U.uTurn, A.turn[0], A.turn[1]);
      gl.uniform4f(U.uModel, o.x, o.y + P.dy * o.scale, o.scale, o.rot || 0); gl.uniform4f(U.uModel2, o.squashY || 1, o.flip ? -1 : 1, 0, 0); gl.uniform4fv(U.uView, o.view); gl.uniform4fv(U.uCam, o.cam);
      gl.uniform4f(U.uBlink, e.length ? A.blink : 0, m.R.b[0], m.R.b[1], 0); gl.uniform2f(U.uCell, m.cell % 8, Math.floor(m.cell / 8));
      gl.uniform3fv(U.uEl, o.el); gl.uniform3fv(U.uAmb, o.amb); gl.uniform3fv(U.uKey, o.key); gl.uniform4fv(U.uKeyDir, o.dir); gl.uniform4f(U.uFx, o.flash || 0, o.reveal == null ? 1 : o.reveal, o.dissolve || 0, 0); gl.uniform4f(U.uFx2, o.tintAmt || 0, o.additive || 0, o.sheen || 0, o.noGround || 0); gl.uniform3fv(U.uTintTo, o.tint || o.el); gl.uniform1f(U.uTime, A.T); gl.uniform1f(U.uAlpha, o.alpha == null ? 1 : o.alpha); gl.uniform1f(U.uFlip, o.flip ? -1 : 1);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform1i(U.uTex, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, blinkT); gl.uniform1i(U.uBlinkTex, 1); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, nz); gl.uniform1i(U.uNoise, 2);
      gl.drawElements(gl.TRIANGLES, GX * GY * 6, gl.UNSIGNED_SHORT, 0); gl.bindVertexArray(null);
    };
  }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; }
  return { DATA: DATA, W: W, H: H, FOOT: FOOT, Actor: Actor, Renderer: Renderer, compile: compile, uniforms: uniforms, texture: texture, noise: noise, rgb: rgb, ease: ease, out: out, env: env };
})();
