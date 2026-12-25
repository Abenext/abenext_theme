/* Offline help for the actual arcade controls and modes. */
(function(root){
"use strict";
const $=id=>document.getElementById(id);
const games={
 snake:{title:"Snake Game",mode:"Solo",goal:"Eat fruit, grow the snake and earn 10 points per fruit. Avoid the walls and your own body.",controls:"Arrow keys / WASD, click a direction from the snake's head, or swipe on a touch screen.",steps:["Press Start Game.","Guide the snake toward fruit. You cannot reverse directly into your body.","Every 50 points increases the level (up to 10). A collision ends the round."]},
 car:{title:"Car Racing",mode:"Solo + Online",goal:"Solo: stay on the road as long as possible. Online: finish a shared obstacle course before your rival.",controls:"Move the mouse across the three lanes, tap a lane, or press Left/Right (A/D).",steps:["Start the solo game or create/join an online Car Racing room.","Change lanes early to avoid traffic and obstacles.","Solo collisions end the run. In an online race, collisions slow you down; reach the finish first."]},
 hockey:{title:"Air Hockey",mode:"Solo + Online",goal:"Score five goals before your opponent.",controls:"Move the mouse or drag your finger to move the blue mallet. Arrow keys / WASD work in solo; arrow keys in online.",steps:["Start and move your mallet on your half of the table.","Hit the puck toward the other player's goal. Defend your own goal.","First to five wins. Winning solo unlocks the next level."]},
 cards:{title:"Card Match",mode:"Solo",goal:"Reveal matching pairs of cards with as few moves as possible.",controls:"Click or tap any face-down card. Keyboard: Tab to a card, Enter to reveal.",steps:["Reveal two cards.","Matching cards stay open. Non-matching cards turn over after a short pause.","Match the whole deck to win. Higher levels have more pairs."]},
 brick:{title:"Brick Breaker",mode:"Solo",goal:"Bounce the ball to remove all bricks without losing your lives.",controls:"Move the mouse or drag across the board; Left/Right or A/D moves the paddle.",steps:["Start the game and follow the moving ball.","Keep the paddle underneath the ball to bounce it.","Clear all bricks to win and unlock the next level. Missing the ball costs a life."]},
 fruit:{title:"Fruit Slice",mode:"Solo",goal:"Slice fruit, earn points and avoid bombs.",controls:"Hold the mouse button and swipe, or drag your finger through the fruit.",steps:["Start and watch fruit fly upward.","Swipe through several fruits in one motion for combos.","Missed fruit costs lives; cutting a bomb ends the game. Score 100 points to advance a level."]},
 bubble:{title:"Bubble Shooter",mode:"Solo",goal:"Match at least three bubbles of the same color to clear the board.",controls:"Mouse: move to aim, click to shoot. Touch: drag to aim, release to shoot.",steps:["Aim toward bubbles matching your current shot.","Use the wall to bounce shots into difficult spaces.","Clear all bubbles to advance. Too many misses add rows; bubbles reaching the bottom end the round."]},
 galaxy:{title:"Galaxy Blaster",mode:"Solo",goal:"Destroy all enemy ships, survive enemy fire and collect power-ups.",controls:"Move the mouse or drag to steer; arrow keys / WASD also work. Your ship fires automatically.",steps:["Start and move your ship out of the path of enemy shots.","Collect useful power-ups while clearing the fleet.","Clear enemies to win the level. Losing all three lives ends the round."]},
 tic:{title:"Tic-Tac-Toe",mode:"Solo + Online",goal:"Get three marks in a row horizontally, vertically or diagonally.",controls:"Click/tap an empty square. In online mode, number keys 1–9 also select squares.",steps:["Play X against the computer or join an online room.","Take turns placing your mark. Block your opponent's winning line.","Three in a row wins; a full board without a winner is a draw."]},
 ludo:{title:"Ludo",mode:"Computer + Online (2 players)",goal:"Bring all four of your tokens home before the other player.",controls:"Click/tap the dice or Roll Dice, wait for the result, then click a glowing token on the board or its marked landing square. Numbered token buttons are optional.",steps:["Choose Play with Computer or Play Online. Blue and Red are active; Yellow and Green corners are inactive in this two-player mode.","Press Roll Dice only on your turn. The ivory dice tumbles and reveals the actual roll. Open Menu: turn Dice Sound on for dice rattles and landing sounds, Sound on for token clicks, or Music on for the separate classic Ludo tune. These options are independent. Roll a six to bring a token out of its base.","When legal tokens glow, click the token itself to move it. The small colored landing marker shows exactly where it can go. Click that marker to move if only one token can land there; if several can, choose the token itself. It moves cell by cell, with a click for each step when Sound is on. If no legal token can move, the turn passes automatically.","Landing on a rival token outside a starred safe square captures it and returns it to base. A six or capture gives another roll. Tokens may share a square; there are no blockades in this casual mode.","Use an exact roll to reach Home. First to get all four tokens home wins. Online rolls and moves are validated by the ERP server."]},
 chess:{title:"Chess",mode:"Solo + Online",goal:"Checkmate the opponent's king.",controls:"Click/tap your piece, then a highlighted legal destination.",steps:["Play White against the computer or join a room (White/Black).","Move pieces according to standard chess rules. Legal squares highlight; the game checks king safety.","Castling and en passant are supported. Solo pawns promote to queens; online choose a promotion piece. Checkmate wins; draws are handled automatically by the engine."]},
 runner:{title:"Endless Runner",mode:"Solo",goal:"Collect coins and survive barriers while running through the city.",controls:"Mouse/touch moves between lanes; click/tap or Up/W jumps. Left/Right or A/D changes lanes.",steps:["Start running and steer into a clear lane.","Collect coins and jump over barriers when needed.","Distance and coins raise your score. Higher levels increase the challenge; hitting a barrier without jumping ends the run."]}
};
const general=[
 ["Start / Restart","Start a new round. Restart ends the current unfinished round and begins again."],
 ["Pause / Resume","Stop or resume a solo game. Press P or Space when the game board has focus. Online games use their own turn or connection rules."],
 ["Style","Change the game's visual skin without resetting its score. Each game has separate styles."],
 ["Menu / Sound / Music","In a solo game, open Menu for Style, Dark/Light, How to Play and audio settings. In Ludo, Dice Sound is a separate on/off switch for dice rolls and landing. Sound controls token clicks and other effects. Music controls the background tune. Settings are saved per profile on this browser."],
 ["Full Screen / Game Zone","Expand the play area or return to the game library. Leaving an unfinished solo game records it as abandoned."],
 ["Dark / Light","Change the appearance; accent colors follow your ERP user's selected theme."],
 ["Offline play","Open Game Zone online first and wait until offline readiness is confirmed. Solo games work offline; pending results sync when the same ERP account reconnects."],
 ["Play Online / Invite","Choose a game, Create room, share the room code or Invite Link, then have another signed-in user on the same ERP site join. Or use Online Players to challenge someone who is available. Accept a challenge, then Open match."],
 ["Back to lobby / Leave room","Back to lobby keeps the online match available to resume. Leave room during a match concedes it. Rooms expire after 12 hours; live races/hockey pause if either player disconnects."],
 ["My Stats / History / XP","View personal scores and match history. Online wins grant 100 XP, draws 50 and losses 20. Every 250 XP increases player level. High Scores and Online Leaderboard are separate."]
];
function el(tag,value,cls){const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n;}
function content(game,host){const g=games[game];if(!g)return;host.replaceChildren();host.append(el("p",g.mode,"help-mode"),el("h3","Goal"),el("p",g.goal),el("h3","Controls"),el("p",g.controls),el("h3","How to play"));const list=el("ol");for(const s of g.steps)list.append(el("li",s));host.append(list);}
function show(game,where="solo"){
 if(!Object.hasOwn(games,game))return;
 const dlg=$(where==="online"?"room-help-dialog":"game-help-dialog");
 $(where==="online"?"room-help-title":"game-help-title").textContent=games[game].title+" — How to Play";
 content(game,$(where==="online"?"room-help-body":"game-help-body"));
 if(!dlg.open)dlg.showModal?dlg.showModal():dlg.setAttribute("open","");
}
for(const where of ["game","room"]){const dialog=$(where+"-help-dialog");$(where+"-help-close").addEventListener("click",()=>dialog.close?dialog.close():dialog.removeAttribute("open"));}
const list=$("help-games");
for(const [id,g] of Object.entries(games)){
 const detail=el("details",undefined,"help-game"),heading=el("summary"),body=el("div",undefined,"help-body");
 heading.append(el("strong",g.title),el("small",g.mode));content(id,body);detail.append(heading,body);list.append(detail);
}
const options=$("help-options");
for(const [name,desc] of general){const row=el("div");row.append(el("h3",name),el("p",desc));options.append(row);}
root.AbeGameHelp=Object.freeze({show,games});
})(window);
