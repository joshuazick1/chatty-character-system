#!/usr/bin/env node

/**
 * Coverage Check Script
 * Validates test coverage against 100% thresholds
 * Used in CI/CD pipelines for quality gates
 */

const fs = require('fs');
const path = require('path');

const COVERAGE_SUMMARY_PATH = path.join(__dirname, '..', 'coverage', 'coverage-summary.json');
const THRESHOLDS = {
  statements: 100,
  branches: 100,
  functions: 100,
  lines: 100
};

function loadCoverageSummary() {
  try {
    const coverageData = fs.readFileSync(COVERAGE_SUMMARY_PATH, 'utf8');
    return JSON.parse(coverageData);
  } catch (error) {
    console.error('❌ Failed to load coverage summary:', error.message);
    console.error('Make sure to run tests with coverage first: npm test -- --coverage');
    process.exit(1);
  }
}

function checkCoverage(coverage) {
  const total = coverage.total;
  const failures = [];

  console.log('📊 Coverage Report:');
  console.log('==================');

  Object.entries(THRESHOLDS).forEach(([metric, threshold]) => {
    const actual = total[metric].pct;
    const status = actual >= threshold ? '✅' : '❌';

    console.log(`${status} ${metric.padEnd(12)}: ${actual.toFixed(2)}% (required: ${threshold}%)`);

    if (actual < threshold) {
      failures.push(`${metric}: ${actual.toFixed(2)}% < ${threshold}%`);
    }
  });

  console.log('\n📈 Detailed Coverage:');
  console.log('=====================');

  Object.entries(total).forEach(([metric, data]) => {
    console.log(`${metric.padEnd(12)}: ${data.pct.toFixed(2)}% (${data.covered}/${data.total})`);
  });

  return failures;
}

function generateBadge(coverage) {
  const statements = coverage.total.statements.pct;
  const color = statements >= 100 ? 'brightgreen' :
                statements >= 90 ? 'green' :
                statements >= 80 ? 'yellow' :
                statements >= 70 ? 'orange' : 'red';

  const badgeUrl = `https://img.shields.io/badge/coverage-${statements.toFixed(0)}%25-${color}`;

  console.log('\n🏷️  Coverage Badge:');
  console.log('==================');
  console.log(`![Coverage](${badgeUrl})`);
  console.log(`Markdown: ![Coverage](${badgeUrl})`);
}

function main() {
  console.log('🔍 Checking Test Coverage...\n');

  const coverage = loadCoverageSummary();
  const failures = checkCoverage(coverage);

  generateBadge(coverage);

  if (failures.length > 0) {
    console.log('\n❌ Coverage Requirements Not Met:');
    console.log('=================================');
    failures.forEach(failure => console.log(`  • ${failure}`));

    console.log('\n💡 To fix coverage issues:');
    console.log('  1. Run: npm test -- --coverage --coverageReporters=html');
    console.log('  2. Open coverage/index.html to see uncovered lines');
    console.log('  3. Add tests for uncovered code');

    process.exit(1);
  } else {
    console.log('\n🎉 All coverage requirements met!');
    console.log('================================');
    console.log('✅ Ready for deployment');
  }
}

if (require.main === module) {
  main();
}

module.exports = { checkCoverage, loadCoverageSummary, THRESHOLDS };