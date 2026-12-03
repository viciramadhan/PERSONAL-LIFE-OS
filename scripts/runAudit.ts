import { runComprehensiveAudit } from '../src/engines/auditEngine';

const report = runComprehensiveAudit({
  firebaseAuthenticated: false,
  geminiTestedOnline: false,
});

console.log('==============================================================');
console.log('  PERSONAL LIFE OS — COMPREHENSIVE AUDIT & 12-MONTH SIMULATION');
console.log('==============================================================');
console.log(`Executed At : ${report.executedAt}`);
console.log(
  `Summary     : ${report.passCount} PASS | ${report.failCount} FAIL | ${report.notTestedCount} NOT TESTED`
);
console.log('--------------------------------------------------------------');
for (const r of report.results) {
  console.log(`[${r.status.padEnd(10)}] ${r.id} (${r.category}) — ${r.name}`);
  console.log(`             ${r.detail}`);
}
console.log('--------------------------------------------------------------');
console.log('12-Month Simulation Metrics:', JSON.stringify(report.simulationSummary, null, 2));
console.log('==============================================================');

if (report.failCount > 0) {
  process.exit(1);
}
