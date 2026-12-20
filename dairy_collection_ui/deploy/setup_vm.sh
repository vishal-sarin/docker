#!/usr/bin/env bash
set -euo pipefail

# Run on Ubuntu 22.04/24.04 Azure VM
sudo apt-get update
sudo apt-get install -y python3-venv python3-pip nginx certbot python3-certbot-nginx

sudo mkdir -p /opt/amcs-dairy
sudo chown -R "$USER":"$USER" /opt/amcs-dairy

# Copy backend folder into /opt/amcs-dairy/backend before running venv setup
cd /opt/amcs-dairy/backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Configure systemd & nginx
sudo cp /opt/amcs-dairy/deploy/amcs-backend.service /etc/systemd/system/amcs-backend.service
sudo cp /opt/amcs-dairy/deploy/nginx.conf /etc/nginx/sites-available/amcs-backend
sudo ln -sf /etc/nginx/sites-available/amcs-backend /etc/nginx/sites-enabled/amcs-backend
sudo rm -f /etc/nginx/sites-enabled/default

sudo systemctl daemon-reload
sudo systemctl enable amcs-backend
sudo systemctl restart amcs-backend
sudo nginx -t && sudo systemctl restart nginx

echo "Backend is running on port 80 via Nginx. Run 'sudo certbot --nginx -d api.yourdomain.com' to enable HTTPS."
