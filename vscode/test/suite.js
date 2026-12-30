'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vscode = require('vscode');

const folder = () => vscode.workspace.workspaceFolders[0].uri.fsPath;

// Opens a file with `text`, makes an edit so that it needs saving, saves it, and returns what is on disk.
async function save(name, text) {
    const file = path.join(folder(), name);
    fs.writeFileSync(file, text);
    const document = await vscode.workspace.openTextDocument(file);
    const editor = await vscode.window.showTextDocument(document);
    await editor.edit(edit => edit.insert(new vscode.Position(1, 0), ' '));
    assert(await document.save(), 'saved');
    return fs.readFileSync(file, 'utf8');
}

const messy = '<ul>\n      <li>x</li>\n</ul>\n';

const tests = {
    async 'leaves .php files to the other formatter'() {
        assert.strictEqual(await save('e.php', messy), messy.replace('\n', '\n '));
    },
    async 'can be turned off'() {
        const config = vscode.workspace.getConfiguration('phpfmtBlood');
        await config.update('formatOnSave', false, vscode.ConfigurationTarget.Global);
        try {
            assert.strictEqual(await save('f.phtml', messy), messy.replace('\n', '\n '));
        } finally {
            await config.update('formatOnSave', undefined, vscode.ConfigurationTarget.Global);
        }
    },
    async 'formats a .php file on request'() {
        await save('g.php', messy);
        await vscode.commands.executeCommand('phpfmtBlood.format');
        assert.strictEqual(vscode.window.activeTextEditor.document.getText(), '<ul>\n    <li>x</li>\n</ul>\n');
    },
    async 'formats on save'() {
        const got = await save('a.phtml', '<ul>\n<?php foreach ($a as $b): ?>\n<li>é <?= $b ?></li>\n<?php endforeach; ?>\n</ul>\n');
        assert.strictEqual(got,
            '<ul>\n    <?php foreach ($a as $b): ?>\n        <li>é <?= $b ?></li>\n    <?php endforeach; ?>\n</ul>\n');
    },
    async 'keeps Windows line endings'() {
        assert.strictEqual(await save('b.phtml', '<?php\r\nif ($a) {\r\nb();\r\n}\r\n'), '<?php\r\nif ($a) {\r\n    b();\r\n}\r\n');
    },
    async 'leaves a half-typed file alone'() {
        assert.strictEqual(await save('c.phtml', "<?php\nif ($a) {\n$b = 'x;\n}\n"), "<?php\n if ($a) {\n$b = 'x;\n}\n");
    },
    async 'formats a whole file like the command line'() {
        const text = fs.readFileSync(path.join(__dirname, 'example.phtml'), 'utf8');
        const flat = text.replace(/^ {4}(?=<div|<\/div)/gm, '');
        assert.notStrictEqual(flat, text);
        assert.strictEqual(await save('d.phtml', flat), text);
    }
};

exports.run = async () => {
    const lines = [];
    let failed = 0;
    for (const [name, test] of Object.entries(tests)) {
        try {
            await test();
            lines.push(`ok   ${name}`);
        } catch (error) {
            failed++;
            lines.push(`FAIL ${name}\n${error.stack}`);
        }
    }
    fs.writeFileSync(process.env.PHPFMT_TEST_LOG, lines.join('\n'));
    if (failed) throw new Error(`${failed} failed`);
};
