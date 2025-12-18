// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = 'menu'; // 'menu', 'playing', 'paused', 'serving'
let playerScore = 0;
let aiScore = 0;
let soundVolume = 50;
let gameLoopRunning = false;
let servingPlayer = 'player'; // 'player' or 'ai'
let ballBounced = { player: false, ai: false }; // Track bounces for double-bounce rule
let canVolley = { player: false, ai: false }; // Can volley after double bounce

// Game objects
const ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 12,
    vx: 0,
    vy: 0,
    speed: 0,
    color: '#FFFFFF',
    lastHitBy: null // 'player' or 'ai'
};

// Vertical racquets (sideways orientation)
const player = {
    x: 50, // Left side
    y: canvas.height / 2 - 60,
    width: 15, // Thickness
    height: 120, // Length (vertical)
    speed: 6,
    color: '#FF6B6B',
    power: 0, // Power level (0-100)
    isCharging: false
};

const ai = {
    x: canvas.width - 65, // Right side
    y: canvas.height / 2 - 60,
    width: 15,
    height: 120,
    speed: 5,
    color: '#4ECDC4',
    power: 0,
    isCharging: false
};

// Court boundaries (pickleball court dimensions)
const courtBounds = {
    left: 50,
    right: canvas.width - 50,
    top: 50,
    bottom: canvas.height - 50,
    netY: canvas.height / 2
};

// Kitchen (non-volley zone) - 7 feet from net
const kitchenZone = 70; // pixels representing 7 feet

// Input handling
const keys = {};
const mouse = {
    x: 0,
    y: 0,
    isDown: false
};

// Sound context (for future sound effects)
let audioContext = null;

// Initialize audio context
function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.log('Audio context not supported');
    }
}

// Screen management functions
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function startNewGame() {
    showScreen('gameScreen');
    gameState = 'serving';
    servingPlayer = 'player';
    resetGame();
    if (!gameLoopRunning) {
        gameLoopRunning = true;
        gameLoop();
    }
}

function showOptions() {
    showScreen('optionsScreen');
}

function showDedication() {
    showScreen('dedicationScreen');
}

function backToMenu() {
    showScreen('mainMenu');
    gameState = 'menu';
    gameLoopRunning = false;
}

function updateSoundVolume(value) {
    soundVolume = parseInt(value);
    document.getElementById('soundValue').textContent = soundVolume + '%';
    localStorage.setItem('soundVolume', soundVolume);
}

// Load sound volume from localStorage
function loadSettings() {
    const savedVolume = localStorage.getItem('soundVolume');
    if (savedVolume !== null) {
        soundVolume = parseInt(savedVolume);
        document.getElementById('soundSlider').value = soundVolume;
        document.getElementById('soundValue').textContent = soundVolume + '%';
    }
}

// Reset game
function resetGame() {
    playerScore = 0;
    aiScore = 0;
    servingPlayer = 'player';
    ballBounced = { player: false, ai: false };
    canVolley = { player: false, ai: false };
    resetBall();
    updateScores();
}

// Reset ball for serve
function resetBall() {
    if (servingPlayer === 'player') {
        ball.x = player.x + player.width + 20;
        ball.y = player.y + player.height / 2;
    } else {
        ball.x = ai.x - 20;
        ball.y = ai.y + ai.height / 2;
    }
    
    ball.vx = 0;
    ball.vy = 0;
    ball.speed = 0;
    ball.lastHitBy = null;
    ballBounced = { player: false, ai: false };
    canVolley = { player: false, ai: false };
    
    gameState = 'serving';
}

// Update score display
function updateScores() {
    document.getElementById('playerScore').textContent = playerScore;
    document.getElementById('aiScore').textContent = aiScore;
}

// Check if ball is inbounds
function isInbounds(x, y) {
    return x >= courtBounds.left && 
           x <= courtBounds.right && 
           y >= courtBounds.top && 
           y <= courtBounds.bottom;
}

