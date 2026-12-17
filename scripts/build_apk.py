"""
Compiles, zipaligns, signs (with a local non-repo personal keystore), and verifies
the Mult-eClass Android Release APK, placing the ready-to-upload APK at:
  releases/Mult-eClass-v<version>.apk
Also checks for connected Android devices via adb.
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ANDROID_DIR = ROOT / "android"
RELEASES_DIR = ROOT / "releases"
LOCAL_APPDATA = Path(os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local")))
TOOLCHAIN_DIR = LOCAL_APPDATA / "AndroidToolchain"
JDK_BASE = TOOLCHAIN_DIR / "jdk17"
SDK_DIR = LOCAL_APPDATA / "Android" / "Sdk"
KEYSTORE = TOOLCHAIN_DIR / "multeclass-personal.jks"
KEY_ALIAS = os.environ.get("MULTECLASS_KEY_ALIAS", "multeclass")
KEY_PASS = os.environ.get("MULTECLASS_KEY_PASS", "changeit-local-only")


def find_java_home() -> Path:
    if os.environ.get("JAVA_HOME") and Path(os.environ["JAVA_HOME"]).exists():
        return Path(os.environ["JAVA_HOME"])
    for exe in JDK_BASE.rglob("bin/java.exe"):
        return exe.parent.parent
    raise RuntimeError("OpenJDK 17 not found. Run scripts/setup_android_sdk.py first.")


def run(cmd: list[str], cwd: Path, env: dict[str, str], check: bool = True) -> subprocess.CompletedProcess:
    print(f"$ {' '.join(cmd)}")
    return subprocess.run(cmd, cwd=str(cwd), env=env, check=check)


def main() -> None:
    java_home = find_java_home()
    build_tools = SDK_DIR / "build-tools" / "34.0.0"
    platform_tools = SDK_DIR / "platform-tools"
    if not build_tools.exists():
        raise RuntimeError(f"Missing Android build-tools at {build_tools}. Run setup_android_sdk.py first.")

    env = os.environ.copy()
    env["JAVA_HOME"] = str(java_home)
    env["ANDROID_HOME"] = str(SDK_DIR)
    env["ANDROID_SDK_ROOT"] = str(SDK_DIR)
    env["PATH"] = f"{java_home / 'bin'};{build_tools};{platform_tools};{env.get('PATH', '')}"

    # Ensure local.properties points to SDK
    escaped_sdk = str(SDK_DIR).replace("\\", "\\\\")
    (ANDROID_DIR / "local.properties").write_text(f"sdk.dir={escaped_sdk}\n", encoding="utf-8")

    # 1. Compile release APK via Gradle wrapper
    print("\n1) Building Android Release APK with Gradle...")
    gradlew = str(ANDROID_DIR / "gradlew.bat")
    run([gradlew, "assembleRelease", "--no-daemon"], cwd=ANDROID_DIR, env=env)

    unsigned_apk = ANDROID_DIR / "app" / "build" / "outputs" / "apk" / "release" / "app-release-unsigned.apk"
    if not unsigned_apk.exists():
        raise FileNotFoundError(f"Expected unsigned release APK at {unsigned_apk}")

    # 2. Ensure local personal signing keystore exists (outside git repo)
    TOOLCHAIN_DIR.mkdir(parents=True, exist_ok=True)
    if not KEYSTORE.exists():
        print("\n2) Generating local personal Android signing keystore (outside git repo)...")
        keytool = str(java_home / "bin" / "keytool.exe")
        run(
            [
                keytool, "-genkeypair", "-v",
                "-keystore", str(KEYSTORE),
                "-alias", KEY_ALIAS,
                "-keyalg", "RSA",
                "-keysize", "2048",
                "-validity", "10000",
                "-storepass", KEY_PASS,
                "-keypass", KEY_PASS,
                "-dname", "CN=Mult-eClass Personal, OU=Tabletop, O=Melios, L=Local, ST=Local, C=US",
            ],
            cwd=ROOT,
            env=env,
        )

    # 3. Zipalign & Sign with apksigner
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    app_version = pkg.get("version", "1.0.0")
    RELEASES_DIR.mkdir(parents=True, exist_ok=True)
    aligned_apk = RELEASES_DIR / "Mult-eClass-aligned.apk"
    final_apk = RELEASES_DIR / f"Mult-eClass-v{app_version}.apk"
    if aligned_apk.exists():
        aligned_apk.unlink()
    if final_apk.exists():
        final_apk.unlink()

    print(f"\n3) Zipaligning and signing APK v{app_version} (v1 + v2 + v3 schemes)...")
    zipalign = str(build_tools / "zipalign.exe")
    apksigner = str(build_tools / "apksigner.bat")
    run([zipalign, "-p", "-f", "-v", "4", str(unsigned_apk), str(aligned_apk)], cwd=ROOT, env=env)
    run(
        [
            apksigner, "sign",
            "--ks", str(KEYSTORE),
            "--ks-key-alias", KEY_ALIAS,
            "--ks-pass", f"pass:{KEY_PASS}",
            "--key-pass", f"pass:{KEY_PASS}",
            "--out", str(final_apk),
            str(aligned_apk),
        ],
        cwd=ROOT,
        env=env,
    )
    aligned_apk.unlink(missing_ok=True)
    idsig = RELEASES_DIR / f"Mult-eClass-v{app_version}.apk.idsig"
    idsig.unlink(missing_ok=True)

    # 4. Verify signature and dump APK metadata
    print("\n4) Verifying APK signature and metadata...")
    run([apksigner, "verify", "--verbose", str(final_apk)], cwd=ROOT, env=env)
    aapt2 = str(build_tools / "aapt2.exe")
    res_dump = subprocess.run([aapt2, "dump", "badging", str(final_apk)], env=env, capture_output=True, text=True)
    for line in res_dump.stdout.splitlines():
        if line.startswith(("package:", "sdkVersion:", "targetSdkVersion:", "uses-permission:", "application-label:", "application-icon-")):
            print("  ", line)

    size_mb = final_apk.stat().st_size / (1024 * 1024)
    print(f"\nSUCCESS! Signed Release APK ready: {final_apk} ({size_mb:.2f} MB)")

    # 5. Check connected Android devices via adb
    adb = platform_tools / "adb.exe"
    if adb.exists():
        print("\n5) Checking for connected Android devices/emulators via adb...")
        res_adb = subprocess.run([str(adb), "devices"], env=env, capture_output=True, text=True)
        print(res_adb.stdout.strip())


if __name__ == "__main__":
    main()
