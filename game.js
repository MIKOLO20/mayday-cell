const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

let energy = 100;
let virus = 20;
let warned = false;
let blocked = false;
const cost = { warn: 30, block: 40, flag: 40, rest: 0 };

console.log('\nCELL: Mayday! A virus just got inside me!');
console.log('Type: warn, block, flag, rest or quit\n');
rl.setPrompt('YOU: ');
rl.prompt();

rl.on('line', (line) => {
  const move = line.trim().toLowerCase();
  if (move === 'quit') return rl.close();

  if (!Object.hasOwn(cost, move)) {
    console.log('CELL: What? Say warn, block, flag or rest.');
    return rl.prompt();
  }
  if (energy < cost[move]) {
    console.log('CELL: I am too tired for that. Let me rest.');
    return rl.prompt();
  }
  energy -= cost[move];

  if (move === 'warn') {
    warned = true;
    console.log('CELL: Interferon sent! Neighbours, raise your defences!');
  } else if (move === 'block') {
    if (warned) {
      blocked = true;
      console.log('CELL: My antiviral proteins are slowing the virus!');
    } else {
      console.log('CELL: My defences are not switched on. Sound the alarm first!');
    }
  } else if (move === 'flag') {
    if (warned && blocked) {
      console.log('CELL: A T cell sees my flag. I must go, but my neighbours are safe. YOU WIN!');
      return rl.close();
    }
    console.log('CELL: The virus is hiding my flag! Slow it down first.');
  } else {
    energy = Math.min(100, energy + 20);
    console.log('CELL: Catching my breath...');
  }

  virus += blocked ? 5 : 20;
  console.log(`[Energy: ${energy}  Virus: ${virus}%]\n`);

  if (virus >= 100) {
    console.log('CELL: The virus has spread... GAME OVER.');
    return rl.close();
  }
  rl.prompt();
});