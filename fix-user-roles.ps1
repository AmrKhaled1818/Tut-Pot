# Script to fix user roles in database
# Run this if users have wrong roles

$BASE_URL = "http://localhost:5656"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Fix User Roles Script" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "This script will register users with correct roles." -ForegroundColor Yellow
Write-Host "If users already exist, you may need to delete them first or update the database directly." -ForegroundColor Yellow
Write-Host ""

# Register Admin
Write-Host "Registering Admin user..." -ForegroundColor Yellow
$adminBody = @{
    email = "admin@example.com"
    password = "12345678"
    name = "Admin User"
    role = "ADMIN"
} | ConvertTo-Json

try {
    $adminResponse = Invoke-RestMethod -Uri "$BASE_URL/auth/register" -Method Post -Body $adminBody -ContentType "application/json"
    Write-Host "[OK] Admin registered successfully" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode -eq 409) {
        Write-Host "[WARN] Admin user already exists. You may need to update the database directly:" -ForegroundColor Yellow
        Write-Host "  UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';" -ForegroundColor Cyan
    } else {
        Write-Host "[ERROR] Failed to register admin: $_" -ForegroundColor Red
    }
}

# Register TA
Write-Host "Registering TA user..." -ForegroundColor Yellow
$taBody = @{
    email = "ta@example.com"
    password = "12345678"
    name = "TA User"
    role = "TA"
} | ConvertTo-Json

try {
    $taResponse = Invoke-RestMethod -Uri "$BASE_URL/auth/register" -Method Post -Body $taBody -ContentType "application/json"
    Write-Host "[OK] TA registered successfully" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode -eq 409) {
        Write-Host "[WARN] TA user already exists. You may need to update the database directly:" -ForegroundColor Yellow
        Write-Host "  UPDATE users SET role = 'TA' WHERE email = 'ta@example.com';" -ForegroundColor Cyan
    } else {
        Write-Host "[ERROR] Failed to register TA: $_" -ForegroundColor Red
    }
}

# Register Student
Write-Host "Registering Student user..." -ForegroundColor Yellow
$studentBody = @{
    email = "student@example.com"
    password = "12345678"
    name = "Student User"
    role = "STUDENT"
} | ConvertTo-Json

try {
    $studentResponse = Invoke-RestMethod -Uri "$BASE_URL/auth/register" -Method Post -Body $studentBody -ContentType "application/json"
    Write-Host "[OK] Student registered successfully" -ForegroundColor Green
} catch {
    if ($_.Exception.Response.StatusCode -eq 409) {
        Write-Host "[WARN] Student user already exists. You may need to update the database directly:" -ForegroundColor Yellow
        Write-Host "  UPDATE users SET role = 'STUDENT' WHERE email = 'student@example.com';" -ForegroundColor Cyan
    } else {
        Write-Host "[ERROR] Failed to register student: $_" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "If users already exist, update database:" -ForegroundColor Yellow
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Run these SQL commands in your database:" -ForegroundColor Yellow
Write-Host ""
Write-Host "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';" -ForegroundColor Cyan
Write-Host "UPDATE users SET role = 'TA' WHERE email = 'ta@example.com';" -ForegroundColor Cyan
Write-Host "UPDATE users SET role = 'STUDENT' WHERE email = 'student@example.com';" -ForegroundColor Cyan
Write-Host ""
Write-Host "Or delete users and re-run this script:" -ForegroundColor Yellow
Write-Host "DELETE FROM users WHERE email IN ('admin@example.com', 'ta@example.com', 'student@example.com');" -ForegroundColor Cyan
Write-Host ""
