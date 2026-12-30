# phpfmt for VS Code

Formats `.phtml` files, which mix PHP and HTML. PHP inside markup is indented with that markup, and lines
are kept to 120 characters. PHP with an unclosed quote or bracket is left alone, and the status bar says why.

## Use

`.phtml` files are formatted when you save them, or with Shift+Alt+F. No setting is needed, and the
formatter you use for `.php` files stays in charge of those.

To format a `.php` file with it once, run **phpfmt: Format This File** from the Command Palette. To stop
formatting on save, set `phpfmtBlood.formatOnSave` to `false`.

Keep `editor.formatOnSave` off for `[php]`. VS Code cannot limit it to `.php`, and it runs after extensions
like this one, so your other formatter would have the last word on `.phtml` files.

Lines that could not be shortened are listed under **Output > phpfmt**. `phpfmtBlood.path` selects
another copy of the program.

## Build

`bun run package` builds the formatter and writes `phpfmt-blood.vsix`. `bun run test` installs that file in a
temporary VS Code profile and tries it there.
