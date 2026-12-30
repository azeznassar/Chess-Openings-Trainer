// The opening book. Each line is "SAN|coaching note", one move per row.
// `at: n` starts a variation from the first n half-moves of the opening's first line.
// `setup` lists from-to moves for system openings, used to advise the player when the bot leaves the book.
const OPENINGS = [
{id:'london',name:'London System',side:'w',eco:'D02',level:'Easy',tag:'System',
 about:'A sturdy setup you can play against almost anything. The dark-squared bishop comes out to f4 before the pawns close behind it.',
 ideas:['Build the pawn triangle c3, d4, e3','Bishop to f4 before e3, or it gets shut in','Knight to e5, then attack on the kingside'],
 setup:'d2d4 c1f4 e2e3 c2c3 g1f3 b1d2 f1d3 f4g3 e1g1 h2h3',
 lines:[
 {n:'Main line',m:`d4|Take the centre and open the diagonal for your c1 bishop.
d5|Black claims an equal share of the centre.
Bf4|The London move. Get the bishop outside the pawn chain before you play e3.
Nf6|
e3|Support d4 and open the way for the other bishop.
c5|Black hits d4 straight away.
c3|Complete the triangle. If Black takes on d4, you recapture with a pawn.
Nc6|
Nd2|Developing this knight first keeps an eye on e4 and leaves f3 free for the other one.
e6|
Ngf3|Both knights now watch e5, your key outpost.
Bd6|Black offers to trade your best bishop.
Bg3|Step back. If Black takes on g3, you recapture with the h-pawn and open the h-file.
O-O|
Bd3|Aim at h7. This is the bishop that powers your kingside attack.
b6|
Ne5|The London knight lands. Follow up with f4 and Qf3 for a real attack.`},
 {n:'Early queen to b6',at:7,m:`Qb6|Black attacks b2, the weak spot left by your bishop.
Qb3|Meet the queen head on. This defends b2 and offers a trade.
Nc6|
Nf3|Keep developing. A queen trade on b3 opens your a-file.
c4|Black gains space and hits your queen.
Qxb6|Trade at once. Dropping back to c2 runs into ...Bf5, when taking the bishop loses b2.
axb6|
Na3|The knight heads for b5, where it eyes the hole on c7.`},
 {n:'Against the King’s Indian setup',m:`d4|Start the same way whatever Black does.
Nf6|
Bf4|Bishop out first, as always.
g6|Black plans to fianchetto and hit the centre later.
e3|Keep the solid pawn chain.
Bg7|
Nf3|Cover e5 so Black has to work for that break.
O-O|
Be2|Against g6 the bishop has no target on h7, so e2 is the calmer square.
d6|
h3|Make a retreat on h2 so ...Nh5 never wins your bishop.
Nbd7|
O-O|King safe, position solid. Look to expand with c4.`}]},

{id:'cow',name:'The Cow',side:'w',eco:'A00',level:'Easy',tag:'System',
 about:'A cheerful modern system made popular by streamer Anna Cramling. The knights graze on b3 and g3 behind a low pawn fence. It gives up space, but it is easy to learn and opponents rarely know it.',
 ideas:['Pawns only to d3 and e3','Knights travel b1–d2–b3 and g1–e2–g3','Stop rook-pawn raids with a4 or h4','Castle, then break with c4, d4 or f4'],
 setup:'d2d3 e2e3 b1d2 g1e2 d2b3 e2g3 f1e2 e1g1 c1d2',
 lines:[
 {n:'The full herd',m:`d3|The first fence post. You are happy to let Black have the centre for now.
e5|
e3|The second post. These two pawns keep enemy pieces off c4, d4, e4 and f4.
d5|
Nd2|Knight one starts its walk. It is only passing through d2.
Nf6|
Ne2|Knight two does the same through e2.
Nc6|
Nb3|First cow in the field. From b3 it eyes c5 and d4.
Be7|
Ng3|Second cow in the field. Both knights are home, so the shape is complete.
O-O|
Be2|Develop the bishop to the square the knight just left.
Be6|
O-O|King safe. Now look for c4 or d4 to challenge the centre.`},
 {n:'Stopping the h-pawn raid',at:9,m:`h5|Black gets ready to chase your knight if it lands on g3.
h4|Answer at once. With the h-pawn blocked, it can never kick a knight on g3.
Bg4|
f3|Kick the bishop before it settles.
Be6|
d4|Do not rush Ng3 here: ...Be7 would pile up on h4. Take some centre first and let the knight choose g3 or f4 later.`},
 {n:'Stopping the a-pawn raid',at:9,m:`a5|Black wants ...a4 to push your b3 knight away.
a4|Fix the a-pawn and the knight keeps its field.
Be7|
Ng3|Finish the setup as normal.
O-O|
Be2|Then castle. The plan does not change.`}]},

{id:'italian',name:'Italian Game',side:'w',eco:'C50',level:'Easy',tag:'Open game',
 about:'One of the oldest openings on record and still played by world champions. Quick development with the bishop aimed at f7.',
 ideas:['Point the bishop at f7, Black’s weakest square','Prepare d4 with c3','Castle early and keep the initiative'],
 lines:[
 {n:'Giuoco Pianissimo',m:`e4|Take the centre and free your bishop and queen.
e5|
Nf3|Develop with a threat: the e5 pawn hangs.
Nc6|
Bc4|The Italian bishop looks straight at f7.
Bc5|
c3|Prepare a later d4 and give the bishop a retreat on c2.
Nf6|
d3|The quiet modern way. Defend e4 and build slowly.
d6|
O-O|King safe before anything opens up.
O-O|
Re1|Back up e4 so the knight tour Nbd2–f1–g3 works.
a6|
a4|Gain queenside space and stop ...b5.
Ba7|
h3|Keep the bishop or knight out of g4.`},
 {n:'Classical centre with d4',at:8,m:`d4|Strike now and build a full pawn centre with tempo.
exd4|
cxd4|You have two centre pawns side by side, and the bishop must move.
Bb4+|
Bd2|Block and offer the trade.
Bxd2+|
Nbxd2|Recapture while developing. The other knight stays on f3.
d5|Black must break the centre at once.
exd5|Open the e-file.
Nxd5|
Qb3|Hit the d5 knight and b7 together.`},
 {n:'Evans Gambit',at:6,m:`b4|The Evans Gambit. Give a wing pawn to win time.
Bxb4|
c3|Hit the bishop again and prepare d4.
Ba5|
d4|This is what the pawn bought: a huge centre.
d6|
Qb3|Queen and bishop both aim at f7.
Qd7|
dxe5|Open lines while Black is still untangling.`},
 {n:'Two Knights: Fried Liver Attack',at:5,m:`Nf6|The Two Knights Defence leaves f7 thin.
Ng5|Two attackers on f7. Black cannot simply castle or defend.
d5|Blocking the bishop is the best reply.
exd5|Take the pawn.
Nxd5|A natural mistake. Black should play ...Na5 here.
Nxf7|The Fried Liver. Sacrifice the knight to drag the king out.
Kxf7|
Qf3+|Check the king and hit d5 at the same time.
Ke6|The king must come forward to hold the knight.
Nc3|Pile on the pinned d5 knight. Black’s king is in deep trouble.`},
 {n:'Two Knights: 5...Na5',at:5,m:`Nf6|
Ng5|Go for f7.
d5|
exd5|Take the pawn.
Na5|The correct defence, chasing your bishop.
Bb5+|Check first, so Black has to loosen the queenside.
c6|
dxc6|Win a pawn.
bxc6|
Be2|Retreat to a safe, useful square.
h6|
Nf3|The knight goes home. You are a pawn up, and Black has activity.
e4|
Ne5|Jump to e5 and stay annoying.`}]},

{id:'ruy-lopez',name:'Ruy Lopez',side:'w',eco:'C60',level:'Medium',tag:'Open game',
 about:'Also called the Spanish. White pressures the knight that guards e5 and plays for a long squeeze.',
 ideas:['Pressure the c6 knight to undermine e5','Build with c3 and d4','Keep the light-squared bishop for the attack'],
 lines:[
 {n:'Closed Spanish',m:`e4|Claim the centre.
e5|
Nf3|Attack e5.
Nc6|
Bb5|The Spanish move. Lean on the defender of e5.
a6|Black asks the question.
Ba4|Keep the tension. Winning the pawn with Bxc6 and Nxe5 does not work here because of ...Qd4.
Nf6|
O-O|Leave e4 for a moment. You win it back easily if Black takes.
Be7|
Re1|Now e4 is really defended, so e5 is under threat.
b5|
Bb3|The bishop lands on its best diagonal.
d6|
c3|Make a home on c2 and prepare d4.
O-O|
h3|Stop ...Bg4 before you push d4. This is the main crossroads of the Closed Spanish.`},
 {n:'Berlin Defence',at:5,m:`Nf6|The Berlin, famous for being hard to crack.
O-O|Castle and let Black take.
Nxe4|
d4|Open the centre while the black king is still there.
Nd6|
Bxc6|Trade before the bishop is lost.
dxc6|
dxe5|Kick the knight again.
Nf5|
Qxd8+|Black loses the right to castle.
Kxd8|
Nc3|Your kingside pawn majority is the long-term trump.`},
 {n:'Exchange Variation',at:6,m:`Bxc6|Double Black’s pawns and head for a better endgame.
dxc6|
O-O|Bobby Fischer’s choice. Now e5 really hangs.
f6|
d4|Open the position before Black’s bishops wake up.
exd4|
Nxd4|Take with the knight.
c5|
Nb3|Step away and invite the queen trade.
Qxd1|
Rxd1|Your four-against-three kingside majority can make a passed pawn. Black’s cannot easily.`}]},

{id:'scotch',name:'Scotch Game',side:'w',eco:'C45',level:'Easy',tag:'Open game',
 about:'Open the centre on move three. Clear plans and less theory than the Ruy Lopez.',
 ideas:['Open the centre early','Active pieces matter more than pawns','Use e5 to push the f6 knight around'],
 lines:[
 {n:'Mieses Variation',m:`e4|Claim the centre.
e5|
Nf3|Attack e5.
Nc6|
d4|The Scotch. Break the centre open now.
exd4|
Nxd4|A strong central knight.
Nf6|
Nxc6|Trade so that e5 comes with force.
bxc6|
e5|Chase the knight.
Qe7|Black pins the pawn to your king.
Qe2|Defend e5 and unpin.
Nd5|
c4|Push the knight once more. The position is sharp but you have space.`},
 {n:'Classical 4...Bc5',at:7,m:`Bc5|Black hits the d4 knight.
Be3|Defend it, with a hidden threat of Nxc6.
Qf6|
c3|Make d4 rock solid.
Nge7|
Bc4|Develop toward f7 and get ready to castle.`},
 {n:'Scotch Gambit',at:6,m:`Bc4|Leave the pawn and develop instead.
Nf6|
e5|Hit the knight right away.
d5|Black counters in the centre.
Bb5|Pin the c6 knight.
Ne4|
Nxd4|Win the pawn back with double pressure on c6.
Bd7|
Bxc6|Take the knight.
bxc6|
O-O|Castle, then challenge the e4 knight with f3.`}]},

{id:'vienna',name:'Vienna Game',side:'w',eco:'C25',level:'Easy',tag:'Open game',
 about:'A King’s Gambit in disguise. The knight on c3 protects e4 first, then f4 comes with extra force.',
 ideas:['Protect e4, then push f4','Open the f-file for your rook','Punish players who grab on f4'],
 lines:[
 {n:'Vienna Gambit',m:`e4|Claim the centre.
e5|
Nc3|Protect e4 before you attack.
Nf6|
f4|The Vienna Gambit. You attack e5 and open the f-file.
d5|The best answer, hitting back in the centre.
fxe5|Take, and the f6 knight has to jump.
Nxe4|
Nf3|Stop ...Qh4+ and develop.
Be7|
d4|Take space. The en passant capture only helps you develop.
O-O|
Bd3|Challenge the e4 knight and point at h7.`},
 {n:'Vienna Gambit accepted',at:5,m:`exf4|A common mistake.
e5|The f6 knight has no good square.
Ng8|It has to go all the way home.
Nf3|Stop ...Qh4+ and get ready for d4.
d6|
d4|Full centre and a big lead in development.
dxe5|
Qe2|Pin the e5 pawn and win it back with a good game.`},
 {n:'Frankenstein–Dracula',at:4,m:`Bc4|Invite chaos.
Nxe4|
Qh5|Threaten mate on f7. Do not take the knight: ...d5 would fork.
Nd6|
Bb3|Keep the bishop and all of the threats.
Nc6|
Nb5|Attack the only defender of f7.
g6|
Qf3|Threaten mate again.
f5|
Qd5|And again.
Qe7|
Nxc7+|Fork the king and rook.
Kd8|
Nxa8|You are a rook up, and Black gets a wild attack in return.`}]},

{id:'kings-gambit',name:'King’s Gambit',side:'w',eco:'C30',level:'Hard',tag:'Gambit',
 about:'The romantic attacker’s opening. Give the f-pawn for the centre and an open file at f7.',
 ideas:['Take over the centre with d4','Use the f-file against f7','Play fast: the initiative is your compensation'],
 lines:[
 {n:'Kieseritzky Gambit',m:`e4|Claim the centre.
e5|
f4|The King’s Gambit. Pull the e5 pawn away.
exf4|
Nf3|Essential. It stops ...Qh4+.
g5|Black holds the extra pawn.
h4|Break the pawn chain before it sets.
g4|
Ne5|Jump forward. The knight eyes f7 and g4.
Nf6|
Bc4|Add another attacker to f7.
d5|
exd5|Take and keep the lines open.
Bd6|
d4|Support the knight and let your c1 bishop see f4.`},
 {n:'Modern Defence 3...d5',at:5,m:`d5|Black gives the pawn back for easy development.
exd5|Accept.
Nf6|
Bc4|Hold d5 and develop.
Nxd5|
O-O|King safe, rook on the f-file.
Be7|
Bxd5|Remove the knight that guards f4.
Qxd5|
Nc3|Develop with tempo on the queen.`},
 {n:'Declined 2...Bc5',at:3,m:`Bc5|Black declines and stops you castling. Taking on e5 now loses to ...Qh4+.
Nf3|Now e5 is really threatened.
d6|
Nc3|Develop.
Nf6|
Bc4|Aim at f7 again.
Nc6|
d3|Solid. Later Na4 can trade the annoying c5 bishop.`}]},

{id:'queens-gambit',name:'Queen’s Gambit',side:'w',eco:'D06',level:'Medium',tag:'Closed game',
 about:'The classic d4 opening. It is hardly a real gambit, because White nearly always gets the c4 pawn back.',
 ideas:['Pressure d5 with c4 and Nc3','Win the c4 pawn back with Bxc4','Use the c-file and a queenside minority attack'],
 lines:[
 {n:'Declined: Tartakower',m:`d4|Claim the centre.
d5|
c4|The Queen’s Gambit. Challenge d5 from the side.
e6|Declined. Solid, but the c8 bishop is shut in.
Nc3|Add pressure on d5.
Nf6|
Bg5|Pin the defender of d5.
Be7|
e3|Open the f1 bishop and hold the centre.
O-O|
Nf3|Natural development.
h6|
Bh4|Keep the pin tension.
b6|Black prepares to free the bad bishop via b7.
cxd5|Fix the centre before that bishop is comfortable.
Nxd5|
Bxe7|Trade.
Qxe7|
Nxd5|Trade again. Black’s d5 pawn is now a fixed target.
exd5|
Rc1|Take the c-file and look at c7.`},
 {n:'Accepted',at:3,m:`dxc4|Black takes. Do not worry, the pawn cannot be held.
Nf3|Stop ...e5 first.
Nf6|
e3|Now the bishop attacks c4.
e6|
Bxc4|Pawn regained with a fine bishop.
c5|
O-O|Castle before the centre opens.
a6|Black plans ...b5.
Bb3|Step back in advance so ...b5 gains no time.`},
 {n:'Exchange Variation',at:6,m:`cxd5|Fix the pawn structure.
exd5|
Bg5|Pin the knight.
c6|
e3|Support d4.
Be7|
Bd3|Take the best diagonal.
O-O|
Qc2|Battery toward h7.
Nbd7|
Nge2|Flexible: castle and play f3 and e4, or b4–b5, the minority attack.`}]},

{id:'catalan',name:'Catalan Opening',side:'w',eco:'E00',level:'Hard',tag:'Closed game',
 about:'A Queen’s Gambit with the king’s bishop on g2. A grandmaster favourite for long, quiet pressure.',
 ideas:['The g2 bishop rules the long diagonal','Let Black take c4 and win it back','Squeeze the queenside'],
 lines:[
 {n:'Open Catalan',m:`d4|Claim the centre.
Nf6|
c4|Take more space.
e6|
g3|Prepare the Catalan bishop.
d5|
Bg2|The star piece of the opening.
Be7|
Nf3|Control e5.
O-O|
O-O|King safe.
dxc4|
Qc2|Go after the c4 pawn.
a6|
Qxc4|Win it back.
b5|
Qc2|Step back and keep an eye on c7.
Bb7|
Bd2|A sly move: it plans Ba5 to tie Black to c7.`},
 {n:'Closed Catalan',at:11,m:`c6|Black keeps everything solid.
Qc2|Protect c4 and support e4.
Nbd7|
Nbd2|Add more force behind e4.
b6|
e4|The key break. You have more space and freer pieces.`}]},

{id:'english',name:'English Opening',side:'w',eco:'A10',level:'Medium',tag:'Flank',
 about:'Control d5 from the side and keep the centre flexible. Often a Sicilian with an extra move.',
 ideas:['Fight for d5 with c4, Nc3 and Bg2','Expand on the queenside with b4','Choose the centre structure later'],
 lines:[
 {n:'Reversed Sicilian',m:`c4|Control d5 without committing a centre pawn.
e5|
Nc3|More pressure on d5.
Nf6|
Nf3|Hit e5.
Nc6|
g3|Prepare the bishop that finishes the grip on d5.
d5|
cxd5|Trade a wing pawn for a centre pawn.
Nxd5|
Bg2|The long diagonal is yours.
Nb6|
O-O|King safe.
Be7|
d3|Solid. Follow with a3 and b4.`},
 {n:'Botvinnik System',m:`c4|Control d5.
c5|Symmetrical.
Nc3|More d5 control.
Nc6|
g3|Prepare the fianchetto.
g6|
Bg2|Long diagonal.
Bg7|
e4|The Botvinnik clamp. Together with c4 it locks down d5.
d6|
Nge2|Keep the f-pawn free to advance.
Nf6|
O-O|Castle.
O-O|
d3|Complete the setup. Plan f4, or a3 and b4.`}]},

{id:'kia',name:'King’s Indian Attack',side:'w',eco:'A07',level:'Easy',tag:'System',
 about:'A system built by habit: knight f3, bishop g2, castle, d3, e4. Fischer used it to win brilliant attacks.',
 ideas:['Same setup against nearly everything','Push e5, then attack the king','Swing pieces over with Nf1, h4 and Bf4'],
 setup:'g1f3 g2g3 f1g2 e1g1 d2d3 b1d2 e2e4 f1e1',
 lines:[
 {n:'Setup with 1.Nf3',m:`Nf3|Flexible. Hides your plans.
d5|
g3|Prepare the fianchetto.
Nf6|
Bg2|The bishop guards your future king.
c6|
O-O|Castle by move four.
Bg4|
d3|Prepare e4.
Nbd7|
Nbd2|Support e4 again.
e5|
e4|The whole point. Now you have a King’s Indian with an extra move.`},
 {n:'Against the French',m:`e4|Start in the centre.
e6|
d3|Side-step French theory.
d5|
Nd2|Stop the queen trade after ...dxe4.
Nf6|
Ngf3|Develop.
c5|
g3|Prepare the bishop.
Nc6|
Bg2|Long diagonal.
Be7|
O-O|King safe.
O-O|
Re1|Get behind the e-pawn.
b5|Black races on the queenside.
e5|You race on the kingside. This pawn cramps Black’s king.
Nd7|
Nf1|Head for h2 and g4 after h4. The attack is under way.`}]},

{id:'reti',name:'Réti Opening',side:'w',eco:'A09',level:'Medium',tag:'Flank',
 about:'Hypermodern chess. Let Black build a centre, then chip away at it from the sides.',
 ideas:['Attack d5 with c4','Both bishops can go to the long diagonals','Stay flexible until Black commits'],
 lines:[
 {n:'Double fianchetto',m:`Nf3|Control e5 and d4 without a pawn move.
d5|
c4|The Réti. Challenge d5 from the wing.
e6|
g3|Prepare the first fianchetto.
Nf6|
Bg2|Pressure on d5.
Be7|
O-O|Castle.
O-O|
b3|Protect c4 and prepare the second bishop.
c5|
Bb2|Two bishops now rake the centre from a distance.`},
 {n:'Advance 2...d4',at:3,m:`d4|Black grabs space.
e3|Undermine the advanced pawn immediately.
Nc6|
exd4|Take.
Nxd4|
Nxd4|Trade and drag the queen out.
Qxd4|
Nc3|Develop. d3 and Be3 will gain time on the queen.`}]},

{id:'smith-morra',name:'Smith–Morra Gambit',side:'w',eco:'B21',level:'Medium',tag:'Gambit',
 about:'A pawn for fast development against the Sicilian. Great fun if you like open lines.',
 ideas:['Rooks to the open c- and d-files','Bishop to c4, queen to e2','Attack before Black castles'],
 lines:[
 {n:'Accepted',m:`e4|Claim the centre.
c5|The Sicilian.
d4|Open it up at once.
cxd4|
c3|Offer the pawn.
dxc3|
Nxc3|A pawn down, but you are already developed.
Nc6|
Nf3|Another piece out.
d6|
Bc4|Aim at f7 and e6.
e6|
O-O|Castle fast.
Nf6|
Qe2|Clear d1 for the rook.
Be7|
Rd1|The rook stares at the queen. Next come Be3 or Bf4 and Rac1.`},
 {n:'Declined 3...Nf6',at:5,m:`Nf6|Black attacks e4 instead.
e5|Push and gain space.
Nd5|
Nf3|No rush to take back.
Nc6|
cxd4|Now you have a proper pawn centre.
d6|
Bc4|Hit the knight and develop.`}]},

{id:'danish',name:'Danish Gambit',side:'w',eco:'C21',level:'Medium',tag:'Gambit',
 about:'Give two pawns for two raking bishops. Outrageous at club level, though a careful opponent can equalise.',
 ideas:['Bishops on b2 and c4 cut the board open','Target f7 and g7','Know the 5...d5 defence'],
 lines:[
 {n:'Accepted, with 5...d5',m:`e4|Claim the centre.
e5|
d4|Open it.
exd4|
c3|Offer a second pawn.
dxc3|
Bc4|And a third.
cxb2|
Bxb2|Two bishops aimed at the black king.
d5|The best defence, returning material.
Bxd5|Take with the bishop.
Nf6|
Bxf7+|A neat shot that wins the queen for a moment.
Kxf7|
Qxd8|Take it.
Bb4+|Black wins it back with a discovered attack.
Qd2|Give the queen back.
Bxd2+|
Nxd2|Material is level and the queens are off. Play on your centre majority.`},
 {n:'Declined 3...d5',at:5,m:`d5|The cautious reply.
exd5|Take.
Qxd5|
cxd4|Isolated pawn, free development.
Nc6|
Nf3|Protect d4.
Bg4|
Be2|Break the pin before it hurts.
Bb4+|
Nc3|Block and develop. The black queen will soon have to move.`}]},

{id:'four-knights',name:'Four Knights Game',side:'w',eco:'C47',level:'Easy',tag:'Open game',
 about:'All four knights come out by move three. Symmetrical and sound, with one wild option.',
 ideas:['Develop naturally','Pin with Bb5 and Bg5','Keep the symmetry until you can break it'],
 lines:[
 {n:'Spanish Four Knights',m:`e4|Claim the centre.
e5|
Nf3|Attack e5.
Nc6|
Nc3|Protect e4.
Nf6|
Bb5|Pressure the c6 knight.
Bb4|Black copies you.
O-O|Castle.
O-O|
d3|Support e4.
d6|
Bg5|Now the pin threatens Nd5.
Bxc3|
bxc3|Recapture. You get the bishop pair and the b-file.`},
 {n:'Halloween Gambit',at:6,m:`Nxe5|The Halloween Gambit: a whole knight for the centre. Unsound against best play, terrifying in blitz.
Nxe5|
d4|Chase the first knight.
Ng6|
e5|Chase the second.
Ng8|
Bc4|You are a piece down with a huge centre. Attack f7 quickly.`}]},

{id:'bird',name:'Bird’s Opening',side:'w',eco:'A02',level:'Medium',tag:'Flank',
 about:'A Dutch Defence with an extra move. The f-pawn grabs e5 and points at the kingside.',
 ideas:['Control e5 with the f-pawn and knight','Castle quickly, since f4 loosens your king','Queen to e1–h4 for an attack'],
 lines:[
 {n:'Main line',m:`f4|Take control of e5.
d5|
Nf3|Add a second guard to e5.
g6|
e3|Open the bishop.
Bg7|
Be2|Modest, but it lets you castle quickly.
Nf6|
O-O|King safe.
O-O|
d3|Prepare Qe1 and e4.
c5|
Qe1|Head for h4 and support e4.`},
 {n:'From’s Gambit',at:1,m:`e5|Black gambits a pawn to attack your king.
fxe5|Accept.
d6|
exd6|Take again.
Bxd6|Now ...Qh4+ is a real mate threat.
Nf3|Cover h4 at once.
g5|
d4|Take the centre and let the bishop see g5.
g4|
Ne5|Offer the pawn back for activity.
Bxe5|
dxe5|Recapture.
Qxd1+|
Kxd1|Queens are off and the danger is over. You have the bishop pair.`}]},

// ---------------------------------------------------------------- Black
{id:'sicilian',name:'Sicilian Defence',side:'b',eco:'B20',level:'Hard',tag:'Against 1.e4',
 about:'The most popular fighting reply to 1.e4. You trade a wing pawn for a centre pawn and play for a win.',
 ideas:['Use the half-open c-file','Trade the c-pawn for White’s d-pawn','Counterattack on the queenside'],
 lines:[
 {n:'Najdorf',m:`e4|
c5|Fight for d4 from the side.
Nf3|
d6|Control e5 and prepare ...Nf6.
d4|
cxd4|A wing pawn for a centre pawn. You now have two centre pawns to one.
Nxd4|
Nf6|Attack e4 so White has to block the c-pawn.
Nc3|
a6|The Najdorf. Keep everything off b5 and prepare ...b5.
Be3|
e5|Hit the knight and claim the centre.
Nb3|
Be6|Guard d5, the square you just weakened.
f3|
Be7|Develop and get ready to castle.
Qd2|
O-O|Castle, then race with ...b5 on the queenside.`},
 {n:'Dragon',at:9,m:`g6|The Dragon. The bishop will breathe fire down the long diagonal.
Be3|
Bg7|There it is.
f3|White prepares the Yugoslav Attack.
O-O|Castle. Yes, White will attack here too.
Qd2|
Nc6|Pressure d4.
Bc4|
Bd7|Connect and clear c8.
O-O-O|
Rc8|Take the c-file. The race is on.`},
 {n:'Sveshnikov',at:3,m:`Nc6|Develop and watch d4.
d4|
cxd4|Trade.
Nxd4|
Nf6|Hit e4.
Nc3|
e5|The Sveshnikov. Kick the knight and accept a hole on d5.
Ndb5|
d6|Stop Nd6+.
Bg5|
a6|Send the knight to the edge.
Na3|
b5|Threaten to fork with ...b4. Activity makes up for the d5 hole.`},
 {n:'Alapin 2.c3',at:2,m:`c3|White wants d4 with a pawn recapture.
Nf6|The c3 square is blocked, so attack e4 now.
e5|
Nd5|A stable square, as no knight can come to c3.
d4|
cxd4|Trade.
Nf3|
Nc6|Develop first.
cxd4|
d6|Chip at the e5 pawn.`}]},

{id:'french',name:'French Defence',side:'b',eco:'C00',level:'Medium',tag:'Against 1.e4',
 about:'Solid and counter-punching. Let White take space, then attack the pawn chain at its base.',
 ideas:['Attack d4 with ...c5 and ...Qb6','Break with ...f6 later','Solve the c8 bishop'],
 lines:[
 {n:'Advance Variation',m:`e4|
e6|Prepare ...d5.
d4|
d5|Challenge the centre.
e5|White takes space.
c5|Always hit the base of the chain, d4.
c3|
Nc6|More pressure on d4.
Nf3|
Qb6|A third attacker, and b2 is loose too.
a3|
Nh6|Head for f5 to hit d4 again.
b4|
cxd4|Release the tension at the right time.
cxd4|
Nf5|All eyes on d4.`},
 {n:'Winawer',at:4,m:`Nc3|
Bb4|Pin the knight and threaten e4.
e5|
c5|Hit d4.
a3|
Bxc3+|Give the bishop to wreck White’s pawns.
bxc3|
Ne7|Flexible, and ready for ...Nbc6.
Qg4|White goes for g7.
O-O|Castle and defend calmly.
Bd3|
Nbc6|Develop. Look for ...f5 to block the attack.`},
 {n:'Tarrasch',at:4,m:`Nd2|White avoids the pin.
Nf6|Provoke e5.
e5|
Nfd7|Regroup.
Bd3|
c5|Same recipe: attack d4.
c3|
Nc6|More pressure.
Ne2|
cxd4|Trade.
cxd4|
f6|Now hit the front of the chain as well.`},
 {n:'Exchange',at:4,m:`exd5|White simplifies.
exd5|Your c8 bishop is free now.
Nf3|
Nf6|Develop.
Bd3|
Bd6|Mirror.
O-O|
O-O|Fully equal. Fight for the e-file.`}]},

{id:'caro-kann',name:'Caro–Kann Defence',side:'b',eco:'B10',level:'Easy',tag:'Against 1.e4',
 about:'Like the French, but your light-squared bishop gets out. Very solid and hard to attack.',
 ideas:['Get the c8 bishop out before ...e6','Keep a healthy pawn structure','Strike with ...c5 when ready'],
 lines:[
 {n:'Classical',m:`e4|
c6|Prepare ...d5 with a pawn behind it.
d4|
d5|Challenge e4.
Nc3|
dxe4|Trade in the centre.
Nxe4|
Bf5|Bishop out with tempo on the knight.
Ng3|
Bg6|Step back.
h4|White threatens to trap the bishop with h5.
h6|Make a hole on h7.
Nf3|
Nd7|Stop Ne5.
h5|
Bh7|Safe.
Bd3|
Bxd3|Trade off White’s attacking bishop.
Qxd3|
e6|Solid as a rock.`},
 {n:'Advance Variation',at:4,m:`e5|
Bf5|This is the difference from the French: your bishop is free.
Nf3|
e6|Now close the door behind it.
Be2|
c5|Hit d4.
Be3|
cxd4|Trade.
Nxd4|
Ne7|Protect f5 and prepare ...Nbc6.`},
 {n:'Exchange',at:4,m:`exd5|
cxd5|Recapture toward the centre.
Bd3|White stops ...Bf5.
Nc6|Develop.
c3|
Nf6|Develop.
Bf4|
Bg4|Out before ...e6 again.
Qb3|White hits b7.
Qd7|Defend it calmly.`}]},

{id:'scandinavian',name:'Scandinavian Defence',side:'b',eco:'B01',level:'Easy',tag:'Against 1.e4',
 about:'Challenge e4 on move one. You choose the structure, so there is little to memorise.',
 ideas:['Same setup every game','Pawns to c6 and e6','Give the queen a retreat on c7 or d8'],
 lines:[
 {n:'Main line 3...Qa5',m:`e4|
d5|Hit e4 immediately.
exd5|
Qxd5|Take back.
Nc3|
Qa5|Safe from attack and still active.
d4|
Nf6|Develop.
Nf3|
Bf5|Bishop out before ...e6.
Bc4|
e6|Close the shell.
Bd2|White lines up a discovery on your queen.
c6|Give the queen an escape route.`},
 {n:'Modern 2...Nf6',at:3,m:`Nf6|Win the pawn back with a knight instead.
d4|
Nxd5|There it is.
Nf3|
g6|Fianchetto to pressure d4.
c4|
Nb6|Step back and eye c4.
Nc3|
Bg7|Long-range pressure on White’s centre.`}]},

{id:'petrov',name:'Petrov Defence',side:'b',eco:'C42',level:'Medium',tag:'Against 1.e4',
 about:'Answer an attack with an attack. Very solid, but it hides the trap-filled Stafford Gambit.',
 ideas:['Counterattack e4 instead of defending e5','Kick the knight with ...d6 before taking','Equal structure, easy development'],
 lines:[
 {n:'Classical',m:`e4|
e5|Take your share.
Nf3|
Nf6|Do not defend. Attack e4.
Nxe5|
d6|Kick the knight first. Taking on e4 at once runs into Qe2.
Nf3|
Nxe4|Now it is safe.
d4|
d5|Support the knight.
Bd3|
Nc6|Develop and look at d4.
O-O|
Be7|Ready to castle, fully equal.`},
 {n:'Stafford Gambit trap',at:5,m:`Nc6|The Stafford Gambit. Objectively bad, loaded with traps.
Nxc6|
dxc6|Open lines for both bishops.
d3|
Bc5|Aim at f2.
Bg5|A natural pin, and a losing blunder.
Nxe4|Ignore the pin.
Bxd8|White grabs the queen.
Bxf2+|Check.
Ke2|The only move.
Bg4#|Checkmate, with the queen gone.`}]},

{id:'pirc',name:'Pirc Defence',side:'b',eco:'B07',level:'Medium',tag:'Against 1.e4',
 about:'Let White build a big centre, then attack it. Flexible, with a safe fianchettoed king.',
 ideas:['Fianchetto on g7','Strike with ...e5 or ...c5','Do not wait too long'],
 lines:[
 {n:'Austrian Attack',m:`e4|
d6|Control e5.
d4|
Nf6|Attack e4 and force Nc3.
Nc3|
g6|Prepare the bishop.
f4|The most aggressive try.
Bg7|Pressure d4.
Nf3|
O-O|King safe.
Bd3|
Na6|Support ...c5, the key break.
O-O|
c5|Strike at the centre.`},
 {n:'Classical',at:6,m:`Nf3|
Bg7|Develop.
Be2|
O-O|Castle.
O-O|
c6|Prepare ...b5 or ...d5, and give the queen c7.`}]},

{id:'alekhine',name:'Alekhine’s Defence',side:'b',eco:'B02',level:'Hard',tag:'Against 1.e4',
 about:'Tempt the pawns forward, then attack them. The knight dances and White has to prove the centre.',
 ideas:['Lure pawns to e5, d4 and c4','Undermine with ...d6','Pin with ...Bg4'],
 lines:[
 {n:'Modern Variation',m:`e4|
Nf6|Attack e4 on move one.
e5|
Nd5|Hop to the centre.
d4|
d6|Start chipping.
Nf3|
Bg4|Pin a defender of e5.
Be2|
e6|Support the knight.
O-O|
Be7|Ready to castle.`},
 {n:'Four Pawns Attack',at:6,m:`c4|
Nb6|Keep dodging.
f4|White takes everything.
dxe5|Open the centre.
fxe5|
Nc6|Hit d4.
Be3|
Bf5|Bishop out. White’s centre now needs constant defence.`}]},

{id:'philidor',name:'Philidor Defence',side:'b',eco:'C41',level:'Easy',tag:'Against 1.e4',
 about:'A compact answer to 1.e4 e5, named after the 18th-century master who said pawns are the soul of chess.',
 ideas:['Stay compact','Pressure e4 with ...Re8','Break with ...d5 when possible'],
 lines:[
 {n:'Exchange line',m:`e4|
e5|Take your share.
Nf3|
d6|Protect e5 with a pawn.
d4|
exd4|Release the tension.
Nxd4|
Nf6|Attack e4.
Nc3|
Be7|Develop simply.
Bf4|
O-O|King safe.
Qd2|
Re8|Get on the e-file.
O-O-O|
Bf8|Uncover the rook. e4 is now a target.`}]},

{id:'cow-black',name:'The Cow (Black)',side:'b',eco:'A40',level:'Easy',tag:'System',
 about:'The same grazing knights with the black pieces: pawns on d6 and e6, knights on b6 and g6. It is cramped, so play it for fun and surprise value.',
 ideas:['Pawns only to d6 and e6','Knights travel d7–b6 and e7–g6','Answer h4 with ...h5 and a4 with ...a5','Castle, then hit back with ...c5 or ...d5'],
 setup:'d7d6 e7e6 b8d7 g8e7 d7b6 e7g6 f8e7 e8g8 c8d7',
 lines:[
 {n:'The full herd',m:`e4|
d6|First fence post.
d4|
e6|Second fence post.
Nf3|
Nd7|Knight one starts walking.
Nc3|
Ne7|Knight two follows.
Bd3|
Nb6|First cow in the field.
O-O|
Ng6|Second cow in the field.
Be3|
Be7|Fill the gap with the bishop.
Qd2|
O-O|King safe. Look for ...c5 or ...e5 next.`},
 {n:'Stopping the h-pawn raid',at:10,m:`h4|White wants to chase your knight before it settles.
h5|Block it. Now g6 will be safe.
Be3|
Ng6|And the second cow arrives, eyeing h4.`}]},

{id:'kings-indian',name:'King’s Indian Defence',side:'b',eco:'E60',level:'Hard',tag:'Against 1.d4',
 about:'Give White the centre, lock it, then throw everything at the king. Loved by Fischer and Kasparov.',
 ideas:['Fianchetto and castle quickly','Lock the centre with ...e5','Storm with ...f5–f4 and ...g5'],
 lines:[
 {n:'Mar del Plata',m:`d4|
Nf6|Stop e4 for now.
c4|
g6|Prepare the bishop.
Nc3|
Bg7|Long diagonal.
e4|
d6|Stop e5.
Nf3|
O-O|King safe.
Be2|
e5|The key strike.
O-O|
Nc6|Force White to decide.
d5|
Ne7|Head to the kingside.
Ne1|
Nd7|Clear the way for the f-pawn.
Nd3|
f5|Launch the attack. White races on the queenside.`},
 {n:'Sämisch',at:8,m:`f3|
O-O|Castle anyway.
Be3|
c5|A strong pawn sacrifice.
dxc5|
dxc5|Take back and offer the queens.
Qxd8|
Rxd8|Your pieces wake up.
Bxc5|
Nc6|A pawn down, but the dark squares are all yours.`}]},

{id:'nimzo-indian',name:'Nimzo-Indian Defence',side:'b',eco:'E20',level:'Medium',tag:'Against 1.d4',
 about:'Pin the knight and fight for e4 with pieces. One of the most respected defences to 1.d4.',
 ideas:['Pin the c3 knight to control e4','Trade on c3 to damage White’s pawns','Hit the centre with ...c5 and ...d5'],
 lines:[
 {n:'Rubinstein 4.e3',m:`d4|
Nf6|Stop e4.
c4|
e6|Open the bishop.
Nc3|
Bb4|The Nimzo pin.
e3|
O-O|Castle first.
Bd3|
d5|Take the centre.
Nf3|
c5|Hit it from both sides.
O-O|
Nc6|Everything is developed and active.`},
 {n:'Classical 4.Qc2',at:6,m:`Qc2|White avoids doubled pawns.
O-O|Castle.
a3|
Bxc3+|Trade.
Qxc3|
d5|Use your lead in development.`}]},

{id:'queens-indian',name:'Queen’s Indian Defence',side:'b',eco:'E12',level:'Medium',tag:'Against 1.d4',
 about:'The Nimzo’s partner when White plays Nf3. Control e4 with a bishop on the long diagonal.',
 ideas:['Control e4 with ...b6 and a bishop','Harass c4 with ...Ba6','Finish with ...d5'],
 lines:[
 {n:'Main line 4.g3',m:`d4|
Nf6|Stop e4.
c4|
e6|Flexible.
Nf3|No knight on c3, so no Nimzo.
b6|Prepare the bishop.
g3|
Ba6|Hit c4 at once.
b3|
Bb4+|Disturb White’s setup.
Bd2|
Be7|Retreat. White’s bishop is now on a worse square.
Bg2|
c6|Prepare ...d5.
Bc3|
d5|Claim the centre.`}]},

{id:'grunfeld',name:'Grünfeld Defence',side:'b',eco:'D80',level:'Hard',tag:'Against 1.d4',
 about:'Hand White a giant pawn centre and then blow it up. Dynamic and very well tested.',
 ideas:['Trade on c3','Bombard d4 with ...c5, ...Bg7 and ...Nc6','Use the queenside majority later'],
 lines:[
 {n:'Exchange Variation',m:`d4|
Nf6|Stop e4.
c4|
g6|Prepare the bishop.
Nc3|
d5|The Grünfeld strike.
cxd5|
Nxd5|Take back.
e4|
Nxc3|Trade.
bxc3|
Bg7|Aim at d4.
Nf3|
c5|Add pressure.
Rb1|
O-O|Castle.
Be2|
cxd4|Open lines.
cxd4|
Qa5+|Active queen. You win the a2 pawn or force concessions.`},
 {n:'Russian System',at:6,m:`Nf3|
Bg7|Develop.
Qb3|White leans on d5.
dxc4|Give the centre.
Qxc4|
O-O|Castle.
e4|
a6|Prepare ...b5 with tempo on the queen.`}]},

{id:'slav',name:'Slav Defence',side:'b',eco:'D10',level:'Easy',tag:'Against 1.d4',
 about:'Hold d5 with the c-pawn and keep the bishop free. Dependable at every level.',
 ideas:['Support d5 without blocking the bishop','Take on c4 at the right moment','Bishop to f5'],
 lines:[
 {n:'Main line',m:`d4|
d5|Take the centre.
c4|
c6|The Slav. Support d5 and leave the bishop’s path open.
Nf3|
Nf6|Develop.
Nc3|
dxc4|Now take, because ...b5 is a threat.
a4|White stops ...b5.
Bf5|The bishop gets out.
e3|
e6|Now close up.
Bxc4|
Bb4|Pin the knight and use the b4 hole.
O-O|
O-O|Comfortable for Black.`},
 {n:'Semi-Slav Meran',at:7,m:`e6|The Semi-Slav.
e3|
Nbd7|Prepare to take on c4.
Bd3|
dxc4|Make the bishop move twice.
Bxc4|
b5|Gain space with tempo.
Bd3|
Bb7|Ready for ...c5, which frees everything.`},
 {n:'Exchange',at:4,m:`cxd5|
cxd5|Recapture.
Nc3|
Nf6|Develop.
Nf3|
Nc6|Develop.
Bf4|
Bf5|Bishop out first.
e3|
e6|Solid and equal.`}]},

{id:'dutch',name:'Dutch Defence',side:'b',eco:'A80',level:'Medium',tag:'Against 1.d4',
 about:'Grab e4 with the f-pawn and play for the king. Risky, and it gives unbalanced games.',
 ideas:['Control e4','Queen to e8–h5 or e7','Choose Leningrad or Stonewall pawns'],
 lines:[
 {n:'Leningrad',m:`d4|
f5|Take e4 under control.
g3|
Nf6|Develop.
Bg2|
g6|The Leningrad fianchetto.
Nf3|
Bg7|Long diagonal.
O-O|
O-O|King safe.
c4|
d6|Prepare ...e5.
Nc3|
Qe8|Support ...e5 and slide toward the kingside.`},
 {n:'Stonewall',at:5,m:`e6|Head for the Stonewall.
Nf3|
d5|Lay the wall: f5, e6, d5.
O-O|
Bd6|Best square for the bishop.
c4|
c6|The wall is finished.
b3|White wants Ba3 to trade your good bishop.
Qe7|Stop that.`}]},

{id:'benoni',name:'Modern Benoni',side:'b',eco:'A60',level:'Hard',tag:'Against 1.d4',
 about:'Unbalance the pawns early: you get the queenside majority and a monster bishop on g7.',
 ideas:['Bishop on g7, rook on e8','Advance the queenside with ...b5','Target e4'],
 lines:[
 {n:'Classical',m:`d4|
Nf6|Stop e4.
c4|
c5|Invite d5.
d5|
e6|Challenge it.
Nc3|
exd5|Trade.
cxd5|
d6|Hold e5.
e4|
g6|Prepare the bishop.
Nf3|
Bg7|Your best piece.
Be2|
O-O|Castle.
O-O|
Re8|Pressure e4.`}]},

{id:'benko',name:'Benko Gambit',side:'b',eco:'A57',level:'Medium',tag:'Gambit',
 about:'Give a pawn for two open files and pressure that lasts into the endgame.',
 ideas:['Open the a- and b-files','Bishop on g7 joins the pressure','Endgames still suit you'],
 lines:[
 {n:'Accepted',m:`d4|
Nf6|Stop e4.
c4|
c5|Invite d5.
d5|
b5|The Benko. Offer a pawn.
cxb5|
a6|Offer the rest.
bxa6|
g6|No hurry to recapture.
Nc3|
Bxa6|Now take, eyeing f1.
e4|
Bxf1|Make the king move.
Kxf1|
d6|Stop e5.
Nf3|
Bg7|Long diagonal.
g3|
O-O|Next: ...Qa5 and ...Rfb8, squeezing a2 and b2.`}]},

{id:'englund',name:'Englund Gambit',side:'b',eco:'A40',level:'Easy',tag:'Gambit',
 about:'A cheeky trap against 1.d4. White is better with good play, but one slip is mate in eight.',
 ideas:['Queen to e7, then b4+','Take on b2 and punish Bc3','Know what to do if White is ready'],
 lines:[
 {n:'The trap',m:`d4|
e5|Offer a pawn on move one.
dxe5|
Nc6|Attack it.
Nf3|
Qe7|Attack it again.
Bf4|White holds the pawn.
Qb4+|Fork the king, the f4 bishop and b2.
Bd2|
Qxb2|Take.
Bc3|The blunder. It looks like it traps your queen.
Bb4|Pin the bishop.
Qd2|
Bxc3|Take.
Qxc3|
Qc1#|Checkmate.`},
 {n:'If White knows it',at:10,m:`Nc3|The correct reply.
Bb4|Pin the knight.
Rb1|
Qa3|Your queen survives, but White has the better game.`}]},
];
