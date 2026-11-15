/*
 * Builds the Dynamics 365 solution for Modern UI - no server files, installs like any solution.
 *
 *   node tools/build-solution.js [--config <file>] [--lang 1033] [--version 1.2.0.0] [--out dist]
 *
 *   --config   the settings file to ship (default uclient/modern/modern.config.js). Keep one file per brand.
 *   --lang     the base language (LCID) of the target organisation. An import only works when it matches.
 *   --version  solution version (default: the runtime VERSION + ".0"). Raise it for every new release.
 *
 * Output (dist/):
 *   ModernUI_<v>_managed.zip  install this one: its top-bar button merges with the org's own ribbon
 *                             customisations, and deleting the solution removes everything again
 *   ModernUI_<v>.zip          unmanaged source. CAUTION: importing an unmanaged application ribbon
 *                             replaces the org's existing unmanaged top-bar customisations
 *   webresources/             the five web resources as they are uploaded (used by the test harness)
 *
 * Contents: web resources mui_/modernui/loader.js, modern.config.js, modern.js, modern.css (all fonts
 * inlined, web resources cannot be .woff2) and icon.svg, plus one application-ribbon button
 * (Mscrm.GlobalTab.New = Unified Interface top bar) whose enable rule loads the runtime on every page.
 * Ids are derived from names, so every build and every version updates the same records.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { zip } = require('./zip');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const root = path.resolve(__dirname, '..');
const modern = path.join(root, 'uclient', 'modern');
const solSrc = path.join(root, 'solution');
const outDir = path.resolve(root, arg('out', 'dist'));
const lang = +arg('lang', 1033);
const configFile = path.resolve(arg('config', path.join(modern, 'modern.config.js')));

const runtime = fs.readFileSync(path.join(modern, 'modern.js'), 'utf8');
const runtimeVersion = (runtime.match(/VERSION = '([^']+)'/) || [])[1];
if (!runtimeVersion) throw new Error('VERSION not found in modern.js');
const version = arg('version', runtimeVersion + '.0');
if (!/^\d+\.\d+\.\d+\.\d+$/.test(version)) throw new Error('version must look like 1.2.0.0');

const UNIQUE = 'ModernUI';
const PREFIX = 'mui';
const PATH = PREFIX + '_/modernui/';
const ENC = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---- web resources -------------------------------------------------------------------------------
let css = fs.readFileSync(path.join(modern, 'modern.css'), 'utf8');
css = css.replace(/url\("fonts\/([^"]+\.woff2)"\)/g, (m, f) => {
    const p = path.join(modern, 'fonts', f);
    if (!fs.existsSync(p)) throw new Error('font missing: ' + f);
    return 'url("data:font/woff2;base64,' + fs.readFileSync(p).toString('base64') + '")';
});
if (/url\("fonts\//.test(css)) throw new Error('a font reference was not inlined');

const cfg = fs.readFileSync(configFile, 'utf8');
if (!/window\.ModernUIConfig\s*=/.test(cfg)) throw new Error(configFile + ' does not set window.ModernUIConfig');

const resources = [
    { name: PATH + 'loader.js', display: 'Modern UI - loader (top-bar button)', type: 3, data: fs.readFileSync(path.join(solSrc, 'loader.js')) },
    { name: PATH + 'modern.config.js', display: 'Modern UI - settings (edit me)', type: 3, data: Buffer.from(cfg, 'utf8') },
    { name: PATH + 'modern.js', display: 'Modern UI - runtime ' + runtimeVersion, type: 3, data: Buffer.from(runtime, 'utf8') },
    { name: PATH + 'modern.css', display: 'Modern UI - styles ' + runtimeVersion, type: 2, data: Buffer.from(css, 'utf8') },
    { name: PATH + 'icon.svg', display: 'Modern UI - icon', type: 11, data: fs.readFileSync(path.join(solSrc, 'icon.svg')) }
];
function guid(seed) {               // stable name-based id (RFC 4122 v5 layout)
    const h = crypto.createHash('sha1').update('ModernUI/' + seed).digest();
    h[6] = (h[6] & 0x0f) | 0x50; h[8] = (h[8] & 0x3f) | 0x80;
    const x = h.toString('hex').slice(0, 32);
    return x.slice(0, 8) + '-' + x.slice(8, 12) + '-' + x.slice(12, 16) + '-' + x.slice(16, 20) + '-' + x.slice(20, 32);
}
resources.forEach((r) => {
    r.id = guid(r.name);
    r.file = '/WebResources/' + r.name.replace(/[^A-Za-z0-9_]/g, '') + r.id.toUpperCase();
    if (r.data.length > 4 * 1024 * 1024) throw new Error(r.name + ' is over 4 MB');
});

// ---- application ribbon: one top-bar button --------------------------------------------------------
const labels = {
    'mui.ModernUI.Appearance.Button.LabelText': { 1033: 'Appearance', 1065: 'ظاهر' },
    'mui.ModernUI.Appearance.Button.Alt': { 1033: 'Appearance', 1065: 'ظاهر' },
    'mui.ModernUI.Appearance.Button.ToolTipTitle': { 1033: 'Modern UI', 1065: 'رابط کاربری مدرن' },
    'mui.ModernUI.Appearance.Button.ToolTipDescription': { 1033: 'Turn the modern look on and choose its theme, colour and density.', 1065: 'ظاهر مدرن را روشن کنید و پوسته، رنگ و تراکم آن را انتخاب کنید.' }
};
const LIB = '$webresource:' + PATH + 'loader.js';
const locLabels = Object.keys(labels).map((id) => {
    const t = Object.assign({}, labels[id]);
    if (!t[lang]) t[lang] = t[1033];
    return '        <LocLabel Id="' + id + '">\n          <Titles>\n' +
        Object.keys(t).map((l) => '            <Title description="' + ENC(t[l]) + '" languagecode="' + l + '" />').join('\n') +
        '\n          </Titles>\n        </LocLabel>';
}).join('\n');
const ribbon = `    <RibbonDiffXml>
      <CustomActions>
        <CustomAction Id="mui.ModernUI.Appearance.CustomAction" Location="Mscrm.GlobalTab.New.Controls._children" Sequence="5">
          <CommandUIDefinition>
            <Button Id="mui.ModernUI.Appearance.Button" Command="mui.ModernUI.Appearance.Command" Sequence="5" TemplateAlias="o1" LabelText="$LocLabels:mui.ModernUI.Appearance.Button.LabelText" Alt="$LocLabels:mui.ModernUI.Appearance.Button.Alt" ToolTipTitle="$LocLabels:mui.ModernUI.Appearance.Button.ToolTipTitle" ToolTipDescription="$LocLabels:mui.ModernUI.Appearance.Button.ToolTipDescription" ModernImage="$webresource:${PATH}icon.svg" />
          </CommandUIDefinition>
        </CustomAction>
      </CustomActions>
      <Templates>
        <RibbonTemplates Id="Mscrm.Templates"></RibbonTemplates>
      </Templates>
      <CommandDefinitions>
        <CommandDefinition Id="mui.ModernUI.Appearance.Command">
          <EnableRules>
            <EnableRule Id="mui.ModernUI.Boot.EnableRule" />
          </EnableRules>
          <DisplayRules>
            <DisplayRule Id="mui.ModernUI.UnifiedInterface.DisplayRule" />
          </DisplayRules>
          <Actions>
            <JavaScriptFunction FunctionName="mui_ModernUI_open" Library="${LIB}" />
          </Actions>
        </CommandDefinition>
      </CommandDefinitions>
      <RuleDefinitions>
        <TabDisplayRules />
        <DisplayRules>
          <DisplayRule Id="mui.ModernUI.UnifiedInterface.DisplayRule">
            <CommandClientTypeRule Type="Legacy" InvertResult="true" />
          </DisplayRule>
        </DisplayRules>
        <EnableRules>
          <EnableRule Id="mui.ModernUI.Boot.EnableRule">
            <CustomRule FunctionName="mui_ModernUI_boot" Library="${LIB}" Default="true" />
          </EnableRule>
        </EnableRules>
      </RuleDefinitions>
      <LocLabels>
${locLabels}
      </LocLabels>
    </RibbonDiffXml>`;

// ---- customizations.xml / solution.xml / [Content_Types].xml ----------------------------------------
const webResourcesXml = resources.map((r) => `    <WebResource>
      <WebResourceId>{${r.id}}</WebResourceId>
      <Name>${ENC(r.name)}</Name>
      <DisplayName>${ENC(r.display)}</DisplayName>
      <WebResourceType>${r.type}</WebResourceType>
      <IntroducedVersion>${version}</IntroducedVersion>
      <IsEnabledForMobileClient>0</IsEnabledForMobileClient>
      <IsAvailableForMobileOffline>0</IsAvailableForMobileOffline>
      <IsCustomizable>1</IsCustomizable>
      <CanBeDeleted>1</CanBeDeleted>
      <IsHidden>0</IsHidden>
      <FileName>${r.file}</FileName>
    </WebResource>`).join('\n');

const customizations = `<ImportExportXml xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <Entities></Entities>
  <Roles></Roles>
  <Workflows></Workflows>
  <FieldSecurityProfiles></FieldSecurityProfiles>
  <Templates />
${ribbon}
  <EntityMaps />
  <EntityRelationships />
  <OrganizationSettings />
  <optionsets />
  <WebResources>
${webResourcesXml}
  </WebResources>
  <CustomControls />
  <EntityDataProviders />
  <Languages>
    <Language>${lang}</Language>
  </Languages>
</ImportExportXml>`;

const nil = (n) => `          <${n} xsi:nil="true"></${n}>`;
const address = (no) => `        <Address>
          <AddressNumber>${no}</AddressNumber>
${['AddressTypeCode', 'City', 'County', 'Country', 'Fax', 'FreightTermsCode', 'ImportSequenceNumber', 'Latitude', 'Line1', 'Line2', 'Line3', 'Longitude', 'Name', 'PostalCode', 'PostOfficeBox', 'PrimaryContactName', 'ShippingMethodCode', 'StateOrProvince', 'Telephone1', 'Telephone2', 'Telephone3', 'TimeZoneRuleVersionNumber', 'UPSZone', 'UTCOffset', 'UTCConversionTimeZoneCode'].map(nil).join('\n')}
        </Address>`;
const solution = (managed) => `<ImportExportXml version="9.0.45.11" SolutionPackageVersion="9.0" languagecode="${lang}" generatedBy="OnPremise" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <SolutionManifest>
    <UniqueName>${UNIQUE}</UniqueName>
    <LocalizedNames>
      <LocalizedName description="Modern UI for Dynamics 365" languagecode="${lang}" />
    </LocalizedNames>
    <Descriptions>
      <Description description="Modern look for the Unified Interface: theme, dark mode, accent colours, density, command palette. Settings: web resource ${PATH}modern.config.js. Remove the solution to restore the standard look." languagecode="${lang}" />
    </Descriptions>
    <Version>${version}</Version>
    <Managed>${managed ? 1 : 0}</Managed>
    <Publisher>
      <UniqueName>ModernUI</UniqueName>
      <LocalizedNames>
        <LocalizedName description="Modern UI" languagecode="${lang}" />
      </LocalizedNames>
      <Descriptions>
        <Description description="Publisher of the Modern UI solution" languagecode="${lang}" />
      </Descriptions>
      <EMailAddress xsi:nil="true"></EMailAddress>
      <SupportingWebsiteUrl xsi:nil="true"></SupportingWebsiteUrl>
      <CustomizationPrefix>${PREFIX}</CustomizationPrefix>
      <CustomizationOptionValuePrefix>63041</CustomizationOptionValuePrefix>
      <Addresses>
${address(1)}
${address(2)}
      </Addresses>
    </Publisher>
    <RootComponents>
${resources.map((r) => `      <RootComponent type="61" schemaName="${ENC(r.name)}" behavior="0" />`).join('\n')}
      <RootComponent type="50" schemaName=":RibbonDiffXml" behavior="0" />
    </RootComponents>
    <MissingDependencies />
  </SolutionManifest>
</ImportExportXml>`;

const contentTypes = '<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="xml" ContentType="application/octet-stream" />' +
    resources.map((r) => '<Override PartName="' + r.file + '" ContentType="application/octet-stream" />').join('') + '</Types>';

// ---- write ---------------------------------------------------------------------------------------------
fs.mkdirSync(outDir, { recursive: true });
const tag = version.replace(/\./g, '_');
for (const managed of [true, false]) {
    const entries = [
        { name: '[Content_Types].xml', data: contentTypes },
        { name: 'solution.xml', data: solution(managed) },
        { name: 'customizations.xml', data: customizations }
    ].concat(resources.map((r) => ({ name: r.file.slice(1), data: r.data })));
    const file = path.join(outDir, UNIQUE + '_' + tag + (managed ? '_managed' : '') + '.zip');
    fs.writeFileSync(file, zip(entries));
    console.log('wrote ' + path.relative(root, file) + ' (' + Math.round(fs.statSync(file).size / 1024) + ' KB)');
}
const wrDir = path.join(outDir, 'webresources', PREFIX + '_', 'modernui');
fs.mkdirSync(wrDir, { recursive: true });
resources.forEach((r) => fs.writeFileSync(path.join(wrDir, path.basename(r.name)), r.data));
console.log('web resources: ' + resources.map((r) => path.basename(r.name) + ' ' + Math.round(r.data.length / 1024) + ' KB').join(', '));
console.log('solution ' + UNIQUE + ' ' + version + ', base language ' + lang + ', settings from ' + path.relative(root, configFile));
