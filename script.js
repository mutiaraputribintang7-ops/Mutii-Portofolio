     // --- 1. SETTING WEB AUDIO API (EFEK SUARA RETRO 8-BIT) ---
        let audioCtx = null;
        let soundEnabled = true;

        function initAudio() {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
        }

        function playSound(type) {
            if (!soundEnabled) return;
            initAudio();
            if (!audioCtx) return;

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);

            const now = audioCtx.currentTime;

            if (type === 'move') {
                osc.type = 'square';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(80, now + 0.05);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.05);
                osc.start(now);
                osc.stop(now + 0.05);
            } else if (type === 'rotate') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(440, now + 0.08);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (type === 'drop') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(120, now);
                osc.frequency.linearRampToValueAtTime(40, now + 0.1);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.1);
            } else if (type === 'clear') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(300, now);
                osc.frequency.setValueAtTime(400, now + 0.08);
                osc.frequency.setValueAtTime(600, now + 0.16);
                gain.gain.setValueAtTime(0.12, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
                osc.start(now);
                osc.stop(now + 0.25);
            } else if (type === 'gameover') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.linearRampToValueAtTime(50, now + 0.5);
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
                osc.start(now);
                osc.stop(now + 0.5);
            }
        }

        // --- 2. ANIMASI KELOPAK SAKURA BG ---
        const sakuraCanvas = document.getElementById('sakura-bg');
        const sakuraCtx = sakuraCanvas.getContext('2d');
        let petals = [];

        function resizeSakuraCanvas() {
            sakuraCanvas.width = window.innerWidth;
            sakuraCanvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resizeSakuraCanvas);
        resizeSakuraCanvas();

        class Petal {
            constructor() {
                this.x = Math.random() * sakuraCanvas.width;
                this.y = Math.random() * sakuraCanvas.height - sakuraCanvas.height;
                this.size = Math.random() * 6 + 4;
                this.speedY = Math.random() * 1 + 0.5;
                this.speedX = Math.random() * 1 - 0.5;
                this.angle = Math.random() * 360;
                this.spin = Math.random() * 2 - 1;
                this.color = ['#fbcfe8', '#f472b6', '#f43f5e', '#ffffff'][Math.floor(Math.random() * 4)];
            }
            update() {
                this.y += this.speedY;
                this.x += this.speedX + Math.sin(this.y * 0.01);
                this.angle += this.spin;

                if (this.y > sakuraCanvas.height) {
                    this.y = -10;
                    this.x = Math.random() * sakuraCanvas.width;
                }
            }
            draw() {
                sakuraCtx.save();
                sakuraCtx.translate(this.x, this.y);
                sakuraCtx.rotate((this.angle * Math.PI) / 180);
                sakuraCtx.fillStyle = this.color;
                sakuraCtx.beginPath();
                sakuraCtx.ellipse(0, 0, this.size, this.size / 2, 0, 0, Math.PI * 2);
                sakuraCtx.fill();
                sakuraCtx.restore();
            }
        }

        for (let i = 0; i < 25; i++) {
            petals.push(new Petal());
        }

        function animateSakura() {
            sakuraCtx.clearRect(0, 0, sakuraCanvas.width, sakuraCanvas.height);
            petals.forEach(p => {
                p.update();
                p.draw();
            });
            requestAnimationFrame(animateSakura);
        }
        animateSakura();

        // --- 3. LOGIKA TETRIS ---
        const canvas = document.getElementById('tetris');
        const ctx = canvas.getContext('2d');
        const nextCanvas = document.getElementById('next');
        const nextCtx = nextCanvas.getContext('2d');
        const holdCanvas = document.getElementById('hold');
        const holdCtx = holdCanvas.getContext('2d');

        const COLS = 10;
        const ROWS = 20;

        function getBlockSize() {
            return canvas.width / COLS;
        }

        const PALETTE = {
            0: null,
            'I': { main: '#f472b6', light: '#fbcfe8', dark: '#db2777' },
            'J': { main: '#38bdf8', light: '#bae6fd', dark: '#0284c7' },
            'L': { main: '#fb923c', light: '#ffedd5', dark: '#ea580c' },
            'O': { main: '#facc15', light: '#fef08a', dark: '#ca8a04' },
            'S': { main: '#4ade80', light: '#bbf7d0', dark: '#16a34a' },
            'T': { main: '#c084fc', light: '#f3e8ff', dark: '#9333ea' },
            'Z': { main: '#f43f5e', light: '#fecdd3', dark: '#e11d48' }
        };

        const PIECES = {
            'I': [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]],
            'J': [[1,0,0], [1,1,1], [0,0,0]],
            'L': [[0,0,1], [1,1,1], [0,0,0]],
            'O': [[1,1], [1,1]],
            'S': [[0,1,1], [1,1,0], [0,0,0]],
            'T': [[0,1,0], [1,1,1], [0,0,0]],
            'Z': [[1,1,0], [0,1,1], [0,0,0]]
        };

        let grid = createGrid();
        let score = 0;
        let level = 1;
        let linesCleared = 0;
        let gameOver = false;
        let isPaused = false;

        let currentPiece = null;
        let nextPiece = null;
        let holdPiece = null;
        let canHold = true;

        let dropCounter = 0;
        let dropInterval = 1000;
        let lastTime = 0;

        function createGrid() {
            return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
        }

        class Piece {
            constructor(type) {
                this.type = type;
                this.shape = PIECES[type];
                this.color = PALETTE[type];
                this.x = Math.floor(COLS / 2) - Math.ceil(this.shape[0].length / 2);
                this.y = 0;
            }
        }

        function getRandomPiece() {
            const types = Object.keys(PIECES);
            const rand = types[Math.floor(Math.random() * types.length)];
            return new Piece(rand);
        }

        function drawBlock(context, x, y, colorObj, size) {
            if (!colorObj) return;

            const px = x * size;
            const py = y * size;

            context.fillStyle = colorObj.main;
            context.fillRect(px, py, size, size);

            context.fillStyle = colorObj.light;
            context.fillRect(px, py, size, 2);
            context.fillRect(px, py, 2, size);

            context.fillStyle = colorObj.dark;
            context.fillRect(px, py + size - 2, size, 2);
            context.fillRect(px + size - 2, py, 2, size);

            context.fillStyle = '#ffffff';
            context.fillRect(px + 3, py + 3, 2, 2);
        }

        function drawGrid() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const blockSize = getBlockSize();

            ctx.strokeStyle = '#fce7f3';
            ctx.lineWidth = 1;
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    ctx.strokeRect(c * blockSize, r * blockSize, blockSize, blockSize);
                    if (grid[r][c]) {
                        drawBlock(ctx, c, r, grid[r][c], blockSize);
                    }
                }
            }
        }

        function drawPiece(context, piece) {
            if (!piece) return;
            const blockSize = getBlockSize();
            piece.shape.forEach((row, r) => {
                row.forEach((value, c) => {
                    if (value) {
                        drawBlock(context, piece.x + c, piece.y + r, piece.color, blockSize);
                    }
                });
            });
        }

        function drawGhostPiece() {
            if (!currentPiece) return;
            const blockSize = getBlockSize();
            let ghostY = currentPiece.y;
            while (!collide(grid, { ...currentPiece, y: ghostY + 1 })) {
                ghostY++;
            }

            currentPiece.shape.forEach((row, r) => {
                row.forEach((value, c) => {
                    if (value) {
                        const px = (currentPiece.x + c) * blockSize;
                        const py = (ghostY + r) * blockSize;
                        ctx.strokeStyle = currentPiece.color.main;
                        ctx.lineWidth = 2;
                        ctx.strokeRect(px + 2, py + 2, blockSize - 4, blockSize - 4);
                    }
                });
            });
        }

        function drawPreview(context, piece) {
            context.clearRect(0, 0, context.canvas.width, context.canvas.height);
            if (!piece) return;

            const size = context.canvas.width / 5;
            const offsetX = (context.canvas.width / size - piece.shape[0].length) / 2;
            const offsetY = (context.canvas.height / size - piece.shape.length) / 2;

            piece.shape.forEach((row, r) => {
                row.forEach((value, c) => {
                    if (value) {
                        drawBlock(context, c + offsetX, r + offsetY, piece.color, size);
                    }
                });
            });
        }

        function collide(board, piece) {
            for (let r = 0; r < piece.shape.length; r++) {
                for (let c = 0; c < piece.shape[r].length; c++) {
                    if (piece.shape[r][c]) {
                        const newX = piece.x + c;
                        const newY = piece.y + r;
                        if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
                        if (newY >= 0 && board[newY][newX]) return true;
                    }
                }
            }
            return false;
        }

        function merge(board, piece) {
            piece.shape.forEach((row, r) => {
                row.forEach((value, c) => {
                    if (value && piece.y + r >= 0) {
                        board[piece.y + r][piece.x + c] = piece.color;
                    }
                });
            });
        }

        function rotate(matrix, dir) {
            const result = matrix.map((_, i) => matrix.map(col => col[i]));
            return dir > 0 ? result.map(row => row.reverse()) : result.reverse();
        }

        function playerRotate(dir) {
            if (gameOver || isPaused) return;
            const pos = currentPiece.x;
            let offset = 1;
            const originalShape = currentPiece.shape;
            currentPiece.shape = rotate(currentPiece.shape, dir);

            while (collide(grid, currentPiece)) {
                currentPiece.x += offset;
                offset = -(offset + (offset > 0 ? 1 : -1));
                if (offset > currentPiece.shape[0].length) {
                    currentPiece.shape = originalShape;
                    currentPiece.x = pos;
                    return;
                }
            }
            playSound('rotate');
        }

        function playerMove(dir) {
            if (gameOver || isPaused) return;
            currentPiece.x += dir;
            if (collide(grid, currentPiece)) {
                currentPiece.x -= dir;
            } else {
                playSound('move');
            }
        }

        function playerDrop() {
            if (gameOver || isPaused) return;
            currentPiece.y++;
            if (collide(grid, currentPiece)) {
                currentPiece.y--;
                merge(grid, currentPiece);
                playSound('drop');
                clearLines();
                spawnPiece();
            }
            dropCounter = 0;
        }

        function playerHardDrop() {
            if (gameOver || isPaused) return;
            while (!collide(grid, currentPiece)) {
                currentPiece.y++;
            }
            currentPiece.y--;
            merge(grid, currentPiece);
            playSound('drop');
            clearLines();
            spawnPiece();
            dropCounter = 0;
        }

        function playerHold() {
            if (!canHold || gameOver || isPaused) return;
            if (!holdPiece) {
                holdPiece = new Piece(currentPiece.type);
                spawnPiece();
            } else {
                const temp = currentPiece.type;
                currentPiece = new Piece(holdPiece.type);
                holdPiece = new Piece(temp);
            }
            canHold = false;
            playSound('rotate');
            drawPreview(holdCtx, holdPiece);
        }

        function clearLines() {
            let lines = 0;
            outer: for (let r = ROWS - 1; r >= 0; r--) {
                for (let c = 0; c < COLS; c++) {
                    if (!grid[r][c]) continue outer;
                }
                const row = grid.splice(r, 1)[0].fill(0);
                grid.unshift(row);
                r++;
                lines++;
            }

            if (lines > 0) {
                playSound('clear');
                linesCleared += lines;
                const lineScores = [0, 100, 300, 500, 800];
                score += lineScores[lines] * level;
                level = Math.floor(linesCleared / 10) + 1;
                dropInterval = Math.max(100, 1000 - (level - 1) * 80);

                document.getElementById('score').innerText = score;
                document.getElementById('level').innerText = level;
            }
        }

        function spawnPiece() {
            if (!nextPiece) nextPiece = getRandomPiece();
            currentPiece = nextPiece;
            nextPiece = getRandomPiece();
            canHold = true;

            drawPreview(nextCtx, nextPiece);

            if (collide(grid, currentPiece)) {
                gameOver = true;
                playSound('gameover');
                showOverlay('GAME OVER', `Skor: ${score}`);
            }
        }

        function resetGame() {
            grid = createGrid();
            score = 0;
            level = 1;
            linesCleared = 0;
            dropInterval = 1000;
            gameOver = false;
            isPaused = false;
            holdPiece = null;
            nextPiece = null;

            document.getElementById('score').innerText = '0';
            document.getElementById('level').innerText = '1';
            document.getElementById('game-overlay').classList.add('hidden');

            drawPreview(holdCtx, null);
            spawnPiece();
        }

        function showOverlay(title, msg) {
            document.getElementById('overlay-title').innerText = title;
            document.getElementById('overlay-score').innerText = msg;
            document.getElementById('game-overlay').classList.remove('hidden');
        }

        function togglePause() {
            if (gameOver) return;
            isPaused = !isPaused;
            const pauseBtn = document.getElementById('ctrl-pause');
            if (isPaused) {
                pauseBtn.innerText = 'RESUME';
                showOverlay('PAUSED', 'Game Dihentikan');
            } else {
                pauseBtn.innerText = 'PAUSE';
                document.getElementById('game-overlay').classList.add('hidden');
            }
        }

        // --- 4. GAME LOOP ---
        function update(time = 0) {
            const deltaTime = time - lastTime;
            lastTime = time;

            if (!isPaused && !gameOver) {
                dropCounter += deltaTime;
                if (dropCounter > dropInterval) {
                    playerDrop();
                }

                drawGrid();
                drawGhostPiece();
                drawPiece(ctx, currentPiece);
            }

            requestAnimationFrame(update);
        }

        // --- 5. EVENT LISTENERS ---
        document.addEventListener('keydown', e => {
            initAudio();
            if (gameOver) return;

            switch (e.code) {
                case 'ArrowLeft': playerMove(-1); break;
                case 'ArrowRight': playerMove(1); break;
                case 'ArrowDown': playerDrop(); break;
                case 'ArrowUp':
                case 'KeyX': playerRotate(1); break;
                case 'KeyZ': playerRotate(-1); break;
                case 'Space': playerHardDrop(); break;
                case 'KeyC': playerHold(); break;
                case 'KeyP': togglePause(); break;
            }
        });

        function bindBtn(id, action) {
            const btn = document.getElementById(id);
            if (!btn) return;
            const handleAction = (e) => {
                e.preventDefault();
                initAudio();
                action();
            };
            btn.addEventListener('touchstart', handleAction, { passive: false });
            btn.addEventListener('mousedown', handleAction);
        }

        bindBtn('ctrl-left', () => playerMove(-1));
        bindBtn('ctrl-right', () => playerMove(1));
        bindBtn('ctrl-down', () => playerDrop());
        bindBtn('ctrl-up', () => playerRotate(1));
        bindBtn('ctrl-rotate-cw', () => playerRotate(1));
        bindBtn('ctrl-rotate-ccw', () => playerRotate(-1));
        bindBtn('ctrl-drop', () => playerHardDrop());
        bindBtn('ctrl-hold', () => playerHold());
        bindBtn('ctrl-pause', () => togglePause());
        
        document.getElementById('btn-restart').addEventListener('click', () => resetGame());

        document.getElementById('ctrl-sound').addEventListener('click', (e) => {
            soundEnabled = !soundEnabled;
            e.target.innerText = soundEnabled ? '🔊 ON' : '🔇 OFF';
        });

        resetGame();
        update();