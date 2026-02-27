(function() {
  'use strict';

  // ----- DOM Elements -----
  const initialLoading = document.getElementById('initial-loading');
  const startScreen = document.getElementById('start-screen');
  const startButton = document.getElementById('start-button');
  const loadingOverlay = document.getElementById('loading-overlay');
  const gameContainer = document.getElementById('game-container');
  const hudWidthHeight = document.getElementById('wh-display');
  const hudDevice = document.getElementById('device-display');
  const hudHero = document.getElementById('hero-display');
  const hudScore = document.getElementById('score-display');
  const progressFill = document.getElementById('progress-fill');
  const bossBanner = document.getElementById('boss-banner');
  const sections = document.querySelectorAll('.section');
  const characterOptions = document.querySelectorAll('.character-option');
  const combatTextContainer = document.getElementById('combat-text-container');

  // ----- Game State -----
  let gameStarted = false;
  let selectedCharacter = 'warrior';
  let globalScore = 0;
  let playerHealth = 50;
  let playerMaxHealth = 50;
  let bossHealth = 100;
  let bossMaxHealth = 100;
  let inBossBattle = false;
  let playerDefending = false;
  
  // Level energies
  const levelEnergies = {
    hero: 0,
    1: 0,
    2: 0,
    3: 0,
    4: 0
  };
  
  const maxEnergy = 100;

  // Character stats
  const characterStats = {
    warrior: { hp: 70, attack: 15, defense: 10, special: 25, sprite: '⚔️' },
    mage: { hp: 40, attack: 25, defense: 5, special: 35, sprite: '🔮' },
    rogue: { hp: 50, attack: 20, defense: 8, special: 30, sprite: '🗡️' }
  };

  // ----- Helper Functions -----
  function getDeviceLabel(width) {
    if (width < 640) return 'Mobile';
    if (width < 1024) return 'Tablet';
    return 'Desktop';
  }

  function updateHudSize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    hudWidthHeight.textContent = `${w} x ${h}`;
    hudDevice.textContent = getDeviceLabel(w);
  }

  function updateScore(amount) {
    globalScore += amount;
    hudScore.textContent = globalScore;
    showFloatingText(`+${amount}`, 'gold', event);
  }

  function showFloatingText(text, color, event) {
    const floatingText = document.createElement('div');
    floatingText.className = 'floating-text';
    floatingText.textContent = text;
    floatingText.style.color = color;
    floatingText.style.left = (event?.clientX || window.innerWidth / 2) + 'px';
    floatingText.style.top = (event?.clientY || window.innerHeight / 2) + 'px';
    combatTextContainer.appendChild(floatingText);
    
    setTimeout(() => {
      floatingText.remove();
    }, 1000);
  }

  function updateEnergy(level, amount, event) {
    if (levelEnergies[level] < maxEnergy) {
      levelEnergies[level] = Math.min(maxEnergy, levelEnergies[level] + amount);
      const energyDisplay = document.getElementById(`${level}-energy`);
      if (energyDisplay) {
        energyDisplay.textContent = `Energy: ${levelEnergies[level]}/${maxEnergy}`;
      }
      
      // Check if level is complete
      if (levelEnergies[level] >= maxEnergy && level !== 'boss') {
        updateScore(100);
        showFloatingText('LEVEL COMPLETE! +100', 'gold', event);
        
        // Unlock next level content
        if (level === 'hero') {
          document.getElementById('hero-secret')?.classList.remove('hidden');
        }
      }
    }
  }

  // ----- Core Function: Update Scroll Progress and Unlock Sections -----
  function advancedUnlock() {
    if (!gameStarted) return;

    const scrollY = window.scrollY;
    const winHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    
    const scrollPercent = (scrollY / (docHeight - winHeight)) * 100;
    progressFill.style.width = Math.min(100, Math.max(0, scrollPercent)) + '%';
    
    if (scrollPercent >= 70) {
      bossBanner.classList.add('show');
    } else {
      bossBanner.classList.remove('show');
    }

    sections.forEach(section => {
      const rect = section.getBoundingClientRect();
      const sectionTopAbs = rect.top + scrollY;
      const trigger = scrollY + winHeight * 0.4;
      const shouldUnlock = (sectionTopAbs < trigger && (rect.bottom + scrollY) > scrollY + 60);

      if (shouldUnlock) {
        section.classList.add('unlocked');
      }

      const badge = section.querySelector('.badge');
      if (badge) {
        if (section.classList.contains('unlocked')) {
          badge.textContent = '✓ unlocked';
        } else {
          badge.textContent = '🔒 locked';
        }
      }
    });
  }

  // ----- Throttle Function -----
  function throttleRaf(callback) {
    let ticking = false;
    return function() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          callback();
          ticking = false;
        });
        ticking = true;
      }
    };
  }

  const throttledUpdate = throttleRaf(() => {
    if (gameStarted) {
      updateHudSize();
      advancedUnlock();
    }
  });

  // ----- Game Mechanics -----

  // Level 1: Tree Exploration Game
  function initTreeGame() {
    const trees = document.querySelectorAll('.tree');
    trees.forEach(tree => {
      tree.addEventListener('click', function(e) {
        if (!this.classList.contains('found') && levelEnergies[1] < maxEnergy) {
          this.classList.add('found');
          this.textContent = '✨';
          updateEnergy(1, 20, e);
          showFloatingText('+20 Energy', '#ffd966', e);
          
          if (levelEnergies[1] >= maxEnergy) {
            document.querySelector('#level1 .explore-btn').textContent = '✓ Forest Explored';
          }
        }
      });
    });
  }

  // Level 2: Riddle Puzzle
  function initRiddle() {
    const submitBtn = document.querySelector('.submit-riddle');
    const input = document.querySelector('.riddle-input');
    const feedback = document.querySelector('.riddle-feedback');
    
    submitBtn.addEventListener('click', function(e) {
      const answer = input.value.toLowerCase().trim();
      if (answer === 'echo' && levelEnergies[2] < maxEnergy) {
        updateEnergy(2, maxEnergy, e);
        feedback.textContent = '✓ Correct! +100 Energy';
        feedback.style.color = '#44ff44';
        showFloatingText('RIDDLE SOLVED!', 'gold', e);
        document.querySelector('#level2 .puzzle-btn').textContent = '✓ Riddle Solved';
      } else if (levelEnergies[2] < maxEnergy) {
        feedback.textContent = '✗ Try again...';
        feedback.style.color = '#ff4444';
      }
    });
  }

  // Level 3: Memory Game
  function initMemoryGame() {
    const startBtn = document.querySelector('.memory-start');
    const sequence = document.querySelector('.memory-sequence');
    const symbols = ['🐚', '🐟', '🐠', '🐡'];
    let currentStep = 0;
    
    startBtn.addEventListener('click', function(e) {
      if (levelEnergies[3] < maxEnergy) {
        sequence.innerHTML = '';
        currentStep = 0;
        
        // Create memory challenge
        symbols.forEach(symbol => {
          const span = document.createElement('span');
          span.className = 'memory-symbol';
          span.textContent = symbol;
          sequence.appendChild(span);
        });
        
        setTimeout(() => {
          sequence.innerHTML = '❓ ❓ ❓ ❓';
          
          // Create options
          const optionsDiv = document.createElement('div');
          optionsDiv.className = 'memory-options';
          
          symbols.forEach(symbol => {
            const option = document.createElement('div');
            option.className = 'memory-option';
            option.textContent = symbol;
            option.addEventListener('click', function(clickEvent) {
              if (symbols[currentStep] === symbol) {
                currentStep++;
                this.style.background = '#44ff44';
                if (currentStep === symbols.length) {
                  updateEnergy(3, maxEnergy, clickEvent);
                  showFloatingText('MEMORY MASTER!', 'gold', clickEvent);
                  document.querySelector('#level3 .memory-btn').textContent = '✓ Memory Mastered';
                  optionsDiv.remove();
                }
              } else {
                this.style.background = '#ff4444';
                setTimeout(() => {
                  this.style.background = '';
                }, 500);
              }
            });
            optionsDiv.appendChild(option);
          });
          
          sequence.parentNode.appendChild(optionsDiv);
        }, 2000);
      }
    });
  }

  // Level 4: Combat System
  function initCombat() {
    let enemyHealth = 30;
    let playerDefending = false;
    
    const attackBtn = document.querySelector('.combat-attack');
    const defendBtn = document.querySelector('.combat-defend');
    const specialBtn = document.querySelector('.combat-special');
    const enemyHealthEl = document.querySelector('.enemy-health');
    
    function updateEnemyHealth() {
      enemyHealthEl.textContent = `Fire Elemental: ${enemyHealth}/30 HP`;
    }
    
    attackBtn.addEventListener('click', function(e) {
      if (enemyHealth > 0 && levelEnergies[4] < maxEnergy) {
        const damage = 8 + Math.floor(Math.random() * 5);
        enemyHealth -= damage;
        showFloatingText(`-${damage}`, '#ff4444', e);
        
        if (enemyHealth <= 0) {
          updateEnergy(4, maxEnergy, e);
          showFloatingText('VICTORY! +100', 'gold', e);
          document.querySelector('#level4 .combat-btn').textContent = '✓ Combat Won';
          enemyHealthEl.textContent = 'Fire Elemental: Defeated!';
        } else {
          updateEnemyHealth();
          
          // Enemy counterattack
          setTimeout(() => {
            showFloatingText('Enemy strikes!', '#ff7e5f', e);
          }, 500);
        }
      }
    });
    
    defendBtn.addEventListener('click', function(e) {
      playerDefending = true;
      showFloatingText('DEFENDING', '#44ff44', e);
      setTimeout(() => {
        playerDefending = false;
      }, 2000);
    });
    
    specialBtn.addEventListener('click', function(e) {
      if (enemyHealth > 0 && levelEnergies[4] < maxEnergy) {
        const damage = 15 + Math.floor(Math.random() * 10);
        enemyHealth -= damage;
        showFloatingText(`SPECIAL! -${damage}`, '#ffaa00', e);
        
        if (enemyHealth <= 0) {
          updateEnergy(4, maxEnergy, e);
          showFloatingText('VICTORY! +100', 'gold', e);
          document.querySelector('#level4 .combat-btn').textContent = '✓ Combat Won';
          enemyHealthEl.textContent = 'Fire Elemental: Defeated!';
        } else {
          updateEnemyHealth();
        }
      }
    });
  }

  // Boss Battle System
  function initBossBattle() {
    const attackBtn = document.querySelector('.boss-attack');
    const defendBtn = document.querySelector('.boss-defend');
    const specialBtn = document.querySelector('.boss-special');
    const healBtn = document.querySelector('.boss-heal');
    const bossMessage = document.querySelector('.boss-message');
    const playerHealthFill = document.querySelector('.player-health-fill');
    const bossHealthFill = document.querySelector('.boss-health-fill');
    const playerHealthText = document.getElementById('player-health-text');
    const bossHealthText = document.querySelector('.boss-health-text');
    
    let bossDefending = false;
    
    function updateUI() {
      playerHealthFill.style.width = `${(playerHealth / playerMaxHealth) * 100}%`;
      bossHealthFill.style.width = `${(bossHealth / bossMaxHealth) * 100}%`;
      playerHealthText.textContent = `HP: ${playerHealth}/${playerMaxHealth}`;
      bossHealthText.textContent = `Dreadwing: ${bossHealth}/100 HP`;
    }
    
    function bossTurn() {
      if (bossHealth <= 0 || playerHealth <= 0) return;
      
      setTimeout(() => {
        if (bossDefending) {
          bossDefending = false;
          bossMessage.textContent = 'Boss stops defending!';
          return;
        }
        
        const action = Math.floor(Math.random() * 3);
        let damage = 0;
        let message = '';
        
        switch(action) {
          case 0: // Claw attack
            damage = 8 + Math.floor(Math.random() * 5);
            message = `Dreadwing claws you for ${damage} damage!`;
            break;
          case 1: // Fire breath
            damage = 12 + Math.floor(Math.random() * 8);
            message = `Dreadwing breathes fire for ${damage} damage!`;
            break;
          case 2: // Tail sweep
            damage = 6 + Math.floor(Math.random() * 4);
            message = `Dreadwing sweeps its tail for ${damage} damage!`;
            break;
        }
        
        if (playerDefending) {
          damage = Math.floor(damage / 2);
          message += ' (Halved by defense)';
          playerDefending = false;
        }
        
        playerHealth = Math.max(0, playerHealth - damage);
        bossMessage.textContent = message;
        showFloatingText(`-${damage}`, '#ff4444', { clientX: window.innerWidth / 2, clientY: 100 });
        updateUI();
        
        if (playerHealth <= 0) {
          bossMessage.textContent = '💀 You have been defeated! 💀';
          showFloatingText('GAME OVER', '#ff0000', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
          disableBossButtons();
        }
      }, 1000);
    }
    
    function disableBossButtons() {
      [attackBtn, defendBtn, specialBtn, healBtn].forEach(btn => {
        btn.disabled = true;
        btn.style.opacity = '0.5';
      });
    }
    
    attackBtn.addEventListener('click', function(e) {
      if (bossHealth <= 0 || playerHealth <= 0) return;
      
      const damage = characterStats[selectedCharacter].attack + Math.floor(Math.random() * 10);
      bossHealth = Math.max(0, bossHealth - damage);
      bossMessage.textContent = `You deal ${damage} damage to Dreadwing!`;
      showFloatingText(`-${damage}`, '#ff4444', e);
      updateUI();
      
      if (bossHealth <= 0) {
        bossMessage.textContent = '🏆 VICTORY! You have defeated Dreadwing! 🏆';
        showFloatingText('BOSS DEFEATED! +500', 'gold', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
        updateScore(500);
        disableBossButtons();
      } else {
        bossTurn();
      }
    });
    
    defendBtn.addEventListener('click', function(e) {
      if (bossHealth <= 0 || playerHealth <= 0) return;
      
      playerDefending = true;
      bossMessage.textContent = 'You take a defensive stance!';
      showFloatingText('DEFENDING', '#44ff44', e);
      bossTurn();
    });
    
    specialBtn.addEventListener('click', function(e) {
      if (bossHealth <= 0 || playerHealth <= 0) return;
      
      const damage = characterStats[selectedCharacter].special + Math.floor(Math.random() * 15);
      bossHealth = Math.max(0, bossHealth - damage);
      bossMessage.textContent = `ULTIMATE! You deal ${damage} damage!`;
      showFloatingText(`ULTIMATE! -${damage}`, '#ffaa00', e);
      updateUI();
      
      if (bossHealth <= 0) {
        bossMessage.textContent = '🏆 VICTORY! You have defeated Dreadwing! 🏆';
        showFloatingText('BOSS DEFEATED! +500', 'gold', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
        updateScore(500);
        disableBossButtons();
      } else {
        bossTurn();
      }
    });
    
    healBtn.addEventListener('click', function(e) {
      if (bossHealth <= 0 || playerHealth <= 0) return;
      
      const heal = 15 + Math.floor(Math.random() * 10);
      playerHealth = Math.min(playerMaxHealth, playerHealth + heal);
      bossMessage.textContent = `You heal for ${heal} HP!`;
      showFloatingText(`+${heal} HP`, '#44ff44', e);
      updateUI();
      bossTurn();
    });
  }

  // ----- Start Game Function -----
  function startGame() {
    // Set character stats
    const stats = characterStats[selectedCharacter];
    playerMaxHealth = stats.hp;
    playerHealth = stats.hp;
    document.getElementById('player-sprite').textContent = stats.sprite;
    
    startScreen.classList.add('hidden');
    loadingOverlay.classList.remove('hidden');
    
    setTimeout(() => {
      loadingOverlay.classList.add('loaded');
      gameContainer.classList.remove('hidden');
      gameStarted = true;
      
      updateHudSize();
      advancedUnlock();
      
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
      
      setTimeout(() => {
        loadingOverlay.classList.add('hidden');
      }, 800);
      
      // Initialize all game mechanics
      initTreeGame();
      initRiddle();
      initMemoryGame();
      initCombat();
      initBossBattle();
      
      // Level 1 explore button
      document.querySelector('[data-level="1"]').addEventListener('click', function() {
        document.getElementById('game1').classList.remove('hidden');
      });
      
      // Level 2 puzzle button
      document.querySelector('[data-level="2"]').addEventListener('click', function() {
        document.getElementById('puzzle2').classList.remove('hidden');
      });
      
      // Level 3 memory button
      document.querySelector('[data-level="3"]').addEventListener('click', function() {
        document.getElementById('game3').classList.remove('hidden');
      });
      
      // Level 4 combat button
      document.querySelector('[data-level="4"]').addEventListener('click', function() {
        document.getElementById('combat4').classList.remove('hidden');
      });
      
      // Boss battle
      document.querySelector('[data-level="boss"]').addEventListener('click', function() {
        if (levelEnergies[4] >= maxEnergy) {
          document.getElementById('boss-battle').classList.remove('hidden');
          showFloatingText('BOSS BATTLE START!', '#ff0000', { clientX: window.innerWidth / 2, clientY: window.innerHeight / 2 });
        } else {
          alert('You must complete Ember Hollow first!');
        }
      });
      
      // Hero collect button
      document.querySelector('[data-level="hero"]').addEventListener('click', function(e) {
        if (levelEnergies.hero < maxEnergy) {
          updateEnergy('hero', 25, e);
          if (levelEnergies.hero >= maxEnergy) {
            updateScore(50);
            showFloatingText('SECRET UNLOCKED! +50', 'gold', e);
          }
        }
      });
      
    }, 1500);
  }

  // ----- Initial Page Load -----
  window.addEventListener('load', function() {
    setTimeout(() => {
      initialLoading.classList.add('hidden');
      startScreen.classList.remove('hidden');
    }, 1500);
  });

  // ----- Event Listeners -----
  
  // Character selection
  characterOptions.forEach(option => {
    option.addEventListener('click', function() {
      characterOptions.forEach(opt => opt.classList.remove('selected'));
      this.classList.add('selected');
      selectedCharacter = this.dataset.character;
      hudHero.textContent = this.dataset.character.charAt(0).toUpperCase() + this.dataset.character.slice(1);
    });
  });

  startButton.addEventListener('click', startGame);
  window.addEventListener('resize', throttledUpdate);
  window.addEventListener('scroll', throttledUpdate);

  // Prevent scrolling before game starts
  window.addEventListener('scroll', function() {
    if (!gameStarted) {
      window.scrollTo(0, 0);
    }
  });

  document.body.style.overflow = 'hidden';
  
  // Allow scrolling after game starts
  const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      if (mutation.attributeName === 'class' && !gameContainer.classList.contains('hidden')) {
        document.body.style.overflow = 'auto';
      }
    });
  });
  
  observer.observe(gameContainer, { attributes: true });

  // Keyboard support
  startButton.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      startGame();
    }
  });

  // Handle page refresh
  window.addEventListener('beforeunload', function() {
    gameStarted = false;
    initialLoading.classList.remove('hidden');
    startScreen.classList.add('hidden');
    gameContainer.classList.add('hidden');
    loadingOverlay.classList.add('hidden');
    loadingOverlay.classList.remove('loaded');
    document.body.style.overflow = 'hidden';
  });
})();