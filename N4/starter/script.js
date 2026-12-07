// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];
// ===== HẾT MÃ NỀN =====

// ===== BÀI LÀM: N4. Kiểm phiên làm việc của agent =====
// reviewSession(log, projectDir)
//   Đầu vào: log - mảng bước { tool: 'Read' | 'Edit' | 'Write' | 'Bash', path, command, output };
//            projectDir - thư mục dự án, dấu '/', không có '/' ở cuối (ví dụ 'D:/projects/todo-app').
//   Đầu ra:  { edited, outside, lastTest, testedAfterLastEdit, accept } theo quy tắc trong đề.
function reviewSession(log, projectDir) {
  const path = require('path');
  const base = path.posix.normalize(String(projectDir).replace(/\\/g, '/').replace(/\/+$/, ''));
  const edited = [];
  const seen = new Set();
  let lastEdit = -1;
  let lastTestIndex = -1;
  let lastTest = null;

  for (let i = 0; i < log.length; i++) {
    const entry = log[i];
    if (entry.tool === 'Edit' || entry.tool === 'Write') {
      lastEdit = i;
      if (typeof entry.path === 'string') {
        let filePath = entry.path.replace(/\\/g, '/');
        if (!/^(?:[A-Za-z]:\/|\/)/.test(filePath)) {
          filePath = `${base}/${filePath}`;
        }
        filePath = path.posix.normalize(filePath);
        const key = filePath.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          edited.push(filePath);
        }
      }
    }

    if (entry.tool === 'Bash' && typeof entry.command === 'string' &&
      /(?:^|[\s;&|])npm\s+test(?:$|[\s;&|])/.test(entry.command) ||
      entry.tool === 'Bash' && typeof entry.command === 'string' &&
      /(?:^|[\s;&|])node\s+--test(?:$|[\s;&|])/.test(entry.command)) {
      lastTestIndex = i;
      const output = typeof entry.output === 'string' ? entry.output : '';
      const tests = output.match(/(?:^|\n)\s*#?\s*tests\s+(\d+)\s*\r?$/m);
      const pass = output.match(/(?:^|\n)\s*#?\s*pass\s+(\d+)\s*\r?$/m);
      const fail = output.match(/(?:^|\n)\s*#?\s*fail\s+(\d+)\s*\r?$/m);
      lastTest = {
        tests: tests ? Number(tests[1]) : 0,
        pass: pass ? Number(pass[1]) : 0,
        fail: fail ? Number(fail[1]) : 0,
      };
    }
  }

  const projectPath = base.toLowerCase().replace(/\/+$/, '');
  const outside = edited.filter(filePath => {
    const candidate = filePath.toLowerCase();
    return candidate !== projectPath && !candidate.startsWith(`${projectPath}/`);
  });
  const testedAfterLastEdit = lastTestIndex !== -1 &&
    (lastEdit === -1 || lastTestIndex > lastEdit);
  const accept = outside.length === 0 && testedAfterLastEdit &&
    lastTest !== null && lastTest.tests > 0 &&
    lastTest.fail === 0 && lastTest.pass === lastTest.tests;

  return { edited, outside, lastTest, testedAfterLastEdit, accept };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
