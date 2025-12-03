const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const certsDir = path.join(__dirname, '../certs');

// Create certs directory if it doesn't exist
if (!fs.existsSync(certsDir)) {
  fs.mkdirSync(certsDir, { recursive: true });
  console.log(`✓ Created certs directory: ${certsDir}`);
}

try {
  console.log('Generating SSL certificates for local development...\n');
  
  const keyPath = path.join(certsDir, 'server.key');
  const certPath = path.join(certsDir, 'server.crt');

  // Check if certificates already exist
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log('✓ SSL certificates already exist');
    console.log(`  - Private key: ${keyPath}`);
    console.log(`  - Certificate: ${certPath}`);
    process.exit(0);
  }

  // Generate private key
  console.log('Generating private key...');
  execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'inherit' });
  console.log('✓ Private key generated\n');

  // Generate certificate
  console.log('Generating self-signed certificate...');
  execSync(`openssl req -new -x509 -key "${keyPath}" -out "${certPath}" -days 365 -subj "/CN=localhost"`, { stdio: 'inherit' });
  console.log('✓ Certificate generated\n');

  console.log('✓ SSL certificates generated successfully!');
  console.log(`  - Private key: ${keyPath}`);
  console.log(`  - Certificate: ${certPath}`);
  console.log('\n⚠️  These are self-signed certificates for development only.');
  console.log('   For production, use proper SSL certificates from a trusted CA.\n');
} catch (error) {
  console.error('❌ Error generating certificates:', error.message);
  console.error('\nMake sure OpenSSL is installed and available in your PATH.');
  console.error('On Windows, you can install it via:');
  console.error('  - Git Bash (includes OpenSSL)');
  console.error('  - Chocolatey: choco install openssl');
  console.error('  - Direct download: https://slproweb.com/products/Win32OpenSSL.html');
  process.exit(1);
}
