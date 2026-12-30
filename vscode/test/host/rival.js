'use strict';
// Stands in for another PHP formatter: removes all indentation.
const vscode = require('vscode');

exports.activate = context => context.subscriptions.push(
    vscode.languages.registerDocumentFormattingEditProvider('php', {
        provideDocumentFormattingEdits(document) {
            const text = document.getText();
            const all = new vscode.Range(document.positionAt(0), document.positionAt(text.length));
            return [vscode.TextEdit.replace(all, text.replace(/^[ \t]+/gm, ''))];
        }
    })
);
