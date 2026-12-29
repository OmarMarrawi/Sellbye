# Sellbye Android-App (TWA)

Die installierbare Android-App ist eine **Trusted Web Activity**: eine
WebView-Hülle, die die Sellbye-Website lädt. Kein eigener Code, kein zweiter
Server — die App zeigt die laufende Seite.

## Was hier liegt

| Datei | Zweck |
|---|---|
| `../sellbye-v1.apk` | Installierbare App (1,08 MB), signiert |
| `../sellbye-v1.aab` | App-Bundle für Google Play (1,14 MB) |
| `twa-manifest.json` | Die Bauanleitung: Adresse, Name, Farben, Icon, Schlüssel |
| `gen-twa.js` | Erzeugt das Android-Projekt aus `twa-manifest.json` |

## Was in der App steht

| Feld | Wert |
|---|---|
| Paketname | `com.sellbye.app` |
| Anzeigename | Sellbye |
| Adresse | `http://192.168.0.220:3000` |
| Startseite | `/` |
| Statusleiste | `#005F5F` (Petrol) |
| Splash-Hintergrund | `#FDFBF7` (Papierweiß) |
| Ausrichtung | Hochformat |
| minSdk / targetSdk | 24 / 36 |
| Version | 1 |

## Wie man sie aufs Handy bekommt

1. Der Rechner muss laufen und `http://192.168.0.220:3000` erreichbar sein.
2. `sellbye-v1.apk` aufs Handy kopieren (USB, Messenger, Cloud).
3. Auf dem Handy antippen, „Installation aus unbekannten Quellen" erlauben.

**Wichtig:** Die App öffnet die Adresse `192.168.0.220`. Wechselt das WLAN
oder die IP des Rechners, findet die App die Seite nicht mehr. Für eine
dauerhafte Adresse braucht es HTTPS-Hosting.

## Was fehlt für eine echte Veröffentlichung

- **HTTPS**: Die Adresse ist `http://` im lokalen Netz. Chrome erkennt eine
  TWA nur über eine verifizierte HTTPS-Adresse; sonst zeigt die App die Seite
  in einem WebView mit Adressleiste. Deshalb wurde in `app/build.gradle`
  die feste `https://`-Verkettung auf `http://` umgestellt — sonst wirft das
  Gerät `ERR_SSL_PROTOCOL_ERROR`, weil der Server kein TLS spricht.
- **`/.well-known/assetlinks.json`**: muss auf dem Server liegen, mit dem
  SHA-256 des Signaturschlüssels:
  `4A:46:4F:94:D4:27:0A:46:1D:16:B6:14:C6:C5:97:CA:D5:F2:37:53:04:33:85:98:43:83:2E:40:5C:2C:B5:C8`
- **Schlüssel**: `android.keystore` (Passwort `sellbye123`, Alias `sellbye`).
  Für Play Store aufbewahren — ohne ihn sind Updates nicht möglich.

## Neu bauen

```sh
# im Ordner /tmp/apk
node gen-twa.js
cd sellbye
keytool -genkeypair -keystore android.keystore -alias sellbye \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass sellbye123 -keypass sellbye123 \
  -dname "CN=Sellbye, OU=Mobile, O=Sellbye, L=Damascus, C=SY"
JAVA_HOME=... ANDROID_HOME=... \
  BUBBLEWRAP_KEYSTORE_PASSWORD=sellbye123 BUBBLEWRAP_KEY_PASSWORD=sellbye123 \
  node ../node_modules/@bubblewrap/cli/bin/bubblewrap.js build
```
