'use strict';
// Installs the packed extension in a temporary VS Code profile and runs suite.js in it.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const home = process.env.VSCODE_HOME || path.join(process.env.ProgramFiles, 'Microsoft VS Code');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'phpfmt-test-'));
const profile = ['--user-data-dir', path.join(temp, 'user'), '--extensions-dir', path.join(temp, 'extensions')];
const env = { ...process.env };
// Set when this runs inside another Electron app; it would turn VS Code into plain Node.
delete env.ELECTRON_RUN_AS_NODE;
for (const name of Object.keys(env)) if (name.startsWith('VSCODE_') && name !== 'VSCODE_HOME') delete env[name];

let status = 1;
try {
    const vsix = path.join(__dirname, '..', 'phpfmt-blood.vsix');
    execFileSync(`"${path.join(home, 'bin', 'code.cmd')}"`, [...profile, '--install-extension', vsix].map(a => `"${a}"`),
        { stdio: 'inherit', shell: true, env });
    const work = path.join(temp, 'work');
    fs.mkdirSync(work);
    // Another PHP formatter, from test/host, is the default for the language.
    fs.mkdirSync(path.join(temp, 'user', 'User'), { recursive: true });
    fs.writeFileSync(path.join(temp, 'user', 'User', 'settings.json'), JSON.stringify({
        '[php]': { 'editor.defaultFormatter': 'local.phpfmt-test-host' }
    }));
    const log = path.join(temp, 'result.txt');
    const run = spawnSync(path.join(home, 'Code.exe'), [
        ...profile, work, '--disable-workspace-trust', '--skip-welcome', '--skip-release-notes', '--disable-updates',
        `--extensionDevelopmentPath=${path.join(__dirname, 'host')}`, `--extensionTestsPath=${path.join(__dirname, 'suite.js')}`
    ], { env: { ...env, PHPFMT_TEST_LOG: log }, timeout: 90000, stdio: 'ignore' });
    console.log(fs.existsSync(log) ? fs.readFileSync(log, 'utf8') : 'the tests did not start');
    if (run.error) console.log(run.error.message);
    status = run.status ?? 1;
} finally {
    try {
        fs.rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
        console.log(`could not remove ${temp}`);
    }
}
process.exit(status);
