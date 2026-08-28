/* =============================================================
   NAV-RS — ROUTING & PATHFINDING (Dijkstra)
   ============================================================= */

// Fungsi bantu: hitung jarak Euclidean antara dua koordinat [Y, X]
function euclidean(a, b) {
    if (!a || !b || !Array.isArray(a) || !Array.isArray(b)) return 0;
    const dy = (a[0] || 0) - (b[0] || 0);
    const dx = (a[1] || 0) - (b[1] || 0);
    return Math.sqrt(dy * dy + dx * dx);
}

// Bangun struktur adjacency list dari nodes dan edges
function getAllGraphNodes(nodes) {
    const nodeMap = {};
    if (Array.isArray(nodes)) {
        nodes.forEach(n => {
            if (n && n.id && n.coords) nodeMap[n.id] = n.coords;
        });
    }
    if (typeof rooms !== "undefined" && Array.isArray(rooms)) {
        rooms.forEach(r => {
            if (r && r.node && r.coords) nodeMap[r.node] = r.coords;
        });
    }
    return Object.keys(nodeMap).map(id => ({ id: id, coords: nodeMap[id] }));
}

function buildAdjacencyList(nodes, edges) {
    const coordMap = {};
    const adj = {};

    if (!Array.isArray(edges)) {
        return { adj, coordMap };
    }

    const allNodes = getAllGraphNodes(nodes);

    allNodes.forEach(n => {
        if (n && n.id && n.coords) {
            coordMap[n.id] = n.coords;
            adj[n.id] = [];
        }
    });

    edges.forEach(([a, b]) => {
        if (coordMap[a] && coordMap[b] && adj[a] && adj[b]) {
            const cost = euclidean(coordMap[a], coordMap[b]);
            adj[a].push({ to: b, cost: cost });
            adj[b].push({ to: a, cost: cost });
        }
    });

    return { adj, coordMap };
}

// Otomatis sambungkan node / pulau terisolasi ke node terdekat di lantai yang sama (atau ke node tangga)
function autoBridgeIsolatedNodes(adj, coordMap, startId, endId) {
    if (!adj || !coordMap || !startId || !endId) return;

    // 1. Temukan semua node yang dapat dijangkau dari startId (Komponen Utama)
    const visitedFromStart = {};
    const queue = [startId];
    visitedFromStart[startId] = true;
    while (queue.length > 0) {
        const curr = queue.shift();
        if (Array.isArray(adj[curr])) {
            adj[curr].forEach(n => {
                if (!visitedFromStart[n.to]) {
                    visitedFromStart[n.to] = true;
                    queue.push(n.to);
                }
            });
        }
    }

    // Jika endId sudah terhubung dengan startId, tidak perlu perbaikan jembatan
    if (visitedFromStart[endId]) return;

    // 2. Temukan seluruh pulau node yang terhubung dengan endId
    const visitedFromEnd = {};
    const endQueue = [endId];
    visitedFromEnd[endId] = true;
    while (endQueue.length > 0) {
        const curr = endQueue.shift();
        if (Array.isArray(adj[curr])) {
            adj[curr].forEach(n => {
                if (!visitedFromEnd[n.to]) {
                    visitedFromEnd[n.to] = true;
                    endQueue.push(n.to);
                }
            });
        }
    }

    const endNodes = Object.keys(visitedFromEnd);
    const startNodes = Object.keys(visitedFromStart);

    let bestPair = null;
    let minDist = Infinity;

    endNodes.forEach(eId => {
        if (!coordMap[eId]) return;
        const eFloor = getNodeFloor(eId);

        // A. Coba hubungkan ke node komponen startNodes di lantai yang sama
        startNodes.forEach(sId => {
            if (!coordMap[sId]) return;
            const sFloor = getNodeFloor(sId);
            if (eFloor === sFloor) {
                const d = euclidean(coordMap[eId], coordMap[sId]);
                if (d < minDist) {
                    minDist = d;
                    bestPair = { a: eId, b: sId };
                }
            }
        });

        // B. Jika pulau berada di Lt 2, coba hubungkan ke N_TANGGA_2
        if (eFloor === 2 && coordMap["N_TANGGA_2"] && visitedFromStart["N_TANGGA_2"]) {
            const d = euclidean(coordMap[eId], coordMap["N_TANGGA_2"]);
            if (d < minDist) {
                minDist = d;
                bestPair = { a: eId, b: "N_TANGGA_2" };
            }
        }

        // C. Jika pulau berada di Lt 1, coba hubungkan ke N_TANGGA_1
        if (eFloor === 1 && coordMap["N_TANGGA_1"] && visitedFromStart["N_TANGGA_1"]) {
            const d = euclidean(coordMap[eId], coordMap["N_TANGGA_1"]);
            if (d < minDist) {
                minDist = d;
                bestPair = { a: eId, b: "N_TANGGA_1" };
            }
        }
    });

    if (bestPair) {
        const cost = minDist;
        if (!adj[bestPair.a]) adj[bestPair.a] = [];
        if (!adj[bestPair.b]) adj[bestPair.b] = [];
        adj[bestPair.a].push({ to: bestPair.b, cost: cost });
        adj[bestPair.b].push({ to: bestPair.a, cost: cost });
        console.log(`[ROUTER] Auto-bridged disconnected graph component ${bestPair.a} ➔ ${bestPair.b} (cost: ${cost.toFixed(1)})`);
    }
}


