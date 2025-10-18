#!/bin/bash
# Database initialization script for Health Guardian AI

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "${BLUE}[HEADER]${NC} $1"
}

# Default values
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-health_guardian}
DB_USER=${DB_USER:-health_guardian}
DB_PASSWORD=${DB_PASSWORD:-health_guardian_password}
ENVIRONMENT=${ENVIRONMENT:-development}

# Function to check if PostgreSQL is running
check_postgres() {
    print_status "Checking PostgreSQL connection..."
    
    if ! pg_isready -h $DB_HOST -p $DB_PORT -U $DB_USER > /dev/null 2>&1; then
        print_error "PostgreSQL is not running or not accessible at $DB_HOST:$DB_PORT"
        print_error "Please ensure PostgreSQL is running and accessible"
        exit 1
    fi
    
    print_status "PostgreSQL is running and accessible"
}

# Function to create database if it doesn't exist
create_database() {
    print_status "Creating database if it doesn't exist..."
    
    # Check if database exists
    if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
        print_warning "Database '$DB_NAME' already exists"
    else
        print_status "Creating database '$DB_NAME'..."
        createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME
        print_status "Database '$DB_NAME' created successfully"
    fi
}

# Function to run migrations
run_migrations() {
    print_status "Running database migrations..."
    
    # Check if migrations table exists
    if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1 FROM information_schema.tables WHERE table_name = 'migrations';" | grep -q "1 row"; then
        print_status "Migrations table exists"
    else
        print_status "Creating migrations table..."
        psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "
            CREATE TABLE IF NOT EXISTS migrations (
                id SERIAL PRIMARY KEY,
                filename VARCHAR(255) NOT NULL UNIQUE,
                executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        "
    fi
    
    # Run migrations
    for migration_file in database/migrations/*.sql; do
        if [ -f "$migration_file" ]; then
            filename=$(basename "$migration_file")
            
            # Check if migration has already been executed
            if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1 FROM migrations WHERE filename = '$filename';" | grep -q "1 row"; then
                print_warning "Migration '$filename' already executed, skipping"
            else
                print_status "Executing migration '$filename'..."
                psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$migration_file"
                
                # Record migration
                psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "INSERT INTO migrations (filename) VALUES ('$filename');"
                print_status "Migration '$filename' executed successfully"
            fi
        fi
    done
}

# Function to create database user if it doesn't exist
create_user() {
    print_status "Creating database user if it doesn't exist..."
    
    # Check if user exists
    if psql -h $DB_HOST -p $DB_PORT -U postgres -c "SELECT 1 FROM pg_roles WHERE rolname = '$DB_USER';" | grep -q "1 row"; then
        print_warning "User '$DB_USER' already exists"
    else
        print_status "Creating user '$DB_USER'..."
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';"
        psql -h $DB_HOST -p $DB_PORT -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
        print_status "User '$DB_USER' created successfully"
    fi
}

# Function to verify database setup
verify_setup() {
    print_status "Verifying database setup..."
    
    # Check if all tables exist
    tables=("users" "user_roles" "family_members" "devices" "health_metrics" "risk_assessments" "ai_predictions" "recommendations" "notifications" "device_sync_logs" "health_insights" "doctor_patients" "medical_records" "audit_logs" "security_events")
    
    for table in "${tables[@]}"; do
        if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1 FROM information_schema.tables WHERE table_name = '$table';" | grep -q "1 row"; then
            print_status "Table '$table' exists"
        else
            print_error "Table '$table' does not exist"
            exit 1
        fi
    done
    
    # Check if views exist
    views=("user_health_summary" "device_health_summary")
    
    for view in "${views[@]}"; do
        if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1 FROM information_schema.views WHERE table_name = '$view';" | grep -q "1 row"; then
            print_status "View '$view' exists"
        else
            print_error "View '$view' does not exist"
            exit 1
        fi
    done
    
    # Check if functions exist
    functions=("get_user_health_trend" "calculate_health_score")
    
    for function in "${functions[@]}"; do
        if psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "SELECT 1 FROM information_schema.routines WHERE routine_name = '$function';" | grep -q "1 row"; then
            print_status "Function '$function' exists"
        else
            print_error "Function '$function' does not exist"
            exit 1
        fi
    done
    
    print_status "Database setup verification completed successfully"
}

# Function to show database statistics
show_stats() {
    print_status "Database statistics:"
    
    # Count records in each table
    tables=("users" "user_roles" "family_members" "devices" "health_metrics" "risk_assessments" "ai_predictions" "recommendations" "notifications" "device_sync_logs" "health_insights" "doctor_patients" "medical_records" "audit_logs" "security_events")
    
    for table in "${tables[@]}"; do
        count=$(psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT COUNT(*) FROM $table;")
        print_status "Table '$table': $count records"
    done
}

# Function to backup database
backup_database() {
    print_status "Creating database backup..."
    
    backup_file="backup_${DB_NAME}_$(date +%Y%m%d_%H%M%S).sql"
    pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME > "database/backups/$backup_file"
    
    print_status "Database backup created: database/backups/$backup_file"
}

# Function to restore database
restore_database() {
    local backup_file=$1
    
    if [ -z "$backup_file" ]; then
        print_error "Backup file not specified"
        print_error "Usage: $0 restore <backup_file>"
        exit 1
    fi
    
    if [ ! -f "database/backups/$backup_file" ]; then
        print_error "Backup file 'database/backups/$backup_file' not found"
        exit 1
    fi
    
    print_status "Restoring database from backup: $backup_file"
    
    # Drop and recreate database
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "DROP DATABASE IF EXISTS $DB_NAME;"
    createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME
    
    # Restore from backup
    psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < "database/backups/$backup_file"
    
    print_status "Database restored successfully"
}

# Function to reset database
reset_database() {
    print_warning "This will delete all data in the database. Are you sure? (y/N)"
    read -r response
    
    if [[ "$response" =~ ^[Yy]$ ]]; then
        print_status "Resetting database..."
        
        # Drop and recreate database
        psql -h $DB_HOST -p $DB_PORT -U $DB_USER -c "DROP DATABASE IF EXISTS $DB_NAME;"
        createdb -h $DB_HOST -p $DB_PORT -U $DB_USER $DB_NAME
        
        # Run migrations
        run_migrations
        
        print_status "Database reset completed"
    else
        print_status "Database reset cancelled"
    fi
}

# Function to show help
show_help() {
    echo "Health Guardian AI Database Management Script"
    echo ""
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  init        Initialize database (create user, database, and run migrations)"
    echo "  migrate     Run database migrations"
    echo "  verify      Verify database setup"
    echo "  stats       Show database statistics"
    echo "  backup      Create database backup"
    echo "  restore     Restore database from backup"
    echo "  reset       Reset database (delete all data)"
    echo "  help        Show this help message"
    echo ""
    echo "Environment Variables:"
    echo "  DB_HOST     Database host (default: localhost)"
    echo "  DB_PORT     Database port (default: 5432)"
    echo "  DB_NAME     Database name (default: health_guardian)"
    echo "  DB_USER     Database user (default: health_guardian)"
    echo "  DB_PASSWORD Database password (default: health_guardian_password)"
    echo "  ENVIRONMENT Environment (default: development)"
    echo ""
    echo "Examples:"
    echo "  $0 init                    # Initialize database"
    echo "  $0 migrate                # Run migrations"
    echo "  $0 backup                 # Create backup"
    echo "  $0 restore backup_20240101_120000.sql  # Restore from backup"
}

# Main script logic
main() {
    print_header "Health Guardian AI Database Management"
    print_status "Environment: $ENVIRONMENT"
    print_status "Database: $DB_NAME@$DB_HOST:$DB_PORT"
    print_status "User: $DB_USER"
    
    case "${1:-init}" in
        "init")
            check_postgres
            create_user
            create_database
            run_migrations
            verify_setup
            show_stats
            print_status "Database initialization completed successfully"
            ;;
        "migrate")
            check_postgres
            run_migrations
            print_status "Database migrations completed successfully"
            ;;
        "verify")
            check_postgres
            verify_setup
            print_status "Database verification completed successfully"
            ;;
        "stats")
            check_postgres
            show_stats
            ;;
        "backup")
            check_postgres
            backup_database
            ;;
        "restore")
            check_postgres
            restore_database "$2"
            ;;
        "reset")
            check_postgres
            reset_database
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            print_error "Unknown command: $1"
            show_help
            exit 1
            ;;
    esac
}

# Create backups directory if it doesn't exist
mkdir -p database/backups

# Run main function
main "$@"
