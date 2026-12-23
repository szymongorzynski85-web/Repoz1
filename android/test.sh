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
RAZ=0
powod() { adb logcat -b crash -d | tail -45 | cut -c1-200; adb logcat -d | grep -iE 'lowmemorykiller|lmkd|libc *:|Fatal signal|Killing .*krewistal' | tail -8 | cut -c1-220; adb shell dumpsys activity exit-info pl.krewistal.gra | grep -m3 -E 'reason=|description='; adb shell free -m | head -2; }
czekaj() { for _ in $(seq 120); do adb logcat -d -s Siepacz | grep -q "$1" && { echo "OK: $1"; return; }
    if [ $RAZ = 0 ] && [ -z "$(adb shell pidof pl.krewistal.gra)" ]; then RAZ=1; echo "UWAGA: aplikacja zniknela przed '$1', powod:"; powod; adb shell am start -W -n pl.krewistal.gra/pl.siepacz.gra.MainActivity | grep Status; fi; sleep 2; done
  echo "BLAD: brak $1"; adb logcat -d | grep -iE 'siepacz|chromium|AndroidRuntime' | tail -60; adb exec-out screencap -p > ekran.png; exit 1; }
start() { adb logcat -c; adb shell am force-stop pl.krewistal.gra; adb shell am start -W -n pl.krewistal.gra/pl.siepacz.gra.MainActivity | grep -E 'Status|TotalTime'; }
echo "== wydanie"; adb install -r KrewIStal.apk | tail -1; start; czekaj "GOTOWE $N"
echo "== stara wersja aktualizuje sie z GitHuba"; adb uninstall pl.krewistal.gra; adb install -r stara.apk | tail -1; start; czekaj "GOTOWE 0"; czekaj "POBRANO $N"
sleep 5; start; czekaj "GOTOWE $N"; sleep 12
adb exec-out screencap -p > ekran.png; adb logcat -d | grep -iE 'AndroidRuntime.*FATAL' && exit 1
echo "== dzwiek po zminimalizowaniu i wyjscie"
pip install -q websocket-client 2>&1 | tail -1
echo "pid: $(adb shell pidof pl.krewistal.gra)"; adb shell cat /proc/net/unix | grep -a devtools | awk '{print $NF}' | sort -u
adb shell dumpsys package pl.krewistal.gra | grep -m2 -E 'flags=|versionName'
G=$(adb shell cat /proc/net/unix | grep -ao 'webview_devtools_remote_[0-9]*' | sort -u | tail -1); adb forward tcp:9222 "localabstract:$G"; curl -s -m 10 http://127.0.0.1:9222/json | head -c 400
gra() { python3 android/js.py "$1"; }
oczekuj() { W=$(gra "$2"); echo "$1: $W"; [ "$W" = "$3" ] || { echo "BLAD: oczekiwano $3"; BLEDY=1; }; }
BLEDY=0; adb shell input tap 540 900; sleep 6
oczekuj 'w lobby' 'SND.ctx.state' running
adb shell input keyevent HOME; sleep 5; oczekuj 'zminimalizowana' 'document.hidden+" "+SND.ctx.state' 'true suspended'
adb shell am start -n pl.krewistal.gra/pl.siepacz.gra.MainActivity >/dev/null; sleep 6; oczekuj 'po powrocie' 'document.hidden+" "+SND.ctx.state' 'false running'
oczekuj 'ikona wyjscia widoczna' '!$("bExit").hidden&&$("bExit").offsetWidth>30' True
gra 'setTimeout(()=>$("bExit").click(),300),1'; sleep 5
adb logcat -d -s Siepacz | grep WYJSCIE || BLEDY=1
adb shell dumpsys activity activities | grep -n 'krewistal' | cut -c1-170 | head -12
adb shell dumpsys activity activities | grep -E 'topResumedActivity|mFocusedApp' | head -2
echo "ostatnie aplikacje: $(adb shell dumpsys activity recents | grep -c 'Recent #.*krewistal')"
O=$(adb shell dumpsys activity activities | grep -cE 'topResumedActivity.*krewistal|state=(RESUMED|PAUSED|STOPPED|INITIALIZING).*krewistal'); K=$(adb shell dumpsys window windows | grep -c 'Window #.*krewistal'); echo "aktywne okna gry po wyjsciu: $O, na ekranie: $K"; [ "$O$K" = 00 ] || BLEDY=1
[ $BLEDY = 0 ] || { echo 'BLAD w tescie dzwieku lub wyjscia'; exit 1; }
echo 'WSZYSTKO OK'
