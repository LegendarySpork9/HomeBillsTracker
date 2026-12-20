#!/bin/bash
set -e

echo "Pulling latest changes..."
git pull

echo "Running tests..."
docker compose run --rm backend pytest

echo "Building containers..."
docker compose build

echo "Starting services..."
docker compose up -d

echo "Deployment complete."
