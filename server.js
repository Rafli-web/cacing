const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 }, () => {
    console.log("✅ SERVER NYALA: Snake Server berjalan di port 8080");
});

let players = {};
let food = { x: 15, y: 15 };
const GRID_X = 40;
const GRID_Y = 30;

// Game Loop: Jalan setiap 100ms
// Game Loop: Jalan setiap 100ms
setInterval(() => {
    let playersArray = Object.keys(players);

    playersArray.forEach(id => {
        let p = players[id];
        let head = { x: p.body[0].x + p.dir.x, y: p.body[0].y + p.dir.y };

        // 1. Tembus dinding (Teleport)
        if (head.x < 0) head.x = GRID_X - 1;
        if (head.x >= GRID_X) head.x = 0;
        if (head.y < 0) head.y = GRID_Y - 1;
        if (head.y >= GRID_Y) head.y = 0;

        // 2. CEK TABRAKAN (Collision Detection)
        playersArray.forEach(otherId => {
            players[otherId].body.forEach((part, index) => {
                // Jika kepala menabrak bagian tubuh mana pun (milik lawan atau diri sendiri)
                if (head.x === part.x && head.y === part.y) {
                    // Jika tabrak diri sendiri (index 0 adalah kepala, abaikan jika baru gerak)
                    // Jika tabrak orang lain
                    console.log(`💀 Player ${id} mati menabrak ${otherId}`);
                    
                    // Reset ular yang mati ke posisi awal
                    p.body = [{x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 20)}];
                    p.dir = {x: 1, y: 0}; // Reset arah
                    return; // Keluar dari loop tabrakan untuk player ini
                }
            });
        });

        p.body.unshift(head);

        // 3. Cek makan
        if (head.x === food.x && head.y === food.y) {
            food = { x: Math.floor(Math.random() * GRID_X), y: Math.floor(Math.random() * GRID_Y) };
        } else {
            p.body.pop();
        }
    });

    // Kirim data ke semua player
    const state = JSON.stringify({ type: 'update', players, food });
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) client.send(state);
    });
}, 100);

wss.on('connection', (ws) => {
    const id = Math.random().toString(36).substr(2, 9);
    console.log(`👾 Player Baru Konek: ${id}`);
    
    // Ular langsung punya arah (kekanan) supaya langsung gerak
    players[id] = {
        body: [{x: 5, y: 5}, {x: 4, y: 5}, {x: 3, y: 5}],
        dir: {x: 1, y: 0},
        color: `hsl(${Math.random() * 360}, 70%, 50%)`
    };

    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            if (data.type === 'direction' && players[id]) {
                // Cegah balik arah 180 derajat
                if (data.dir.x !== -players[id].dir.x || data.dir.y !== -players[id].dir.y) {
                    players[id].dir = data.dir;
                }
            }
        } catch (e) { console.log("Data error ignorred"); }
    });

    ws.on('close', () => {
        console.log(`🚫 Player Keluar: ${id}`);
        delete players[id];
    });
});