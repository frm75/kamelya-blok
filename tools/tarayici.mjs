// Oyunu güçlü ekran kartıyla açar: Chrome (yoksa Edge) kendi penceresinde, ayrı profille. İkisi de yoksa varsayılan tarayıcı.
import fs from 'fs'; import path from 'path'; import { spawn } from 'child_process';
export function openGame(url) {
  const e = process.env, roots = [e.ProgramFiles, e['ProgramFiles(x86)'], e.LOCALAPPDATA].filter(Boolean);
  const exe = ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].flatMap(p => roots.map(r => path.join(r, p))).find(p => fs.existsSync(p));
  const [cmd, args] = exe ? [exe, ['--force_high_performance_gpu', '--no-first-run', '--no-default-browser-check', '--start-maximized', '--user-data-dir=' + path.join(e.LOCALAPPDATA || '.', 'KamelyaBlok'), '--app=' + url]] : ['cmd', ['/c', 'start', '', url]];
  const c = spawn(cmd, args, { detached: true, stdio: 'ignore' }); c.on('error', () => console.log('  Tarayıcı açılamadı, adresi elle açın: ' + url)); c.unref();
}
