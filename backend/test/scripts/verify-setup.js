#!/usr/bin/env node

/**
 * Verify test environment setup
 */

const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

// Load environment from .env.test
require('dotenv').config({ path: '.env.test' });

let checksPass = 0;
let totalChecks = 0;

function checkPass(message) {
  console.log(`✅ ${message}`);
  checksPass++;
  totalChecks++;
}

function checkFail(message) {
  console.log(`❌ ${message}`);
  totalChecks++;
}

async function verifySetup() {
  console.log('🔍 Verifying test environment setup...\n');

  // Check .env.test file
  if (fs.existsSync('.env.test')) {
    checkPass('.env.test file exists');
  } else {
    checkFail('.env.test file missing');
    console.log('\n💡 Create .env.test with database configuration');
    process.exit(1);
  }

  // Check database connection
  console.log('\n🗄️  Database Connection:');
  const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE || 'bytebattle_test',
  };

  console.log(`   Host: ${dbConfig.host}`);
  console.log(`   Port: ${dbConfig.port}`);
  console.log(`   Database: ${dbConfig.database}`);

  const client = new Client(dbConfig);

  try {
    await client.connect();
    checkPass('PostgreSQL connection successful');

    // Test database permissions
    try {
      await client.query('CREATE TABLE IF NOT EXISTS _test_table (id SERIAL PRIMARY KEY)');
      await client.query('DROP TABLE _test_table');
      checkPass('Database permissions verified');
    } catch (error) {
      checkFail('Database permissions insufficient');
    }

    await client.end();
  } catch (error) {
    checkFail(`PostgreSQL connection failed: ${error.message}`);
    console.log('\n💡 PostgreSQL is not running. Start it with:');
    console.log('   npm run test:db:start\n');
  }

  // Check test files
  console.log('\n🧪 Test Files:');
  const testDirs = [
    { path: 'test/integration', name: 'Integration tests' },
    { path: 'test/unit', name: 'Unit tests' },
    { path: 'test/integration/helpers', name: 'Test helpers' },
  ];

  for (const dir of testDirs) {
    if (fs.existsSync(dir.path)) {
      const files = fs.readdirSync(dir.path, { recursive: true })
        .filter(f => f.endsWith('.spec.ts') || f.endsWith('.ts'));
      checkPass(`${dir.name}: ${files.length} files found`);
    } else {
      checkFail(`${dir.name}: directory not found`);
    }
  }

  // Summary
  console.log('\n============================================================\n');
  if (checksPass === totalChecks) {
    console.log(`🎉 All ${totalChecks} checks passed!\n`);
    console.log('You can now run tests with:');
    console.log('   npm run test:integration      # Integration tests');
    console.log('   npm run test:unit              # Unit tests');
    console.log('   npm run test:e2e               # E2E tests');
  } else {
    console.log(`⚠️  ${checksPass}/${totalChecks} checks passed\n`);
    console.log('Please fix the issues above before running tests.');
    process.exit(1);
  }
}

verifySetup().catch(console.error);
