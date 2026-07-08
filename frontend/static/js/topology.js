const container = document.getElementById('network-map');
let nodes = new vis.DataSet([]);
let edges = new vis.DataSet([]);

const data = { nodes: nodes, edges: edges };

const options = {
    nodes: {
        shape: 'image',
        size: 28, // Slightly larger to make the clip art pop
        font: { size: 11, color: '#94a3b8', multi: 'html' },
        borderWidth: 3,
        shadow: true,
        shapeProperties: {
            useBorderWithImage: true // Keeps the Green/Red status rings working
        }
    },
    edges: { 
        width: 2, 
        color: '#475569',
        smooth: { type: 'continuous' }
    },
    physics: { 
        barnesHut: { gravitationalConstant: -2500, springLength: 120 } 
    }
};

const network = new vis.Network(container, data, options);

// --- CLIP ART CDN MAPPING ---
// Using Icons8 PNGs to bypass SVG Canvas/CORS restrictions
const iconMap = {
    "Gateway": "https://img.icons8.com/color/96/000000/router.png",
    "Host": "https://img.icons8.com/color/96/000000/server.png",
    "Apple": "https://img.icons8.com/color/96/000000/iphone.png",
    "Espressif (ESP32)": "https://img.icons8.com/color/96/000000/microchip.png",
    "Raspberry Pi Foundation": "https://img.icons8.com/color/96/000000/raspberry-pi.png",
    "Generic": "https://img.icons8.com/color/96/000000/computer.png"
};

function getDeviceIcon(device) {
    // 1. Identify Core Infrastructure
    if (device.ip === "192.168.8.1" || device.hostname.toLowerCase().includes("router")) {
        return iconMap["Gateway"];
    }
    if (device.hostname.toLowerCase().includes("host") || device.hostname.toLowerCase().includes("core server")) {
        return iconMap["Host"];
    }
    
    // 2. Map based on Hardware Vendor
    if (iconMap[device.vendor]) {
        return iconMap[device.vendor];
    }
    
    // 3. Fallback to Generic PC icon
    return iconMap["Generic"];
}

function updateTopology(inventory) {
    // 1. Ensure the Main Gateway is always drawn
    if (!nodes.get('gateway')) {
        nodes.add({ 
            id: 'gateway', 
            label: '<b>Main Gateway</b>\n192.168.8.1', 
            shape: 'image',
            image: iconMap["Gateway"],
            size: 35, 
            color: { border: '#3b82f6', background: '#ffffff' } // Blue border for gateway
        });
    }

    // 2. Loop through scanned inventory
    inventory.forEach(dev => {
        // Skip adding the gateway twice if the scanner picks it up
        if (dev.ip === "192.168.8.1") return; 

        // Set Red or Green status ring
        const nodeColor = dev.status === 'ONLINE' ? '#10b981' : '#ef4444'; 
        const deviceIcon = getDeviceIcon(dev);
        
        if (!nodes.get(dev.mac)) {
            // Create a new node with the Clip Art
            nodes.add({
                id: dev.mac,
                label: `<b>${dev.hostname}</b>\n${dev.ip}`,
                title: `Vendor: ${dev.vendor}\nStatus: ${dev.status}\nSeen: ${dev.last_seen}`,
                shape: 'image',
                image: deviceIcon,
                color: { border: nodeColor, background: '#ffffff' } 
            });
            
            // Connect it to the gateway
            edges.add({ id: `e_${dev.mac}`, from: 'gateway', to: dev.mac });
            
        } else {
            // Update existing node's color if it goes offline/online
            nodes.update({ 
                id: dev.mac, 
                color: { border: nodeColor, background: '#ffffff' } 
            });
        }
    });
}