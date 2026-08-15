#!/usr/bin/env python3
"""
BTEB Academic Hub & Admin System Launcher
Starts the backend Python server and serves the responsive website.
"""
import os
import sys
import subprocess

if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    server_py = os.path.join(base_dir, "python", "server.py")
    
    if not os.path.exists(server_py):
        print(f"Error: Server script not found at {server_py}")
        sys.exit(1)
        
    print("Starting BTEB Academic Portal & Admin Control Center...")
    try:
        subprocess.run([sys.executable, server_py])
    except KeyboardInterrupt:
        print("\nServer stopped.")
