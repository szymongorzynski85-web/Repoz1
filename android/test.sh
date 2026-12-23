#!/bin/bash
# Uruchamia aplikację na emulatorze: wersję do wydania, a potem "starą", która ma się sama zaktualizować.
set -u
exec > >(tee test.log) 2>&1
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$(ls -d "$ANDROID_HOME"/cmdline-tools/*/bin | tail -1):$PATH"
export ANDROID_AVD_HOME="$HOME/.android/avd"; mkdir -p "$ANDROID_AVD_HOME"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
IMG='system-images;android-34;google_apis;x86_64'
yes | sdkmanager --install emulator platform-tools "$IMG" 2>&1 | grep -viE '^\[|licen|^ *$' | tail -5
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force 2>&1 | tail -3; emulator -list-avds
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 3072 > emulator.txt 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { echo 'BLAD: emulator nie wstal'; tail -30 emulator.txt; exit 1; }
sleep 15
N=$(grep -o '"numer": [0-9]*' wersja.json | grep -o '[0-9]*')
czekaj() { for _ in $(seq 120); do adb logcat -d -s Siepacz | grep -q "$1" && { echo "OK: $1"; return; }; sleep 2; done
  echo "BLAD: brak $1"; adb logcat -d | grep -iE 'siepacz|chromium|AndroidRuntime' | tail -60; adb exec-out screencap -p > ekran.png; exit 1; }
start() { adb logcat -c; adb shell am force-stop pl.krewistal.gra; adb shell am start -W -n pl.krewistal.gra/pl.siepacz.gra.MainActivity | grep -E 'Status|TotalTime'; }
echo "== wydanie"; adb install -r KrewIStal.apk | tail -1; start; czekaj "GOTOWE $N"
echo "== stara wersja aktualizuje sie z GitHuba"; adb uninstall pl.krewistal.gra; adb install -r stara.apk | tail -1; start; czekaj "GOTOWE 0"; czekaj "POBRANO $N"
sleep 5; start; czekaj "GOTOWE $N"; sleep 12
adb exec-out screencap -p > ekran.png; adb logcat -d | grep -iE 'AndroidRuntime.*FATAL' && exit 1
echo "== dzwiek po zminimalizowaniu i wyjscie (tylko raport)"
U=$(adb shell dumpsys package pl.krewistal.gra | grep -om1 'userId=[0-9]*' | cut -d= -f2)
gra() { adb shell dumpsys audio | grep "u/pid:$U/" | grep -o 'state:[a-z]*' | sort | uniq -c | tr '\n' ' '; adb shell dumpsys media.audio_flinger 2>/dev/null | grep -c "$(adb shell pidof pl.krewistal.gra)" ; }
adb shell input tap 540 900; sleep 6; echo "w lobby: $(gra)"
adb shell input keyevent HOME; sleep 5; echo "zminimalizowana: $(gra)"
adb shell am start -n pl.krewistal.gra/pl.siepacz.gra.MainActivity >/dev/null; sleep 5; echo "po powrocie: $(gra)"
for _ in 1 2 3 4; do adb shell uiautomator dump /sdcard/u.xml 2>&1 | tail -1; B=$(adb shell cat /sdcard/u.xml | grep -o '<node[^>]*Wyjd[^>]*>' | grep -o 'bounds="[^"]*"' | head -1 | grep -o '[0-9]*' | tr '\n' ' '); [ -n "$B" ] && break; sleep 3; done
echo "ikona wyjscia: $B"; if [ -n "$B" ]; then set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 4; adb logcat -d -s Siepacz | grep WYJSCIE; adb shell dumpsys activity activities | grep -c 'ActivityRecord.*pl.krewistal' | sed 's/^/otwarte okna gry: /'; fi
echo 'WSZYSTKO OK'
