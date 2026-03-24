# SSL Certificate Generation Script for Windows
Write-Host "🔐 SSL Certificate Generation for Speech Therapy Backend" -ForegroundColor Green
Write-Host ""

$sslDir = "ssl"
$privateKeyPath = "ssl/private-key.pem"
$certificatePath = "ssl/certificate.pem"

# Create SSL directory
if (!(Test-Path $sslDir)) {
    New-Item -ItemType Directory -Path $sslDir -Force | Out-Null
    Write-Host "📁 Created SSL directory" -ForegroundColor Blue
}

# Check for existing certificates
if ((Test-Path $privateKeyPath) -and (Test-Path $certificatePath)) {
    Write-Host "🔍 Existing certificates found" -ForegroundColor Yellow
    $overwrite = Read-Host "Overwrite existing certificates? (y/N)"
    if ($overwrite -ne "y") {
        Write-Host "✋ Certificate generation cancelled" -ForegroundColor Yellow
        exit 0
    }
}

Write-Host "🔑 Generating SSL certificates..." -ForegroundColor Blue

try {
    # Generate private key
    Write-Host "1. Generating private key..." -ForegroundColor Cyan
    & openssl genpkey -algorithm RSA -out $privateKeyPath 2>$null
    Write-Host "   ✅ Private key generated" -ForegroundColor Green
    
    # Generate certificate
    Write-Host "2. Generating certificate..." -ForegroundColor Cyan
    $subject = "/C=US/ST=Dev/L=LocalHost/O=SpeechTherapy/CN=localhost"
    & openssl req -new -x509 -key $privateKeyPath -out $certificatePath -days 365 -subj $subject 2>$null
    Write-Host "   ✅ Certificate generated" -ForegroundColor Green
    
    Write-Host ""
    Write-Host "🎉 SSL certificates generated successfully!" -ForegroundColor Green
    Write-Host "🚀 Next: Run 'npm run start:secure'" -ForegroundColor Cyan
    Write-Host ""
    
} catch {
    Write-Host "❌ Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "💡 Make sure OpenSSL is installed" -ForegroundColor Yellow
}