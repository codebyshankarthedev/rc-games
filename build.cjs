/**
 * RC Games Production Validation & Build Script
 * Verifies all game assets, scripts, and test suites across all 4 mini-games.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Starting production validation for RC Games...');

const criticalFiles = [
  'index.html',
  'sw.js',
  '.nojekyll',
  'assets/shared/rc-media-preloader.js',
  // Orbital Slingshot
  'assets/orbital-slingshot-scripts/orbital-slingshot.html',
  'assets/orbital-slingshot-scripts/orbital-slingshot.js',
  'assets/orbital-slingshot-scripts/orbital-slingshot-core.js',
  // Tetris
  'assets/tetris-scripts/tetris.html',
  'assets/tetris-scripts/tetris.js',
  'assets/tetris-scripts/tetris-core.js',
  // Conveyor Sorter
  'assets/conveyor-sorter-scripts/conveyor-sorter.html',
  'assets/conveyor-sorter-scripts/conveyor-sorter.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter-core.js',
  // SST Solitaire
  'assets/sst-solitaire-scripts/sst-solitaire.html',
  'assets/sst-solitaire-scripts/sst-solitaire.js',
  'assets/sst-solitaire-scripts/sst-solitaire-core.js',
  // Pinball
  'assets/pinball-scripts/pinball.html',
  'assets/pinball-scripts/pinball.js',
  'assets/pinball-scripts/pinball-core.js',
  'assets/pinball-scripts/pinball-audio.js',
  // SST Hangman
  'assets/sst-hangman-scripts/sst-hangman.html',
  'assets/sst-hangman-scripts/sst-hangman.js',
  'assets/sst-hangman-scripts/sst-hangman-core.js',
  'assets/sst-hangman-scripts/sst-hangman-audio.js',
  // Candy Drop
  'assets/candy-drop-scripts/candy-drop.html',
  'assets/candy-drop-scripts/candy-drop.js',
  'assets/candy-drop-scripts/candy-drop-core.js',
  'assets/candy-drop-scripts/candy-drop-audio.js',
  // Bomberman
  'assets/bomberman-scripts/bomberman.html',
  'assets/bomberman-scripts/bomberman.js',
  'assets/bomberman-scripts/bomberman-core.js',
  'assets/bomberman-scripts/bomberman-audio.js',
  // Moisture Monster
  'assets/moisture-monster-scripts/moisture-monster.html',
  'assets/moisture-monster-scripts/moisture-monster.js',
  'assets/moisture-monster-scripts/moisture-monster-core.js',
  'assets/moisture-monster-scripts/moisture-monster-audio.js',
  // Contamination: The Final War
  'assets/contamination-the-final-war-scripts/contamination-the-final-war.html',
  'assets/contamination-the-final-war-scripts/contamination-the-final-war.js',
  'assets/contamination-the-final-war-scripts/contamination-the-final-war-core.js',
  'assets/contamination-the-final-war-scripts/contamination-the-final-war-audio.js',
  // BioVerdict
  'assets/bio-verdict-scripts/bio-verdict.html',
  'assets/bio-verdict-scripts/bio-verdict.js',
  'assets/bio-verdict-scripts/bio-verdict-core.js',
  'assets/bio-verdict-scripts/bio-verdict-audio.js',
  // The Mixing Crew
  'assets/the-mixing-crew-scripts/the-mixing-crew.html',
  'assets/the-mixing-crew-scripts/the-mixing-crew.js',
  'assets/the-mixing-crew-scripts/the-mixing-crew-core.js',
  'assets/the-mixing-crew-scripts/the-mixing-crew-audio.js',
  'assets/the-mixing-crew-scripts/the-mixing-crew-rules.md',
  // Jet Set Go
  'assets/jet-set-go-scripts/jet-set-go.html',
  'assets/jet-set-go-scripts/jet-set-go-preloader.js',
  'assets/jet-set-go-scripts/jet-set-go.js',
  'assets/jet-set-go-scripts/jet-set-go-config.js',
  'assets/jet-set-go-scripts/jet-set-go-core.js',
  'assets/jet-set-go-scripts/jet-set-go-audio.js',
  'assets/jet-set-go-scripts/jet-set-go-config.json'
];

for (const relPath of criticalFiles) {
  const fullPath = path.join(__dirname, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`Missing critical file: ${relPath}`);
    process.exit(1);
  }
}
console.log(`Verified ${criticalFiles.length} critical files on disk.`);

const jsFilesToCheck = [
  'assets/shared/rc-media-preloader.js',
  // Orbital Slingshot
  'assets/orbital-slingshot-scripts/orbital-slingshot-core.js',
  'assets/orbital-slingshot-scripts/orbital-slingshot.js',
  // Tetris
  'assets/tetris-scripts/tetris-core.js',
  'assets/tetris-scripts/tetris.js',
  // Conveyor Sorter
  'assets/conveyor-sorter-scripts/conveyor-sorter-core.js',
  'assets/conveyor-sorter-scripts/conveyor-sorter.js',
  // SST Solitaire
  'assets/sst-solitaire-scripts/sst-solitaire-core.js',
  'assets/sst-solitaire-scripts/sst-solitaire.js',
  // Pinball
  'assets/pinball-scripts/pinball-core.js',
  'assets/pinball-scripts/pinball-audio.js',
  'assets/pinball-scripts/pinball.js',
  // SST Hangman
  'assets/sst-hangman-scripts/sst-hangman-core.js',
  'assets/sst-hangman-scripts/sst-hangman-audio.js',
  'assets/sst-hangman-scripts/sst-hangman.js',
  // Candy Drop
  'assets/candy-drop-scripts/candy-drop-core.js',
  'assets/candy-drop-scripts/candy-drop-audio.js',
  'assets/candy-drop-scripts/candy-drop.js',
  // Bomberman
  'assets/bomberman-scripts/bomberman-core.js',
  'assets/bomberman-scripts/bomberman-audio.js',
  'assets/bomberman-scripts/bomberman.js',
  // Moisture Monster
  'assets/moisture-monster-scripts/moisture-monster-core.js',
  'assets/moisture-monster-scripts/moisture-monster-audio.js',
  'assets/moisture-monster-scripts/moisture-monster.js',
  // Contamination: The Final War
  'assets/contamination-the-final-war-scripts/contamination-the-final-war-core.js',
  'assets/contamination-the-final-war-scripts/contamination-the-final-war-audio.js',
  'assets/contamination-the-final-war-scripts/contamination-the-final-war.js',
  // BioVerdict
  'assets/bio-verdict-scripts/bio-verdict-core.js',
  'assets/bio-verdict-scripts/bio-verdict-audio.js',
  'assets/bio-verdict-scripts/bio-verdict.js',
  // The Mixing Crew
  'assets/the-mixing-crew-scripts/the-mixing-crew-core.js',
  'assets/the-mixing-crew-scripts/the-mixing-crew-audio.js',
  'assets/the-mixing-crew-scripts/the-mixing-crew.js',
  // Jet Set Go
  'assets/jet-set-go-scripts/jet-set-go-preloader.js',
  'assets/jet-set-go-scripts/jet-set-go-config.js',
  'assets/jet-set-go-scripts/jet-set-go-core.js',
  'assets/jet-set-go-scripts/jet-set-go-audio.js',
  'assets/jet-set-go-scripts/jet-set-go.js'
];

for (const f of jsFilesToCheck) {
  execSync(`node --check ${f}`, { stdio: 'inherit' });
}
console.log('JavaScript syntax valid for all game scripts.');

execSync(
  'node --test tests/media-preloader.test.cjs tests/orbital-slingshot.test.cjs tests/tetris.test.cjs tests/conveyor-sorter.test.cjs tests/sst-solitaire.test.cjs tests/pinball.test.cjs tests/sst-hangman.test.cjs tests/candy-drop.test.cjs tests/bomberman.test.cjs tests/moisture-monster.test.cjs tests/jet-set-go.test.cjs tests/contamination-the-final-war.test.cjs tests/bio-verdict.test.cjs tests/the-mixing-crew.test.cjs',
  { stdio: 'inherit' }
);
console.log('All unit tests passed successfully.');
