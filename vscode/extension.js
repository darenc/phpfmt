'use strict';
const vscode = require('vscode');
const path = require('path');
const { spawn } = require('child_process');

let log;

// VS Code sets the default formatter per language, and .phtml shares its language with .php. So
// .phtml files are formatted from the save event, which leaves the formatter for .php alone.
const isTemplate = document => /\.phtml$/i.test(document.uri.path);

function activate(context) {
    log = vscode.window.createOutputChannel('phpfmt');
    context.subscriptions.push(
        log,
        vscode.workspace.onWillSaveTextDocument(event => {
            // Like VS Code's own format on save, stay out of the way of saves made while typing.
            if (event.reason === vscode.TextDocumentSaveReason.AfterDelay || !isTemplate(event.document)) return;
            if (!vscode.workspace.getConfiguration('phpfmtBlood', event.document).get('formatOnSave')) return;
            warnOfRival(event.document);
            const cancel = new vscode.CancellationTokenSource();
            event.waitUntil(format(context, event.document, cancel.token).finally(() => cancel.dispose()));
        }),
        vscode.languages.registerDocumentFormattingEditProvider({ language: 'php', pattern: '**/*.phtml' }, {
            provideDocumentFormattingEdits: (document, _options, token) => format(context, document, token)
        }),
        vscode.commands.registerCommand('phpfmtBlood.format', () => formatEditor(context))
    );
}

let warned = false;

// VS Code runs its own format on save after this extension, so another formatter would undo the result.
function warnOfRival(document) {
    const editor = vscode.workspace.getConfiguration('editor', document);
    const rival = editor.get('defaultFormatter');
    if (warned || !editor.get('formatOnSave') || rival === 'local.phpfmt-blood') return;
    warned = true;
    vscode.window.showWarningMessage('phpfmt: "editor.formatOnSave" is on for PHP, so ' +
        `${rival || 'another formatter'} also formats .phtml files, after phpfmt. Turn it off for "[php]" to keep phpfmt's result.`);
}

async function formatEditor(context) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    const { document } = editor;
    const version = document.version;
    const cancel = new vscode.CancellationTokenSource();
    try {
        const edits = await format(context, document, cancel.token);
        // Typing while it ran would make the result stale.
        if (!edits.length || document.version !== version) return;
        const change = new vscode.WorkspaceEdit();
        change.set(document.uri, edits);
        await vscode.workspace.applyEdit(change);
    } finally {
        cancel.dispose();
    }
}

async function format(context, document, token) {
    const program = vscode.workspace.getConfiguration('phpfmtBlood').get('path') ||
        path.join(context.extensionPath, 'bin', process.platform === 'win32' ? 'phpfmt.exe' : 'phpfmt');
    const before = document.getText();
    let result;
    try {
        result = await run(program, before, token);
    } catch (error) {
        vscode.window.showErrorMessage(`phpfmt could not run ${program}: ${error.message}`);
        return [];
    }
    if (token.isCancellationRequested) return [];
    // The program calls its standard input `-`.
    const messages = result.stderr.trim().replace(/^-:/gm, `${document.fileName}:`);
    if (messages) log.appendLine(messages);
    if (result.code !== 0) {
        // Usually a file that is saved half-typed: say so quietly and leave it alone.
        const reason = result.stderr.trim().split('\n')[0].replace(/^-:(\d+): /, 'line $1: ') || `exit code ${result.code}`;
        vscode.window.setStatusBarMessage(`$(warning) phpfmt: ${reason}`, 8000);
        return [];
    }
    if (result.stdout === before) return [];
    const all = new vscode.Range(document.positionAt(0), document.positionAt(before.length));
    return [vscode.TextEdit.replace(all, result.stdout)];
}

// Runs the formatter with `input` on its standard input.
function run(program, input, token) {
    return new Promise((resolve, reject) => {
        const child = spawn(program, [], { windowsHide: true });
        const stdout = [];
        const stderr = [];
        const cancel = token.onCancellationRequested(() => child.kill());
        child.stdout.on('data', chunk => stdout.push(chunk));
        child.stderr.on('data', chunk => stderr.push(chunk));
        // A program that stops early closes its input; its exit code tells the story.
        child.stdin.on('error', () => {});
        child.on('error', error => {
            cancel.dispose();
            reject(error);
        });
        child.on('close', code => {
            cancel.dispose();
            resolve({
                code,
                stdout: Buffer.concat(stdout).toString('utf8'),
                stderr: Buffer.concat(stderr).toString('utf8')
            });
        });
        child.stdin.end(input, 'utf8');
    });
}

module.exports = { activate };