// Implementasi Algoritma Dijkstra untuk mencari jalur terpendek
function dijkstra(adj, startId, endId, coordMap) {
    if (!adj || !startId || !endId || !adj[startId] || !adj[endId]) {
        console.warn(`Node awal (${startId}) atau node tujuan (${endId}) tidak valid.`);
        return [];
    }

    // Pass 1: Coba Dijkstra standar
    let path = runDijkstraCore(adj, startId, endId);
    if (path.length > 0) return path;

    // Pass 2: Jika tidak ada rute (terputus), sambungkan node terisolasi secara otomatis
    if (coordMap) {
        autoBridgeIsolatedNodes(adj, coordMap, startId, endId);
        path = runDijkstraCore(adj, startId, endId);
        if (path.length > 0) return path;
    }

    console.warn(`Tidak ada rute dari ${startId} ke ${endId}`);
    return [];
}

function runDijkstraCore(adj, startId, endId) {
    const dist = {};
    const prev = {};
    const visited = {};

    Object.keys(adj).forEach(id => {
        dist[id] = Infinity;
        prev[id] = null;
        visited[id] = false;
    });
    dist[startId] = 0;

    while (true) {
        let current = null;
        let minDist = Infinity;
        Object.keys(adj).forEach(id => {
            if (!visited[id] && dist[id] < minDist) {
                minDist = dist[id];
                current = id;
            }
        });

        if (current === null || current === endId) break;

        visited[current] = true;

        if (Array.isArray(adj[current])) {
            adj[current].forEach(neighbor => {
                if (visited[neighbor.to]) return;

                const newDist = dist[current] + neighbor.cost;
                if (newDist < dist[neighbor.to]) {
                    dist[neighbor.to] = newDist;
                    prev[neighbor.to] = current;
                }
            });
        }
    }

    if (dist[endId] === Infinity) {
        return [];
    }

    const path = [];
    let step = endId;
    while (step !== null && prev[step] !== undefined) {
        path.unshift(step);
        if (step === startId) break;
        step = prev[step];
    }

    return path;
}


// Fungsi bantu: dapatkan nomor lantai (1 atau 2) dari suatu nodeId
function getNodeFloor(nodeId) {
    if (!nodeId) return 1;
    if (typeof rooms !== "undefined" && Array.isArray(rooms)) {
        const r = rooms.find(item => item && item.node === nodeId);
        if (r && r.floor !== undefined) return parseInt(r.floor, 10);
    }
    if (typeof corridorNodes !== "undefined" && Array.isArray(corridorNodes)) {
        const n = corridorNodes.find(item => item && item.id === nodeId);
        if (n) {
            if (n.floor !== undefined) return parseInt(n.floor, 10);
            if (n.id && (n.id.includes("_LT2") || n.id.includes("TANGGA_2") || n.id.includes("LT2_"))) return 2;
        }
    }
    if (typeof nodeId === "string" && (nodeId.includes("_LT2") || nodeId.includes("TANGGA_2") || nodeId.includes("LT2_"))) return 2;
    return 1;
}

// Fungsi utama untuk mencari rute terpendek antar node
function findShortestRoute(fromNodeId, toNodeId) {
    const detailed = findShortestRouteDetailed(fromNodeId, toNodeId);
    return detailed ? detailed.routeCoords : [];
}

