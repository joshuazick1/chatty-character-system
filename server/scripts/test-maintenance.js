#!/usr/bin/env node

/**
 * Test Maintenance Script
 * Utilities for maintaining and monitoring test health
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const TEST_DIR = path.join(__dirname, '..', 'src', '__tests__');
const COVERAGE_DIR = path.join(__dirname, '..', 'coverage');
const PERFORMANCE_BASELINE_FILE = path.join(__dirname, '..', 'performance-baseline.json');

class TestMaintenance {
  constructor() {
    this.baseline = this.loadBaseline();
  }

  /**
   * Load performance baseline data
   */
  loadBaseline() {
    try {
      if (fs.existsSync(PERFORMANCE_BASELINE_FILE)) {
        return JSON.parse(fs.readFileSync(PERFORMANCE_BASELINE_FILE, 'utf8'));
      }
    } catch (error) {
      console.warn('Could not load performance baseline:', error.message);
    }
    return {};
  }

  /**
   * Save performance baseline data
   */
  saveBaseline(data) {
    try {
      fs.writeFileSync(PERFORMANCE_BASELINE_FILE, JSON.stringify(data, null, 2));
      console.log('✅ Performance baseline updated');
    } catch (error) {
      console.error('❌ Failed to save performance baseline:', error.message);
    }
  }

  /**
   * Analyze test file health
   */
  analyzeTestHealth() {
    console.log('🔍 Analyzing test file health...\n');

    const testFiles = this.getTestFiles();
    const healthReport = {
      total: testFiles.length,
      healthy: 0,
      needsAttention: 0,
      issues: []
    };

    testFiles.forEach(file => {
      const issues = this.analyzeFile(file);
      if (issues.length === 0) {
        healthReport.healthy++;
      } else {
        healthReport.needsAttention++;
        healthReport.issues.push({
          file: path.relative(process.cwd(), file),
          issues
        });
      }
    });

    this.printHealthReport(healthReport);
    return healthReport;
  }

  /**
   * Get all test files
   */
  getTestFiles() {
    const files = [];

    const walkDir = (dir) => {
      const items = fs.readdirSync(dir);

      items.forEach(item => {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);

        if (stat.isDirectory()) {
          walkDir(fullPath);
        } else if (item.endsWith('.test.ts') || item.endsWith('.spec.ts')) {
          files.push(fullPath);
        }
      });
    };

    walkDir(TEST_DIR);
    return files;
  }

  /**
   * Analyze individual test file
   */
  analyzeFile(filePath) {
    const issues = [];
    const content = fs.readFileSync(filePath, 'utf8');

    // Check for common issues
    if (!content.includes('describe(')) {
      issues.push('Missing describe block');
    }

    if (!content.includes('it(') && !content.includes('test(')) {
      issues.push('No test cases found');
    }

    if (content.includes('console.log') && !content.includes('// console.log')) {
      issues.push('Contains console.log statements (should be removed or commented)');
    }

    if (content.includes('TODO') || content.includes('FIXME')) {
      issues.push('Contains TODO/FIXME comments');
    }

    // Check for proper async handling
    const asyncIts = (content.match(/it\(['"`].*['"`],\s*async/g) || []).length;
    const totalIts = (content.match(/it\(['"`]/g) || []).length;
    if (asyncIts > 0 && asyncIts !== totalIts) {
      issues.push('Mixed sync/async test patterns detected');
    }

    return issues;
  }

  /**
   * Print health report
   */
  printHealthReport(report) {
    console.log('📊 Test Health Report');
    console.log('===================');
    console.log(`Total test files: ${report.total}`);
    console.log(`✅ Healthy: ${report.healthy}`);
    console.log(`⚠️  Needs attention: ${report.needsAttention}`);
    console.log(`Health score: ${((report.healthy / report.total) * 100).toFixed(1)}%\n`);

    if (report.issues.length > 0) {
      console.log('Issues found:');
      report.issues.forEach(item => {
        console.log(`  📁 ${item.file}`);
        item.issues.forEach(issue => {
          console.log(`    • ${issue}`);
        });
        console.log('');
      });
    }
  }

  /**
   * Run performance regression tests
   */
  runPerformanceRegression() {
    console.log('🏃 Running performance regression tests...\n');

    try {
      // Run performance tests
      const output = execSync('npm run test:performance', {
        encoding: 'utf8',
        cwd: path.join(__dirname, '..')
      });

      // Parse performance results
      const performanceResults = this.parsePerformanceOutput(output);

      // Compare with baseline
      const regressions = this.compareWithBaseline(performanceResults);

      if (regressions.length > 0) {
        console.log('⚠️  Performance regressions detected:');
        regressions.forEach(regression => {
          console.log(`  • ${regression.test}: ${regression.change}% slower`);
        });
      } else {
        console.log('✅ No performance regressions detected');
      }

      // Update baseline if requested
      if (process.argv.includes('--update-baseline')) {
        this.saveBaseline(performanceResults);
      }

    } catch (error) {
      console.error('❌ Performance test failed:', error.message);
    }
  }

  /**
   * Parse performance test output
   */
  parsePerformanceOutput(output) {
    const results = {};
    const lines = output.split('\n');

    lines.forEach(line => {
      // Look for performance log lines
      const match = line.match(/(\w+) took (\d+)ms/);
      if (match) {
        const [, test, time] = match;
        results[test] = parseInt(time);
      }
    });

    return results;
  }

  /**
   * Compare results with baseline
   */
  compareWithBaseline(results) {
    const regressions = [];
    const threshold = 0.1; // 10% degradation threshold

    Object.entries(results).forEach(([test, currentTime]) => {
      const baselineTime = this.baseline[test];
      if (baselineTime) {
        const change = ((currentTime - baselineTime) / baselineTime);
        if (change > threshold) {
          regressions.push({
            test,
            change: (change * 100).toFixed(1),
            current: currentTime,
            baseline: baselineTime
          });
        }
      }
    });

    return regressions;
  }

  /**
   * Check test coverage trends
   */
  checkCoverageTrends() {
    console.log('📈 Checking coverage trends...\n');

    try {
      // Run coverage
      execSync('npm run test:coverage', {
        cwd: path.join(__dirname, '..')
      });

      // Read coverage summary
      const coveragePath = path.join(COVERAGE_DIR, 'coverage-summary.json');
      if (fs.existsSync(coveragePath)) {
        const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        const total = coverage.total;

        console.log('Current Coverage:');
        console.log(`  Statements: ${total.statements.pct}%`);
        console.log(`  Branches: ${total.branches.pct}%`);
        console.log(`  Functions: ${total.functions.pct}%`);
        console.log(`  Lines: ${total.lines.pct}%`);

        // Check if below thresholds
        const thresholds = { statements: 95, branches: 95, functions: 95, lines: 95 };
        const failures = [];

        Object.entries(thresholds).forEach(([metric, threshold]) => {
          if (total[metric].pct < threshold) {
            failures.push(`${metric}: ${total[metric].pct}% < ${threshold}%`);
          }
        });

        if (failures.length > 0) {
          console.log('\n❌ Coverage below thresholds:');
          failures.forEach(failure => console.log(`  • ${failure}`));
        } else {
          console.log('\n✅ All coverage thresholds met');
        }
      }
    } catch (error) {
      console.error('❌ Coverage check failed:', error.message);
    }
  }

  /**
   * Generate test maintenance report
   */
  generateReport() {
    console.log('📋 Generating test maintenance report...\n');

    const report = {
      timestamp: new Date().toISOString(),
      health: this.analyzeTestHealth(),
      coverage: this.getCoverageStatus(),
      recommendations: this.generateRecommendations()
    };

    const reportPath = path.join(__dirname, '..', 'test-maintenance-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(`✅ Report saved to: ${reportPath}`);
  }

  /**
   * Get coverage status
   */
  getCoverageStatus() {
    try {
      const coveragePath = path.join(COVERAGE_DIR, 'coverage-summary.json');
      if (fs.existsSync(coveragePath)) {
        const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        return coverage.total;
      }
    } catch (error) {
      console.warn('Could not read coverage data:', error.message);
    }
    return null;
  }

  /**
   * Generate maintenance recommendations
   */
  generateRecommendations() {
    const recommendations = [];

    // Coverage recommendations
    const coverage = this.getCoverageStatus();
    if (coverage) {
      if (coverage.statements.pct < 100) {
        recommendations.push('Increase test coverage to reach 100% target');
      }
      if (coverage.branches.pct < 100) {
        recommendations.push('Add tests for missing branch coverage');
      }
    }

    // Health recommendations
    const health = this.analyzeTestHealth();
    if (health.needsAttention > 0) {
      recommendations.push(`Fix ${health.needsAttention} test files with issues`);
    }

    return recommendations;
  }
}

// CLI interface
const maintenance = new TestMaintenance();

const command = process.argv[2];

switch (command) {
  case 'health':
    maintenance.analyzeTestHealth();
    break;

  case 'performance':
    maintenance.runPerformanceRegression();
    break;

  case 'coverage':
    maintenance.checkCoverageTrends();
    break;

  case 'report':
    maintenance.generateReport();
    break;

  case 'all':
    maintenance.analyzeTestHealth();
    console.log('');
    maintenance.checkCoverageTrends();
    console.log('');
    maintenance.runPerformanceRegression();
    break;

  default:
    console.log('Test Maintenance Script');
    console.log('Usage: node scripts/test-maintenance.js <command>');
    console.log('');
    console.log('Commands:');
    console.log('  health      - Analyze test file health');
    console.log('  performance - Run performance regression tests');
    console.log('  coverage    - Check coverage trends');
    console.log('  report      - Generate maintenance report');
    console.log('  all         - Run all maintenance checks');
    console.log('');
    console.log('Options:');
    console.log('  --update-baseline  Update performance baseline');
    break;
}