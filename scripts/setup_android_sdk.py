"""
Downloads and configures portable OpenJDK 17 (Adoptium Temurin) and official Google
Android SDK Command-Line Tools (API 34 + Build-Tools 34.0.0 + platform-tools) in user-local
AppData folders so Mult-eClass can build and verify real Android APKs without admin rights.
"""
from __future__ import annotations

import os
import shutil
import subprocess
import zipfile
from pathlib import Path

import requests

LOCAL_APPDATA = Path(os.environ.get("LOCALAPPDATA", str(Path.home() / "AppData" / "Local")))
TOOLCHAIN_DIR = LOCAL_APPDATA / "AndroidToolchain"
JDK_BASE = TOOLCHAIN_DIR / "jdk17"
SDK_DIR = LOCAL_APPDATA / "Android" / "Sdk"
CMDLINE_DIR = SDK_DIR / "cmdline-tools" / "latest"

TEMURIN_URL = "https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse"
ANDROID_CMDLINE_URL = "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip"

ROOT = Path(__file__).resolve().parent.parent


def download_file(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 10_000_000:
        print(f"   Using cached download: {dest.name}")
        return
    print(f"   Downloading {url} -> {dest.name} ...")
    with requests.get(url, stream=True, timeout=180) as r:
        r.raise_for_status()
        total = int(r.headers.get("content-length", 0))
        done = 0
        with open(dest, "wb") as f:
            for chunk in r.iter_content(chunk_size=1024 * 512):
                if chunk:
                    f.write(chunk)
                    done += len(chunk)
        print(f"   Downloaded {done / (1024*1024):.1f} MB (expected {total / (1024*1024):.1f} MB)")


def find_java_home() -> Path | None:
    if JDK_BASE.exists():
        for exe in JDK_BASE.rglob("bin/java.exe"):
            return exe.parent.parent
    return None


def main() -> None:
    TOOLCHAIN_DIR.mkdir(parents=True, exist_ok=True)
    SDK_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Portable OpenJDK 17
    java_home = find_java_home()
    if not java_home:
        print("1) Installing portable Eclipse Temurin OpenJDK 17...")
        jdk_zip = TOOLCHAIN_DIR / "temurin-jdk17.zip"
        download_file(TEMURIN_URL, jdk_zip)
        if JDK_BASE.exists():
            shutil.rmtree(JDK_BASE)
        JDK_BASE.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(jdk_zip, "r") as zf:
            zf.extractall(JDK_BASE)
        java_home = find_java_home()
    if not java_home:
        raise RuntimeError("Failed to locate java.exe after extracting OpenJDK 17.")
    print(f"   JAVA_HOME = {java_home}")

    # 2. Android Command-Line Tools
    sdkmanager = CMDLINE_DIR / "bin" / "sdkmanager.bat"
    if not sdkmanager.exists():
        print("2) Installing official Google Android SDK Command-Line Tools...")
        cli_zip = TOOLCHAIN_DIR / "cmdline-tools-win.zip"
        download_file(ANDROID_CMDLINE_URL, cli_zip)
        tmp_extract = TOOLCHAIN_DIR / "_cmdline_tmp"
        if tmp_extract.exists():
            shutil.rmtree(tmp_extract)
        with zipfile.ZipFile(cli_zip, "r") as zf:
            zf.extractall(tmp_extract)
        extracted_root = tmp_extract / "cmdline-tools"
        if CMDLINE_DIR.exists():
            shutil.rmtree(CMDLINE_DIR)
        CMDLINE_DIR.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(extracted_root), str(CMDLINE_DIR))
        shutil.rmtree(tmp_extract, ignore_errors=True)
    print(f"   ANDROID_SDK_ROOT = {SDK_DIR}")

    env = os.environ.copy()
    env["JAVA_HOME"] = str(java_home)
    env["ANDROID_HOME"] = str(SDK_DIR)
    env["ANDROID_SDK_ROOT"] = str(SDK_DIR)
    env["PATH"] = f"{java_home / 'bin'};{SDK_DIR / 'platform-tools'};{CMDLINE_DIR / 'bin'};{env.get('PATH', '')}"

    # 3. Accept licenses & install Android 34 + Build Tools 34.0.0 + platform-tools
    print("3) Installing Android SDK Platform 34, Build-Tools 34.0.0, and Platform-Tools (adb)...")
    yes_input = "y\n" * 40
    subprocess.run(
        [str(sdkmanager), f"--sdk_root={SDK_DIR}", "--licenses"],
        input=yes_input,
        text=True,
        env=env,
        check=False,
        stdout=subprocess.DEVNULL,
    )
    res = subprocess.run(
        [
            str(sdkmanager),
            f"--sdk_root={SDK_DIR}",
            "platform-tools",
            "platforms;android-34",
            "build-tools;34.0.0",
        ],
        input=yes_input,
        text=True,
        env=env,
        check=True,
    )
    print(f"   sdkmanager finished with exit code {res.returncode}")

    # 4. Write android/local.properties
    local_props = ROOT / "android" / "local.properties"
    escaped_sdk = str(SDK_DIR).replace("\\", "\\\\")
    local_props.write_text(f"sdk.dir={escaped_sdk}\n", encoding="utf-8")
    print(f"4) Wrote {local_props}")
    print(f"READY! JAVA_HOME={java_home}")
    print(f"READY! ANDROID_HOME={SDK_DIR}")


if __name__ == "__main__":
    main()