// Check if point should be scored
function checkPoint() {
    // Check if ball went out of bounds
    const ballOutLeft = ball.x - ball.radius < courtBounds.left;
    const ballOutRight = ball.x + ball.radius > courtBounds.right;
    const ballOutTop = ball.y - ball.radius < courtBounds.top;
    const ballOutBottom = ball.y + ball.radius > courtBounds.bottom;
    
    // Check if ball hit the ground (top or bottom of court)
    const ballHitTop = ball.y - ball.radius <= courtBounds.top && ball.vy < 0;
    const ballHitBottom = ball.y + ball.radius >= courtBounds.bottom && ball.vy > 0;
    
    // If ball is out of bounds horizontally, opponent gets point
    if (ballOutLeft || ballOutRight) {
        // Ball went out horizontally - opponent of last hitter gets point
        if (ball.lastHitBy === 'player') {
            aiScore++;
            servingPlayer = 'ai';
        } else if (ball.lastHitBy === 'ai') {
            playerScore++;
            servingPlayer = 'player';
        } else {
            // Default to non-serving player
            if (servingPlayer === 'player') {
                aiScore++;
                servingPlayer = 'ai';
            } else {
                playerScore++;
                servingPlayer = 'player';
            }
        }
        updateScores();
        resetBall();
        return true;
    }
    
    // If ball hit the ground, check if it's inbounds
    if (ballHitTop || ballHitBottom) {
        // Check if ball is horizontally inbounds when it hits the ground
        const ballInboundsHorizontally = ball.x >= courtBounds.left && ball.x <= courtBounds.right;
        
        if (ballInboundsHorizontally) {
            // Ball landed inbounds - opponent of last hitter gets point
            if (ball.lastHitBy === 'player') {
                // Player hit it, ball landed inbounds - AI gets point
                aiScore++;
                servingPlayer = 'ai';
            } else if (ball.lastHitBy === 'ai') {
                // AI hit it, ball landed inbounds - Player gets point
                playerScore++;
                servingPlayer = 'player';
            } else {
                // No one hit it - point goes to non-serving player
                if (servingPlayer === 'player') {
                    aiScore++;
                    servingPlayer = 'ai';
                } else {
                    playerScore++;
                    servingPlayer = 'player';
                }
            }
            updateScores();
            resetBall();
            return true;
        } else {
            // Ball hit ground but was out horizontally - opponent gets point
            if (ball.lastHitBy === 'player') {
                aiScore++;
                servingPlayer = 'ai';
            } else if (ball.lastHitBy === 'ai') {
                playerScore++;
                servingPlayer = 'player';
            } else {
                if (servingPlayer === 'player') {
                    aiScore++;
                    servingPlayer = 'ai';
                } else {
                    playerScore++;
                    servingPlayer = 'player';
                }
            }
            updateScores();
            resetBall();
            return true;
        }
    }
    
    // Check if ball went out vertically (above or below court)
    if (ballOutTop || ballOutBottom) {
        // Ball went out vertically - opponent gets point
        if (ball.lastHitBy === 'player') {
            aiScore++;
            servingPlayer = 'ai';
        } else if (ball.lastHitBy === 'ai') {
            playerScore++;
            servingPlayer = 'player';
        } else {
            if (servingPlayer === 'player') {
                aiScore++;
                servingPlayer = 'ai';
            } else {
                playerScore++;
                servingPlayer = 'player';
            }
        }
        updateScores();
        resetBall();
        return true;
    }
    
    return false;
}

// Serve the ball
function serve(server) {
    if (gameState !== 'serving') return;
    
    const power = server === 'player' ? player.power : ai.power;
    const baseSpeed = 4 + (power / 100) * 4; // Speed from 4 to 8
    
    if (server === 'player') {
        // Serve diagonally to AI's side
        const targetX = courtBounds.right - 100;
        const targetY = courtBounds.top + 100;
        const dx = targetX - ball.x;
        const dy = targetY - ball.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        ball.vx = (dx / distance) * baseSpeed;
        ball.vy = (dy / distance) * baseSpeed;
        ball.speed = baseSpeed;
        ball.lastHitBy = 'player';
    } else {
        // AI serves diagonally to player's side
        const targetX = courtBounds.left + 100;
        const targetY = courtBounds.bottom - 100;
        const dx = targetX - ball.x;
        const dy = targetY - ball.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        ball.vx = (dx / distance) * baseSpeed;
        ball.vy = (dy / distance) * baseSpeed;
        ball.speed = baseSpeed;
        ball.lastHitBy = 'ai';
    }
    
    gameState = 'playing';
    ballBounced = { player: false, ai: false };
    canVolley = { player: false, ai: false };
}

