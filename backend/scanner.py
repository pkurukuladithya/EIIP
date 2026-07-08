from scapy.all import ARP, Ether, srp
import socket
import uuid  # <-- NEW: Used to extract the Pi's own MAC address
from datetime import datetime

class NetworkScanner:
    def __init__(self, network):
        self.network = network
        
        # --- ENTERPRISE STATIC MAPPINGS ---
        self.STATIC_IPS = {
            "192.168.8.1": "Main ISP Router"
        }
        self.STATIC_MACS = {
            "00:11:22:33:44:55": {"hostname": "John's iPhone", "vendor": "Apple"},
        }
        
        # --- NEW: Get the Pi's own network identity ---
        self.local_ip = self._get_local_ip()
        self.local_mac = self._get_local_mac()

    def _get_local_ip(self):
        """Forces the OS to reveal its active local IP address"""
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            # Doesn't actually send data, just figures out which network interface is active
            s.connect(('10.255.255.255', 1))
            ip = s.getsockname()[0]
        except Exception:
            ip = '127.0.0.1'
        finally:
            s.close()
        return ip

    def _get_local_mac(self):
        """Extracts the physical MAC address of the Raspberry Pi"""
        mac_num = hex(uuid.getnode()).replace('0x', '').upper()
        # Format it mathematically into standard XX:XX:XX:XX:XX:XX
        mac_num = mac_num.zfill(12)
        mac = ':'.join(mac_num[i: i + 2] for i in range(0, 12, 2))
        return mac

    def get_hostname(self, ip, mac):
        if ip in self.STATIC_IPS: return self.STATIC_IPS[ip]
        if mac in self.STATIC_MACS: return self.STATIC_MACS[mac]["hostname"]
        try:
            return socket.gethostbyaddr(ip)[0]
        except:
            return "Unknown Device"

    def get_vendor(self, mac):
        if mac in self.STATIC_MACS: return self.STATIC_MACS[mac]["vendor"]
        mac_prefix = mac.upper()[:8]
        vendors = {
            "B8:27:EB": "Raspberry Pi Foundation",
            "DC:A6:32": "Raspberry Pi Foundation",
            "24:6F:28": "Espressif (ESP32)",
            "30:AE:A4": "Espressif (ESP32)",
            "00:1A:11": "Google",
            "F4:0F:24": "Apple",
        }
        return vendors.get(mac_prefix, "Generic Vendor")

    def scan(self):
        logs = []
        now = datetime.now().strftime("%H:%M:%S")
        logs.append(f"[{now}] Initiating ARP sweep on {self.network}")

        arp = ARP(pdst=self.network)
        ether = Ether(dst="ff:ff:ff:ff:ff:ff")
        packet = ether / arp

        try:
            answered = srp(packet, timeout=2, verbose=False)[0]
        except Exception as e:
            logs.append(f"[{now}] Scan failed: {str(e)}")
            return [], logs

        devices = []
        
        # 1. First, inject the local host (The Raspberry Pi itself)
        devices.append({
            "ip": self.local_ip,
            "mac": self.local_mac,
            "hostname": "EIOP Core Server (Host)",
            "vendor": "Raspberry Pi Foundation"
        })
        
        # 2. Process all the other devices found on the network
        for sent, received in answered:
            # Prevent duplicating the Pi if the router accidentally echoed the packet
            if received.psrc == self.local_ip:
                continue 
                
            mac_addr = received.hwsrc.upper()
            device = {
                "ip": received.psrc,
                "mac": mac_addr,
                "hostname": self.get_hostname(received.psrc, mac_addr),
                "vendor": self.get_vendor(mac_addr)
            }
            devices.append(device)
            logs.append(f"[{now}] Detected pulse from {received.psrc} ({device['vendor']})")

        return devices, logs