#!/bin/bash
# Rebuild data, web app and APK from this repo. Signing tools and the keystore live outside the
# repo (/home/claude/intellect-quiz/android; the keystore is also on Google Drive, never in git).
set -e
R=$(cd "$(dirname "$0")/.." && pwd)
T=${ZT_TOOLS:-/home/claude/intellect-quiz/android}
python3 $R/src/build_data.py
cp $R/src/app/index.html $R/index.html
# "web": code-only update — the site and the APKs (through their loader) pick it up automatically.
if [ "$1" = "web" ]; then echo "web updated: v$(grep -oP 'const APP_VERSION="\K[0-9.]+' $R/index.html | head -1)"; exit 0; fi
VER=$(grep -oP 'const APP_VERSION="\K[0-9.]+' $R/index.html | head -1)
CODE=$(echo "$VER" | awk -F. '{print $1*100+$2}')
A=$T/src
rm -rf $A/assets/www && mkdir -p $A/assets/www
cp $R/index.html $A/assets/www/app.html
cp $R/data.js $A/assets/www/
sed "s/__BUNDLED__/$VER/" $R/src/app/loader.html > $A/assets/www/index.html
sed -i "s/versionCode: .*/versionCode: $CODE/; s/versionName: .*/versionName: '$VER'/" $A/apktool.yml
sed -i "s/const-string v0, \"[0-9.]*\"/const-string v0, \"$VER\"/" $A/smali/ua/intellect/zirky/Bridge.smali
KP=${ZT_KSPASS:-$(cat $T/kspass)}
rm -rf $T/out && cd $T
java -jar apktool.jar b src -o out/unsigned.apk >/dev/null
java -jar signer.jar -a out/unsigned.apk -o out/ --ks zirky.keystore --ksAlias zirky --ksPass "$KP" --ksKeyPass "$KP" >/dev/null
cp out/unsigned-aligned-signed.apk $R/zirkovi-testy.apk
python3 - "$R/config.json" "$VER" <<'P'
import json,sys;c=json.load(open(sys.argv[1]));c.setdefault('apk',{})['version']=sys.argv[2];json.dump(c,open(sys.argv[1],'w'),ensure_ascii=False)
P
touch $R/.nojekyll
echo "built v$VER ($CODE): $(stat -c%s $R/zirkovi-testy.apk) bytes"