// Draw Bali-inspired court background
function drawCourt() {
    // Sky gradient (Bali sunset colors)
    const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height / 2);
    skyGradient.addColorStop(0, '#FF6B6B');
    skyGradient.addColorStop(0.3, '#FFE66D');
    skyGradient.addColorStop(0.6, '#4ECDC4');
    skyGradient.addColorStop(1, '#45B7D1');
    ctx.fillStyle = skyGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height / 2);
    
    // Court surface (tropical green)
    const courtGradient = ctx.createLinearGradient(0, canvas.height / 2, 0, canvas.height);
    courtGradient.addColorStop(0, '#98D8C8');
    courtGradient.addColorStop(1, '#6BC4A0');
    ctx.fillStyle = courtGradient;
    ctx.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);
    
    // Draw court boundaries
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.strokeRect(courtBounds.left, courtBounds.top, 
                   courtBounds.right - courtBounds.left, 
                   courtBounds.bottom - courtBounds.top);
    
    // Net (center line)
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(courtBounds.left, courtBounds.netY);
    ctx.lineTo(courtBounds.right, courtBounds.netY);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Net posts
    ctx.fillStyle = '#FF6B6B';
    ctx.fillRect(courtBounds.left - 8, courtBounds.netY - 30, 16, 30);
    ctx.fillRect(courtBounds.right - 8, courtBounds.netY - 30, 16, 30);
    ctx.fillRect(courtBounds.left - 8, courtBounds.netY, 16, 5);
    ctx.fillRect(courtBounds.right - 8, courtBounds.netY, 16, 5);
    
    // Kitchen zone (non-volley zone) - 7 feet from net
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(courtBounds.left, courtBounds.netY - kitchenZone);
    ctx.lineTo(courtBounds.right, courtBounds.netY - kitchenZone);
    ctx.moveTo(courtBounds.left, courtBounds.netY + kitchenZone);
    ctx.lineTo(courtBounds.right, courtBounds.netY + kitchenZone);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Service area lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    const serviceLineX = (courtBounds.left + courtBounds.right) / 2;
    ctx.beginPath();
    ctx.moveTo(serviceLineX, courtBounds.top);
    ctx.lineTo(serviceLineX, courtBounds.netY);
    ctx.moveTo(serviceLineX, courtBounds.netY);
    ctx.lineTo(serviceLineX, courtBounds.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Decorative palm trees
    drawPalmTree(30, canvas.height / 2 - 80);
    drawPalmTree(canvas.width - 30, canvas.height / 2 - 80);
    
    // Decorative flowers
    drawFlower(80, canvas.height - 80);
    drawFlower(canvas.width - 80, canvas.height - 80);
    drawFlower(80, 80);
    drawFlower(canvas.width - 80, 80);
}

// Draw decorative palm tree
function drawPalmTree(x, y) {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x - 5, y, 10, 60);
    
    ctx.fillStyle = '#228B22';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 20, y - 30);
    ctx.lineTo(x - 10, y - 25);
    ctx.lineTo(x, y - 20);
    ctx.lineTo(x + 10, y - 25);
    ctx.lineTo(x + 20, y - 30);
    ctx.closePath();
    ctx.fill();
}

// Draw decorative flower
function drawFlower(x, y) {
    ctx.fillStyle = '#FF6B6B';
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
            x + Math.cos(angle) * 8,
            y + Math.sin(angle) * 8,
            6, 6, 0, 0, Math.PI * 2
        );
        ctx.fill();
    }
    
    ctx.fillStyle = '#FFE66D';
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
}

// Draw vertical racquet (sideways)
function drawRacquet(x, y, width, height, color, power, isCharging) {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(x + 3, y + 3, width, height);
    
    // Power indicator (if charging)
    if (isCharging && power > 0) {
        const powerHeight = (power / 100) * height;
        ctx.fillStyle = power > 80 ? '#FF0000' : power > 50 ? '#FFA500' : '#FFFF00';
        ctx.fillRect(x - 8, y + height - powerHeight, 4, powerHeight);
    }
    
    // Racquet body with gradient
    const gradient = ctx.createLinearGradient(x, y, x + width, y);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, adjustBrightness(color, -30));
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, width, height);
    
    // Border
    ctx.strokeStyle = adjustBrightness(color, -50);
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    
    // Grip pattern
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + (i + 1) * (width / 4), y + 5);
        ctx.lineTo(x + (i + 1) * (width / 4), y + height - 5);
        ctx.stroke();
    }
    
    // Racquet face (hitting surface)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x, y + 10, width, height - 20);
}

