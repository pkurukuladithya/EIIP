from flask import Flask, render_template
from flask_socketio import SocketIO
from scanner import NetworkScanner
from datetime import datetime

app = Flask(__name__, template_folder='../frontend/templates', static_folder='../frontend/static')
app.config['SECRET_KEY'] = 'eiop_secret_key'

# Force native threading to bypass Python 3.13 compatibility issues on Raspberry Pi OS
socketio = SocketIO(app, async_mode='threading', cors_allowed_origins="*")

NETWORK = "192.168.8.0/24"
scanner = NetworkScanner(NETWORK)

# In-Memory State Manager (Temporary database)
inventory = {}
recent_logs = []

def background_scan_thread():
    """Continuously scans and streams updates to the UI"""
    global inventory, recent_logs
    
    while True:
        scanned_devices, scan_logs = scanner.scan()
        now = datetime.now().strftime("%H:%M:%S")
        
        # 1. Mark all existing inventory as OFFLINE initially
        for mac in inventory:
            inventory[mac]['status'] = 'OFFLINE'
            
        # 2. Update inventory with active scanned devices
        for dev in scanned_devices:
            mac = dev['mac']
            if mac not in inventory:
                dev['first_seen'] = now
                scan_logs.append(f"[{now}] NEW DEVICE DISCOVERED: {dev['ip']} ({dev['vendor']})")
            else:
                dev['first_seen'] = inventory[mac]['first_seen']
                
            dev['last_seen'] = now
            dev['status'] = 'ONLINE'
            inventory[mac] = dev
            
        # 3. Manage logs (keep last 50)
        recent_logs.extend(scan_logs)
        recent_logs = recent_logs[-50:]
        
        # 4. Emit full state to the frontend
        socketio.emit('network_update', {
            'inventory': list(inventory.values()),
            'logs': recent_logs
        })
        
        # Pause before next sweep using socketio's non-blocking sleep
        socketio.sleep(10)

@app.route("/")
def home():
    return render_template("dashboard.html")

@socketio.on('connect')
def handle_connect():
    print("Dashboard UI connected via WebSocket.")

if __name__ == "__main__":
    # Start the continuous scanning thread
    socketio.start_background_task(background_scan_thread)
    # Run the server
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)