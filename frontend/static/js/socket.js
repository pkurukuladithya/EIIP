const socket = io();

// Connection status UI update
const dot = document.getElementById('conn-dot');
const ping = document.getElementById('conn-ping');
const statusText = document.getElementById('conn-status');

socket.on('connect', () => {
    dot.classList.replace('bg-slate-500', 'bg-green-500');
    ping.classList.add('animate-ping', 'bg-green-400');
    statusText.classList.replace('text-slate-400', 'text-green-500');
    statusText.innerHTML = statusText.innerHTML.replace('Connecting...', 'Live Stream Active');
});

socket.on('disconnect', () => {
    dot.classList.replace('bg-green-500', 'bg-red-500');
    ping.classList.remove('animate-ping');
    statusText.classList.replace('text-green-500', 'text-red-500');
    statusText.innerHTML = statusText.innerHTML.replace('Live Stream Active', 'Connection Lost');
});

// The main event loop
socket.on('network_update', (data) => {
    console.log("Stream update received:", data);
    
    // Fire all UI updates
    updateStats(data.inventory);
    updateTerminal(data.logs);
    updateChart(data.inventory);
    updateTopology(data.inventory);
});