// Draw pickleball
function drawBall() {
    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Ball glow
    const glowGradient = ctx.createRadialGradient(
        ball.x, ball.y, 0,
        ball.x, ball.y, ball.radius + 5
    );
    glowGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    glowGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius + 5, 0, Math.PI * 2);
    ctx.fill();
    
    // Ball body
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Ball border
    ctx.strokeStyle = '#E0E0E0';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // Pickleball holes
    ctx.fillStyle = '#C0C0C0';
    const holeCount = 26;
    const holeRadius = 1.5;
    
    for (let i = 0; i < holeCount; i++) {
        const angle = (i / holeCount) * Math.PI * 2;
        const distance = ball.radius * 0.6;
        const holeX = ball.x + Math.cos(angle) * distance;
        const holeY = ball.y + Math.sin(angle) * distance;
        
        ctx.beginPath();
        ctx.arc(holeX, holeY, holeRadius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Center hole
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, 2, 0, Math.PI * 2);
    ctx.fill();
}

// Helper function to adjust color brightness
function adjustBrightness(color, percent) {
    const num = parseInt(color.replace("#", ""), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + percent));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0x00FF) + percent));
    const b = Math.min(255, Math.max(0, (num & 0x0000FF) + percent));
    return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

// Update game logic
function update() {
    if (gameState === 'menu') return;
    
    // Player movement (mouse and keyboard)
    const targetY = mouse.y - player.height / 2;
    if (Math.abs(targetY - player.y) > 2) {
        const moveSpeed = Math.min(player.speed, Math.abs(targetY - player.y));
        player.y += targetY > player.y ? moveSpeed : -moveSpeed;
    }
    
    // Keep player paddle in bounds
    player.y = Math.max(courtBounds.top, Math.min(courtBounds.bottom - player.height, player.y));
    
    // Keyboard vertical movement
    if ((keys['ArrowUp'] || keys['w'] || keys['W']) && player.y > courtBounds.top) {
        player.y -= player.speed;
    }
    if ((keys['ArrowDown'] || keys['s'] || keys['S']) && player.y < courtBounds.bottom - player.height) {
        player.y += player.speed;
    }
    
    // Power charging
    if (keys[' '] || mouse.isDown) {
        if (!player.isCharging) {
            player.isCharging = true;
            player.power = 0;
        }
        player.power = Math.min(100, player.power + 2);
    } else {
        if (player.isCharging && gameState === 'serving' && servingPlayer === 'player') {
            serve('player');
            player.isCharging = false;
            player.power = 0;
        }
        player.isCharging = false;
    }
    
    // AI movement and serving
    if (gameState === 'serving' && servingPlayer === 'ai') {
        // AI charges power and serves
        if (!ai.isCharging) {
            ai.isCharging = true;
            ai.power = 0;
        }
        ai.power = Math.min(100, ai.power + 1.5);
        
        if (ai.power >= 100) {
            serve('ai');
            ai.isCharging = false;
            ai.power = 0;
        }
    } else if (gameState === 'playing') {
        // AI follows ball
        const aiCenter = ai.y + ai.height / 2;
        const ballY = ball.y;
        const diff = ballY - aiCenter;
        
        if (Math.abs(diff) > 5) {
            const moveSpeed = Math.min(ai.speed, Math.abs(diff));
            ai.y += diff > 0 ? moveSpeed : -moveSpeed;
        }
        
        // Keep AI paddle in bounds
        ai.y = Math.max(courtBounds.top, Math.min(courtBounds.bottom - ai.height, ai.y));
    }
    
    if (gameState === 'playing') {
        // Update ball position
        ball.x += ball.vx;
        ball.y += ball.vy;
        
        // Ball collision with side walls (bounce)
        if (ball.x - ball.radius <= courtBounds.left || ball.x + ball.radius >= courtBounds.right) {
            ball.vx = -ball.vx;
        }
        
        // Ball collision with top/bottom walls (bounce)
        if (ball.y - ball.radius <= courtBounds.top || ball.y + ball.radius >= courtBounds.bottom) {
            ball.vy = -ball.vy;
            // Mark bounce
            if (ball.y <= courtBounds.netY) {
                ballBounced.ai = true;
                canVolley.ai = true;
            } else {
                ballBounced.player = true;
                canVolley.player = true;
            }
        }
        
        // Ball collision with player racquet
        if (ball.x - ball.radius <= player.x + player.width &&
            ball.x + ball.radius >= player.x &&
            ball.y + ball.radius >= player.y &&
            ball.y - ball.radius <= player.y + player.height &&
            ball.lastHitBy !== 'player') {
            
            // Check if player can hit (double bounce rule)
            if (ball.lastHitBy === 'ai' && !ballBounced.player && !canVolley.player) {
                // Can't hit yet - must let it bounce first
                return;
            }
            
            // Calculate hit
            const hitPos = (ball.y - (player.y + player.height / 2)) / (player.height / 2);
            const angle = hitPos * Math.PI / 4; // Max 45 degrees
            
            const power = player.power || 50; // Use stored power or default
            const baseSpeed = 4 + (power / 100) * 4;
            const speed = baseSpeed * (1 + Math.abs(hitPos) * 0.3); // More power on edges
            
            ball.vx = Math.cos(angle) * speed;
            ball.vy = Math.sin(angle) * speed;
            ball.speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            ball.lastHitBy = 'player';
            
            // Reset power after hit
            player.power = 0;
            player.isCharging = false;
            
            // Reset bounce tracking
            ballBounced.player = false;
        }
        
        // Ball collision with AI racquet
        if (ball.x + ball.radius >= ai.x &&
            ball.x - ball.radius <= ai.x + ai.width &&
            ball.y + ball.radius >= ai.y &&
            ball.y - ball.radius <= ai.y + ai.height &&
            ball.lastHitBy !== 'ai') {
            
            // Check if AI can hit (double bounce rule)
            if (ball.lastHitBy === 'player' && !ballBounced.ai && !canVolley.ai) {
                return;
            }
            
            // Calculate hit
            const hitPos = (ball.y - (ai.y + ai.height / 2)) / (ai.height / 2);
            const angle = hitPos * Math.PI / 4;
            
            const aiPower = 60 + Math.random() * 30; // AI power varies
            const baseSpeed = 4 + (aiPower / 100) * 4;
            const speed = baseSpeed * (1 + Math.abs(hitPos) * 0.3);
            
            ball.vx = -Math.cos(angle) * speed;
            ball.vy = Math.sin(angle) * speed;
            ball.speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
            ball.lastHitBy = 'ai';
            
            // Reset bounce tracking
            ballBounced.ai = false;
        }
        
        // Check for points
        checkPoint();
    }
}

