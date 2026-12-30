'use strict';
// Builds phpfmt and packs it with the extension into phpfmt-blood.vsix. Needs Blood, and Windows' own tar.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const here = __dirname;
const root = path.dirname(here);
const info = require('./package.json');
const stage = path.join(here, 'build');
const files = path.join(stage, 'extension');
const out = path.join(here, `${info.name}.vsix`);

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(path.join(files, 'bin'), { recursive: true });
// `generic`: run on any 64-bit PC, not only ones with this CPU's features.
execFileSync('blood', ['build', '-o', path.join(files, 'bin', 'phpfmt.exe')], {
    cwd: root, stdio: 'inherit', env: { ...process.env, BLOOD_CPU: 'generic' }
});
for (const name of ['package.json', 'extension.js', 'README.md']) {
    fs.copyFileSync(path.join(here, name), path.join(files, name));
}
fs.writeFileSync(path.join(stage, '[Content_Types].xml'), `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json"/>
  <Default Extension="js" ContentType="application/javascript"/>
  <Default Extension="md" ContentType="text/markdown"/>
  <Default Extension="exe" ContentType="application/octet-stream"/>
  <Default Extension="vsixmanifest" ContentType="text/xml"/>
</Types>
`);
fs.writeFileSync(path.join(stage, 'extension.vsixmanifest'), `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="${info.name}" Version="${info.version}" Publisher="${info.publisher}" TargetPlatform="win32-x64"/>
    <DisplayName>${info.displayName}</DisplayName>
    <Description xml:space="preserve">${info.description}</Description>
    <Categories>${info.categories.join(',')}</Categories>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${info.engines.vscode}"/>
    </Properties>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
  </Assets>
</PackageManifest>
`);
fs.rmSync(out, { force: true });
execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'),
    ['--format', 'zip', '-cf', out, '-C', stage, '?Content_Types?.xml', 'extension.vsixmanifest', 'extension'],
    { stdio: 'inherit' });
fs.rmSync(stage, { recursive: true, force: true });
console.log(`packed ${out}`);
