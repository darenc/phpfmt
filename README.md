# phpfmt

A formatter for files that mix PHP and HTML, written in Blood. It comes as a command line tool and as a
[VS Code extension](vscode/README.md) that formats `.phtml` files on save.

```php
<select id="day" class="auto">
<option value="">DD</option>
        <?php for ($i = 1; $i <= 31; $i++) : ?>
  <option value="<?=$i?>"><?=$i?></option>
    <?php endfor; ?>
</select>
```

becomes

```php
<select id="day" class="auto">
    <option value="">DD</option>
    <?php for ($i = 1; $i <= 31; $i++) : ?>
        <option value="<?=$i?>"><?=$i?></option>
    <?php endfor; ?>
</select>
```

## What it does

- **Indents PHP with the markup around it.** Inside markup, a PHP tag stands where an HTML tag would, and a
  PHP block indents what it holds. Outside markup, PHP follows its own blocks, and HTML that starts there
  begins at the left margin.
- **Keeps lines to 120 characters.** Long lines break at arguments, operators, attributes, or spaces in text.
  Long PHP and JavaScript strings are split into joined pieces with the same value.
- **Indents scripts and styles** by their brackets.
- **Leaves alone** heredocs, `<pre>`, `<textarea>`, attribute values and strings that span lines.
- **Refuses broken PHP.** A file with an unclosed quote, comment or bracket is reported and not changed.

## Command line

Build it with Blood (made with 0.0.28), then run it:

```
blood build -o phpfmt.exe

phpfmt FILE...           print the formatted files
phpfmt -w FILE...        write the result back to each file
phpfmt --check FILE...   change nothing, and say which files are not formatted
phpfmt < FILE            format standard input
```

| Exit code | Meaning |
|---|---|
| 0 | Done; with `--check`, every file is formatted |
| 1 | With `--check`, a file is not formatted |
| 2 | A file could not be read or written, is not UTF-8, or has broken PHP; or an option is wrong |

## Limits

- Text with no safe place to break, such as a long URL or heredoc line, can stay over 120 characters. The tool
  prints a warning with the line number.
- Some lines right after a `?>` stay at the left margin, because indenting them would print a space that was
  not there. The first `<?php case ?>` after a `<?php switch ?>` is one: PHP allows no output between them.
- The line length and the four-space indent are fixed.

## Development

| File | Job |
|---|---|
| `lex.blood` | Splits a file into HTML, PHP, JavaScript and CSS tokens; finds unclosed PHP |
| `structure.blood` | Matches brackets and works out what each token does to the nesting |
| `layout.blood` | Indents each line and writes the text |
| `wrap.blood` | Picks where to break long lines; `format` is here |
| `main.blood` | The command line |
| `phpfmt_tests.blood` | Tests |
| `vscode/` | The VS Code extension, its packaging script and its tests |

Run `blood check`, `blood test` and `blood lint` after a change. In `vscode/`, `bun run package` builds the
extension with the current formatter, and `bun run test` tries it in a temporary VS Code profile. Both need Windows.
