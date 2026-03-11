const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

// Serve the frontend files from the 'public' directory
app.use(express.static(path.join(__dirname, 'public')));

const colors = { cyan: '\x1b[36m', green: '\x1b[32m', yellow: '\x1b[33m', red: '\x1b[31m', reset: '\x1b[0m' };

// --- IN-MEMORY DATABASE (No installation required) ---
let telemetryData = [];

// Telemetry POST API
app.post('/api/telemetry', (req, res) => {
    try {
        const { entropyScore, isBreached, timeToCrack } = req.body;
        
        // Save the data to our temporary array instead of MongoDB
        telemetryData.push({ entropyScore, isBreached, timeToCrack, timestamp: new Date() });
        
        console.log(`${colors.cyan}[API]${colors.reset} Scan logged: Entropy ${entropyScore} | Breached: ${isBreached}`);
        res.status(201).json({ message: "Success" });
    } catch (err) {
        res.status(500).json({ error: "Failed to log" });
    }
});

// Admin Stats GET API
app.get('/api/stats', (req, res) => {
    try {
        const totalScans = telemetryData.length;
        const breachedCount = telemetryData.filter(record => record.isBreached).length;
        
        const totalEntropy = telemetryData.reduce((acc, curr) => acc + curr.entropyScore, 0);
        const avgEntropy = totalScans > 0 ? (totalEntropy / totalScans) : 0;
        
        res.json({ 
            totalScans, 
            breachedCount, 
            safeCount: totalScans - breachedCount, 
            avgEntropy: Math.round(avgEntropy) 
        });
    } catch (err) {
        res.status(500).json({ error: "Stats failed" });
    }
});

// Serve Admin Dashboard
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// Boot Sequence
const PORT = 5000;

console.clear();
console.log(`${colors.cyan}==========================================${colors.reset}`);
console.log(`${colors.cyan}   SENTINEL BACKEND SYSTEM INITIALIZING   ${colors.reset}`);
console.log(`${colors.cyan}==========================================${colors.reset}`);

// Start server directly without waiting for a database
app.listen(PORT, () => {
    console.log(`${colors.green}[+] Database:${colors.reset} In-Memory Storage Active (No local DB required)`);
    console.log(`${colors.green}[+] Frontend UI:${colors.reset} http://localhost:${PORT}`);
    console.log(`${colors.yellow}[i] Admin Panel:${colors.reset} http://localhost:${PORT}/admin`);
    console.log(`${colors.cyan}==========================================${colors.reset}\n`);
});