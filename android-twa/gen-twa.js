/*
 * Bubblewrap-Projekt erzeugen, ohne inquirer.
 *
 * `bubblewrap init` fragt alles interaktiv ab und bricht in einer Pipe mit
 * ERR_USE_AFTER_CLOSE ab. Hier wird derselbe Ablauf direkt gefahren:
 * TwaManifest aus dem Web-Manifest bauen, Projekt generieren, Manifest
 * speichern. Der Signierschlüssel entsteht separat mit keytool.
 */
const path = require("path");
const fs = require("fs");

const CLI = path.join(__dirname, "node_modules/@bubblewrap/cli");
const CORE = path.join(__dirname, "node_modules/@bubblewrap/core");
const { TwaManifest, TwaGenerator, ConsoleLog } = require(CORE);
const { generateTwaProject, generateManifestChecksumFile } = require(
  path.join(CLI, "dist/lib/cmds/shared"),
);

const targetDirectory = path.join(__dirname, "sellbye");

const overrides = {
  host: "192.168.0.220:3000",
  startUrl: "/",
  name: "Sellbye",
  launcherName: "Sellbye",
  packageId: "com.sellbye.app",
  appVersionCode: 1,
  appVersionName: "1.0.0",
  display: "standalone",
  orientation: "portrait",
  themeColor: "#005f5f",
  backgroundColor: "#fdfbf7",
  iconUrl: "http://localhost:3000/icons/icon-512.png",
  maskableIconUrl: "http://localhost:3000/icons/icon-512-maskable.png",
  monochromeIconUrl: undefined,
  signingKey: { path: path.join(targetDirectory, "android.keystore"), alias: "sellbye" },
  shortcuts: [],
  features: {},
  enableNotifications: false,
  enableSiteSettingsShortcut: true,
  fallbackType: "webview",
};

(async () => {
  fs.mkdirSync(targetDirectory, { recursive: true });

  // Alles, was das Web-Manifest hergibt, und dann die eigenen Werte darüber.
  const base = await TwaManifest.fromWebManifest("http://localhost:3000/manifest.webmanifest");
  const json = { ...base.toJson(), ...overrides };
  const twaManifest = new TwaManifest(json);

  const problem = twaManifest.validate();
  if (problem) throw new Error(`twa-manifest ungültig: ${problem}`);

  const log = new ConsoleLog("gen-twa");
  const prompt = {
    printMessage: async () => {},
    downloadFile: async (url, filename) => {
      process.stdout.write(`  Icon: ${url}\n`);
      const res = await fetch(url);
      if (!res.ok) throw new Error(`Icon nicht erreichbar: ${url} (${res.status})`);
      fs.mkdirSync(path.dirname(filename), { recursive: true });
      fs.writeFileSync(filename, Buffer.from(await res.arrayBuffer()));
    },
  };

  await twaManifest.saveToFile(path.join(targetDirectory, "twa-manifest.json"));
  await generateTwaProject(prompt, new TwaGenerator(), targetDirectory, twaManifest);
  await generateManifestChecksumFile(
    path.join(targetDirectory, "twa-manifest.json"),
    targetDirectory,
  );

  process.stdout.write(`\nProjekt liegt in ${targetDirectory}\n`);
})().catch((err) => {
  console.error("FEHLER:", err.message);
  process.exit(1);
});