// Draw everything
function draw() {
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw court
    drawCourt();
    
    // Draw racquets
    drawRacquet(player.x, player.y, player.width, player.height, player.color, player.power, player.isCharging);
    drawRacquet(ai.x, ai.y, ai.width, ai.height, ai.color, ai.power, ai.isCharging);
    
    // Draw ball
    if (gameState !== 'serving' || ball.x > 0) {
        drawBall();
    }
    
    // Draw serving message
    if (gameState === 'serving') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 36px Arial';
        ctx.textAlign = 'center';
        const serverText = servingPlayer === 'player' ? 'Your Serve' : 'AI Serve';
        ctx.fillText(serverText, canvas.width / 2, canvas.height / 2 - 20);
        ctx.font = '24px Arial';
        ctx.fillText('Hold SPACE or Mouse Button to Charge Power', canvas.width / 2, canvas.height / 2 + 20);
        if (servingPlayer === 'player') {
            ctx.fillText(`Power: ${Math.floor(player.power)}%`, canvas.width / 2, canvas.height / 2 + 50);
        }
    }
    
    // Draw instructions
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.font = '14px Arial';
    ctx.textAlign = 'left';
    ctx.fillText('Mouse: Move paddle | SPACE/Mouse: Charge & Hit', 10, canvas.height - 10);
}

// Game loop
function gameLoop() {
    if (gameState === 'playing' || gameState === 'paused' || gameState === 'serving') {
        update();
        draw();
        requestAnimationFrame(gameLoop);
    } else {
        gameLoopRunning = false;
    }
}

// Event listeners
document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
});

document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
});

// Mouse event listeners
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
});

canvas.addEventListener('mousedown', (e) => {
    mouse.isDown = true;
    if (gameState === 'serving' && servingPlayer === 'player') {
        player.isCharging = true;
        player.power = 0;
    }
});

canvas.addEventListener('mouseup', (e) => {
    mouse.isDown = false;
    if (player.isCharging && gameState === 'serving' && servingPlayer === 'player') {
        serve('player');
        player.isCharging = false;
        player.power = 0;
    }
});

// Initialize
initAudio();
loadSettings();
showScreen('mainMenu');
