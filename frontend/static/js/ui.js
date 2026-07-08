// Theme Toggle Logic
const themeToggle = document.getElementById('themeToggle');
const html = document.documentElement;

themeToggle.addEventListener('click', () => {
    html.classList.toggle('dark');
});

// Update Statistics Cards
function updateStats(inventory) {
    const total = inventory.length;
    const online = inventory.filter(d => d.status === 'ONLINE').length;
    const offline = total - online;

    document.getElementById('stat-total').innerText = total;
    document.getElementById('stat-online').innerText = online;
    document.getElementById('stat-offline').innerText = offline;
}

// Update Operations Terminal
function updateTerminal(logs) {
    const feed = document.getElementById('terminal-feed');
    feed.innerHTML = ''; // Clear old logs
    logs.forEach(log => {
        let span = document.createElement('div');
        span.innerText = log;
        // Highlight new devices in yellow
        if(log.includes("NEW DEVICE")) span.classList.add("text-yellow-400");
        feed.appendChild(span);
    });
    // Auto-scroll to bottom
    feed.scrollTop = feed.scrollHeight;
}