'use strict';
/* HET LIED: "Steek de lichtjes AAn". Zolang de mp3 er niet is, speelt een tijdelijke beat (120 BPM) met dezelfde opbouw. */
const LIED='assets/steek-de-lichtjes-aan.mp3';
// Suno zong couplet 4 en 5 twee keer. De show springt van het eerste naar het tweede tijdstip (seconden in de mp3). null = niet knippen.
const KNIP=[114.93,147.858];
const BPM=120;
// Begin van een deel in seconden. Alleen nodig voor delen die eerder beginnen dan hun eerste regel; de rest volgt uit REGELS.
const DELEN={intro:0};
// Begin van elke regel in seconden (meetikken via ?tik achter het adres). Leeg = verdeeld over de lengte van het lied.
const REGELS=[1.76, 4.67, 10.1, 13.97, 18, 21.89, 28.08, 31.7, 35.66, 39.72, 46.24, 50.77, 54.02, 57.84, 63.14, 66.75, 70.7, 74.44, 78.44, 83.03, 86.36, 89.96, 93.99, 97.27, 101.49, 105.68, 109.59, 113.3, 116.9, 120.9, 127.51, 131.56, 135.26, 138.95, 144.47, 148, 151.93, 155.7, 161.43, 163.22, 165.05, 167.08, 169.46, 170.77, 175.2, 176.14, 177.06, 178.05, 179.0, 179.8, 183.23, 187.06, 191.02, 194.78, 199.67, 204.33, 211.45];
// Solo's binnen een deel: [begin, eind, robot].
const SOLOS=[];
// plan (optioneel): camera per regel, als [regelnummer in dit deel, seconden na het begin van die regel, camera].
// who: A = AAdje, S = sAArah, B = samen, N = AArno (verteller), P = publiek
const REFREIN=[[0,'B','Steek de lichtjes AAn, steek de lichtjes AAn!'],[2,'B','ICT en Design, kijk waar we nu staan'],[4,'B','Het ging niet steeds vanzelf, maar we hebben het gedaan'],[6,'B','Collega\'s van Ter AA, steek de lichtjes AAn!']];
const SONG=[
 {id:'intro',bars:6,power:0,energy:.2,bands:'twinkle',cut:3,shots:['flyin','close:aarno'],lines:[[2,'N','Dag collega\'s. Kom erbij.'],[4,'N','Het was me het jaartje wel.']]},
 {id:'vers1',bars:8,power:0,energy:.25,bands:'twinkle',cut:2,shots:['close:aadje','boom','stand','close:aadje'],lines:[[0,'A','De gangen zijn stil, het laatste scherm gaat uit'],[2,'A','Een lampje in de kerstboom, wat sneeuw tegen de ruit'],[4,'A','We schuiven bij elkaar, de koffie staat al klaar'],[6,'A','En kijken nog één keer terug op dit bijzondere jaar']]},
 {id:'vers2',bars:8,power:.1,energy:.45,bands:'samen',cut:2,shots:['close:aadje'],plan:[[0,0,'close:aadje'],[1,0,'close:saarah'],[2,0,'close:aadje'],[2,2.1,'wide'],[3,0,'close:aadje'],[3,3.2,'schermen']],lines:[[0,'A','Het ICT College, vol kabels, code en licht'],[2,'S','En Design met al haar kleuren, elk beeld een vergezicht'],[4,'A','Twee werelden, twee teams, ze gingen hand in hand'],[6,'A','Nu het ICT en Design College, met hart en met verstand']]},
 {id:'refrein1',bars:8,power:.4,energy:.85,bands:'rings',cut:1,shots:['boom','wide','duo','back','kerst','crowdlow','close:haarald','top'],lines:REFREIN},
 {id:'vers3',bars:8,power:.15,energy:.5,bands:'stage',cut:1,shots:['close:saarah','wide','close:aadrie','crane','close:saarah','schermen','crowdlow','schermen'],lines:[[0,'S','Een interim aan het roer toen januari begon'],[2,'S','Die hield ons schip op koers, door regen en door zon'],[4,'S','En toen kwam één december, het mooiste sintcadeau'],[6,'S','Een nieuwe onderwijsmanager, welkom in de show!']]},
 {id:'pre1',bars:4,power:.1,energy:.6,bands:'rings',cut:2,shots:['runway','duo'],lines:[[0,'B','AI klopte aan en liep meteen naar binnen'],[2,'B','Soms dacht je: waar moeten we in vredesnaam beginnen?']]},
 {id:'vertel',bars:4,power:.1,energy:.4,bands:'twinkle',cut:2,shots:['close:aarno','wide'],lines:[[0,'N','Maar er was ook veel te lachen, en er was ook veel te zien'],[2,'N','Een robot die kan dansen, had jij dat voorzien?']]},
 {id:'vers4',bars:8,power:.25,energy:.7,bands:'stage',cut:1,shots:['close:aadje','crowdlow','close:kaarel','arc','close:paablo','wide','close:aadje','drone'],lines:[[0,'A','Want AAdje zwaait en danst en zegt je vrolijk goeiendag'],[2,'A','En alle robots om hem heen, die zorgen voor een lach'],[4,'A','Een les wordt soms een game, je klikt en je doet mee'],[6,'A','Techniek is het gereedschap, maar wij zijn het idee']]},
 {id:'vers5',bars:8,power:.25,energy:.7,bands:'samen',cut:1,shots:['close:saarah','schermen','wide','crowdlow','close:saarah','schermen','wide','back'],lines:[[0,'S','Vijftien november, de deuren gingen open'],[2,'S','Nieuwsgierige gezichten kwamen binnenlopen'],[4,'S','ICT naast Design, één team in elk lokaal'],[6,'S','Twee werelden vertelden daar samen één verhaal']]},
 {id:'refrein2',bars:8,power:.65,energy:1,bands:'wave',cut:1,shots:['kerst','duo','crowdlow','boom','back','wide','close:saartje','drone'],lines:REFREIN},
 {id:'brug',bars:8,power:0,energy:.12,bands:'phones',cut:2,shots:['close:saarah','boom','sea','close:saarah'],lines:[[0,'S','En was het soms te veel, en was de dag te lang'],[2,'S','Dan stond er een collega naast je op de gang'],[4,'S','Dat zie je in geen rooster, dat staat in geen systeem'],[6,'S','Maar hier bij ons op school sta je er nooit alleen']]},
 {id:'boodschap',bars:12,power:0,energy:.1,bands:'phones',cut:3,shots:['close:aarno','schermen','close:aarno','schermen'],lines:[[0,'N','En dan nu...'],[2,'N','Vertraag (vertraag)'],[4,'N','Geef aandacht (geef aandacht)'],[6,'N','Wees dankbaar (wees dankbaar)'],[8,'N','Geniet (geniet)'],[10,'N','Fijne feestdagen allemaal']]},
 {id:'aftellen',bars:3,power:0,energy:.7,bands:'count',cut:3,shots:['countdown'],lines:[[0,'P','Vijf!'],[.5,'P','Vier!'],[1,'P','Drie!'],[1.5,'P','Twee!'],[2,'P','Eén!']]},
 {id:'nieuwjaar',bars:3,power:.8,energy:1,bands:'wave',cut:3,shots:['kerst'],lines:[[0,'P','Gelukkig nieuwjaar!']]},
 {id:'slot',bars:8,power:.8,energy:1,bands:'wave',cut:1,shots:['wide','boom','duo','back','kerst','crowdlow','duo','wide'],lines:[[0,'B','Steek de lichtjes AAn, steek de lichtjes AAn!'],[2,'B','Een gloednieuw jaar begint, we komen eraan!'],[4,'B','Als ICT en Design gaan we ertegenaan'],[6,'B','Collega\'s van Ter AA, steek de lichtjes AAn!']]},
 {id:'outro',bars:10,power:.6,energy:.8,bands:'wave',cut:2.65,shots:['duo','boom','close:aarno','flyout'],lines:[[0,'B','Fijne kerst voor iedereen, en een heel gelukkig jaar'],[2,'B','Op gezondheid, op geluk, en vooral op elkaar!'],[6,'N','En nu... vakantie. Oehoe!']]}
];
let bar=0;for(const s of SONG){s.start=bar;bar+=s.bars}
const BARS=bar;
