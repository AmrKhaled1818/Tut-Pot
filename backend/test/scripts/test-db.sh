#!/bin/bash
# test-db.sh - Manage PostgreSQL test database
# Usage: ./test-db.sh [start|stop|check]

set -e

# Load environment variables from .env.test
if [ -f .env.test ]; then
  TEMP_ENV=$(mktemp)
  tr -d '\r' < .env.test > "$TEMP_ENV"
  set -a
  source "$TEMP_ENV"
  set +a
  rm -f "$TEMP_ENV"
fi

CONTAINER_NAME="tutpot-postgres-test"
DB_PORT=${DB_PORT:-5432}
DB_PASSWORD=${DB_PASSWORD:-testpass}
DB_DATABASE=${DB_DATABASE:-bytebattle_test}

# Check if PostgreSQL is accessible on a port
check_postgres() {
  local port=$1
  pg_isready -h localhost -p "$port" -q 2>/dev/null || nc -z localhost "$port" 2>/dev/null
}

# Start PostgreSQL
start_postgres() {
  echo "🐘 Starting PostgreSQL for testing..."

  # Check if already running
  if check_postgres "$DB_PORT"; then
    echo "✅ PostgreSQL is already running on port $DB_PORT"
    return 0
  fi

  # Check if Docker is installed
  if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed and no PostgreSQL found on port $DB_PORT."
    echo ""
    echo "Options:"
    echo "  1. Install Docker and run this script again"
    echo "  2. Install PostgreSQL locally"
    exit 1
  fi

  # Check if container exists
  if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    if docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
      echo "✅ PostgreSQL container is already running."
    else
      echo "🔄 Starting existing PostgreSQL container..."
      docker start "$CONTAINER_NAME"
      echo "✅ PostgreSQL container started."
    fi
  else
    # Create new container
    echo "📦 Creating new PostgreSQL container..."
    docker run -d \
      --name "$CONTAINER_NAME" \
      -e POSTGRES_PASSWORD="$DB_PASSWORD" \
      -e POSTGRES_DB="$DB_DATABASE" \
      -p "${DB_PORT}:5432" \
      postgres:15-alpine

    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 3

    # Wait for PostgreSQL to be ready
    MAX_RETRIES=30
    RETRY_COUNT=0
    while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
      if docker exec "$CONTAINER_NAME" pg_isready -U postgres -q 2>/dev/null; then
        echo "✅ PostgreSQL is ready!"
        break
      fi
      RETRY_COUNT=$((RETRY_COUNT + 1))
      sleep 1
    done

    if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
      echo "❌ PostgreSQL failed to start in time."
      exit 1
    fi
  fi

  echo ""
  echo "📋 Connection details:"
  echo "   Host: localhost"
  echo "   Port: $DB_PORT"
  echo "   Database: $DB_DATABASE"
  echo "   User: postgres"
  echo ""
  echo "🎉 Ready for tests!"
}

# Stop PostgreSQL
stop_postgres() {
  echo "🛑 Stopping PostgreSQL..."

  if docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    docker stop "$CONTAINER_NAME"
    echo "✅ PostgreSQL stopped."
  else
    echo "ℹ️  PostgreSQL container is not running."
  fi
}

# Check PostgreSQL status
check_status() {
  echo "🔍 Checking PostgreSQL connection..."
  echo "   Host: localhost"
  echo "   Port: $DB_PORT"
  echo "   Database: $DB_DATABASE"
  echo "   User: postgres"

  if check_postgres "$DB_PORT"; then
    echo "✅ PostgreSQL is ready!"
    exit 0
  else
    echo "❌ PostgreSQL is not accessible on port $DB_PORT"
    echo ""
    echo "Start it with: npm run test:db:start"
    exit 1
  fi
}

# Main command handler
case "${1:-}" in
  start)
    start_postgres
    ;;
  stop)
    stop_postgres
    ;;
  check)
    check_status
    ;;
  *)
    echo "Usage: $0 {start|stop|check}"
    echo ""
    echo "Commands:"
    echo "  start  - Start PostgreSQL test database"
    echo "  stop   - Stop PostgreSQL test database"
    echo "  check  - Check if PostgreSQL is running"
    exit 1
    ;;
esac