// Detail rute terpendek termasuk metadata lantai dan segmen per-lantai
function findShortestRouteDetailed(fromNodeId, toNodeId) {
    if (!fromNodeId || !toNodeId || typeof corridorNodes === "undefined" || typeof corridorEdges === "undefined") {
        return { pathNodes: [], routeCoords: [], floorSegments: {}, transitions: [] };
    }

    const { adj, coordMap } = buildAdjacencyList(corridorNodes, corridorEdges);
    if (!coordMap[fromNodeId] || !coordMap[toNodeId]) {
        return { pathNodes: [], routeCoords: [], floorSegments: {}, transitions: [] };
    }

    const startFloor = getNodeFloor(fromNodeId);
    const endFloor = getNodeFloor(toNodeId);

    // ─── KASUS 1: LANTAI SAMA (contoh: Lt 1 ➔ Lt 1, atau Lt 2 ➔ Lt 2) ───
    if (startFloor === endFloor) {
        let pathIds = dijkstra(adj, fromNodeId, toNodeId, coordMap);
        if (!pathIds || pathIds.length === 0) {
            // Straight line fallback jika graf terputus di lantai yang sama
            pathIds = [fromNodeId, toNodeId];
        }

        const pathNodes = pathIds.map(id => ({
            id: id,
            coords: coordMap[id] || [1000, 2000],
            floor: startFloor
        })).filter(n => Array.isArray(n.coords));

        const routeCoords = pathNodes.map(n => n.coords);
        const floorSegments = {};
        floorSegments[startFloor] = [routeCoords];

        return { pathNodes, routeCoords, floorSegments, transitions: [] };
    }

    // ─── KASUS 2: BEDA LANTAI (contoh: Lt 1 ➔ Lt 2 atau Lt 2 ➔ Lt 1) ───
    // Tentukan ID node tangga untuk lantai asal dan lantai tujuan
    let stairStartId = (startFloor === 1) ? "N_TANGGA_1" : "N_TANGGA_2";
    let stairEndId = (endFloor === 2) ? "N_TANGGA_2" : "N_TANGGA_1";

    // Cari node tangga terdekat jika ID default tidak tersedia di coordMap
    if (!coordMap[stairStartId]) {
        const found = Object.keys(coordMap).find(id => getNodeFloor(id) === startFloor && (id.includes("TANGGA") || id.includes("LIFT")));
        if (found) stairStartId = found;
    }
    if (!coordMap[stairEndId]) {
        const found = Object.keys(coordMap).find(id => getNodeFloor(id) === endFloor && (id.includes("TANGGA") || id.includes("LIFT")));
        if (found) stairEndId = found;
    }

    // 1. FASA A (Lantai Asal): Hitung rute dari fromNodeId ke stairStartId di startFloor
    let seg1Ids = dijkstra(adj, fromNodeId, stairStartId, coordMap);
    if (!seg1Ids || seg1Ids.length === 0) {
        seg1Ids = [fromNodeId, stairStartId];
    }

    // 2. FASA B (Lantai Tujuan): Hitung rute dari stairEndId ke toNodeId di endFloor
    let seg2Ids = dijkstra(adj, stairEndId, toNodeId, coordMap);
    if (!seg2Ids || seg2Ids.length === 0) {
        seg2Ids = [stairEndId, toNodeId];
    }

    // 3. Ekstrak koordinat node untuk masing-masing segmen lantai
    const seg1Nodes = seg1Ids.map(id => ({
        id: id,
        coords: coordMap[id] || [1000, 2000],
        floor: startFloor
    })).filter(n => Array.isArray(n.coords));

    const seg2Nodes = seg2Ids.map(id => ({
        id: id,
        coords: coordMap[id] || [1000, 2000],
        floor: endFloor
    })).filter(n => Array.isArray(n.coords));

    const seg1Coords = seg1Nodes.map(n => n.coords);
    const seg2Coords = seg2Nodes.map(n => n.coords);

    const floorSegments = {};
    if (seg1Coords.length > 0) floorSegments[startFloor] = [seg1Coords];
    if (seg2Coords.length > 0) floorSegments[endFloor] = [seg2Coords];

    const stairStartCoords = coordMap[stairStartId] || [1090.5, 2111.1];
    const stairEndCoords = coordMap[stairEndId] || [1090.5, 2111.1];

    const transitions = [{
        fromNode: stairStartId,
        toNode: stairEndId,
        fromFloor: startFloor,
        toFloor: endFloor,
        coords: stairStartCoords,
        targetCoords: stairEndCoords
    }];

    const pathNodes = seg1Nodes.concat(seg2Nodes);
    const routeCoords = seg1Coords.concat(seg2Coords);

    console.log(`[MULTI-FLOOR ROUTE] Lt. ${startFloor} (${fromNodeId} ➔ ${stairStartId}) + Tangga ➔ Lt. ${endFloor} (${stairEndId} ➔ ${toNodeId})`);

    return { pathNodes, routeCoords, floorSegments, transitions };
}


if (typeof window !== "undefined") {
    if (!window.NavRS) window.NavRS = {};
    window.NavRS.getNodeFloor = getNodeFloor;
    window.NavRS.findShortestRouteDetailed = findShortestRouteDetailed;
    window.getNodeFloor = getNodeFloor;
    window.findShortestRouteDetailed = findShortestRouteDetailed;
}


