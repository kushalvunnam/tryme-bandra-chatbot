// server.js - Node.js Express Server for Tryme Bandra Grocery Chatbot Platform
const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 8000;

// Serve static assets from the current directory
app.use(express.static(__dirname));

// Route for serving index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`========================================================`);
    console.log(`🚀 Tryme Bandra Grocery Platform Server running!`);
    console.log(`🔗 Local Url: http://localhost:${PORT}`);
    console.log(`========================================================`);
});
