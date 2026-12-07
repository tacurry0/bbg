"""Publish only a verified milestone APK; never build or replace an existing APK."""
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time
import zipfile

REPO = os.environ["GITHUB_REPOSITORY"]
BASE = f"repos/{REPO}"
BRANCH = "android-godot"
ROOT = Path("android-godot")
PLAN = ROOT / "PORTING_PLAN.md"
ARTIFACT = "NIGHTBALL-2.0-Android-debug"
APK = "NIGHTBALL-2.0-dev.apk"
BUILD = "android-godot-tests.yml"
PARITY = "android-visual-parity.yml"
UI = "android-ui-quick.yml"
URL = f"https://github.com/{REPO}"
START = "<!-- android-release-ledger:start -->"
END = "<!-- android-release-ledger:end -->"
HEADER = "| バージョン | GitHub Releases / APK ZIP | APK生成 | 描画比較 | UI quick | コミット | ZIP SHA256 |\n|---|---|---|---|---|---|---|"


def cmd(*args):
    return subprocess.check_output(args, text=True).strip()


def gh(*args):
    return cmd("gh", *args)


def api(path):
    return json.loads(gh("api", f"{BASE}/{path}"))


def pages(path):
    return [item for page in json.loads(gh("api", "--paginate", "--slurp", f"{BASE}/{path}")) for item in page]


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def version_key(value):
    require(re.fullmatch(r"\d+\.\d+\.\d+", value), f"Invalid version: {value}")
    return tuple(map(int, value.split(".")))


def source_version(sha):
    # Read the exact source used to build, not the current branch version.
    import base64
    data = api(f"contents/android-godot/export_presets.cfg?ref={sha}")
    cfg = base64.b64decode(data["content"]).decode()
    match = re.search(r'^version/name="(\d+\.\d+\.\d+)"$', cfg, re.M)
    require(match, "No version in export preset")
    return match.group(1)


def source_version_code(sha):
    import base64
    data = api(f"contents/android-godot/export_presets.cfg?ref={sha}")
    cfg = base64.b64decode(data["content"]).decode()
    match = re.search(r'^version/code=(\d+)$', cfg, re.M)
    require(match and int(match.group(1)) > 0, "Invalid versionCode in export preset")
    return int(match.group(1))


def successful_run(workflow, sha, run_id=None, wait=False):
    deadline = time.monotonic() + (4800 if wait else 0)
    while True:
        if run_id:
            run = api(f"actions/runs/{int(run_id)}")
        else:
            runs = api(f"actions/workflows/{workflow}/runs?head_sha={sha}&branch={BRANCH}&event=push&per_page=100")["workflow_runs"]
            run = max(runs, key=lambda r: r["id"], default=None)
        if run:
            require(run["head_sha"] == sha and run["head_branch"] == BRANCH and run["path"] == f".github/workflows/{workflow}", f"Wrong run: {run['id']}")
            if run["status"] == "completed":
                require(run["conclusion"] == "success", f"{workflow} #{run['id']} failed: {run['conclusion']}")
                return run
        require(time.monotonic() < deadline, f"Timed out waiting for {workflow} at {sha}")
        print(f"Waiting for {workflow}: {run['status'] if run else 'not started'}", flush=True)
        time.sleep(30)


def jobs(run):
    return api(f"actions/runs/{run['id']}/jobs?per_page=100")["jobs"]


def validate_checks(build, parity, ui, extended):
    # A successful hotfix is not a full milestone. Check actual steps.
    build_jobs = jobs(build)
    test = next((j for j in build_jobs if j["name"] == "test-and-build"), None)
    require(test and test["conclusion"] == "success", "No successful test-and-build job")
    steps = {s["name"]: s["conclusion"] for s in test["steps"]}
    for name in ("Import and test game", "Render real GL preview images", "Export debug APK", "Upload APK"):
        require(steps.get(name) == "success", f"Required build step did not pass: {name}")
    if version_key(source_version(build["head_sha"])) >= (0,24,1):
        require(steps.get("Verify derived assets inside exported APK") == "success", "Derived APK asset verification missing")
    if version_key(source_version(build["head_sha"])) >= (0,26,0):
        require(steps.get("Normal match start to final and resume") == "success", "Normal match end-to-end regression missing")
    compared = {j["name"]: j["conclusion"] for j in jobs(parity)}
    require(compared.get("compare (core)") == "success", "Core nine-case comparison missing")
    if extended:
        require(compared.get("compare (extended)") == "success", "Stage 1 extended comparison missing")
    if ui:
        require(any(j["name"] == "menu" and j["conclusion"] == "success" for j in jobs(ui)), "UI quick missing")


def artifact_for(build, expected_id=None):
    artifacts = api(f"actions/runs/{build['id']}/artifacts?per_page=100")["artifacts"]
    matches = [a for a in artifacts if a["name"] == ARTIFACT and not a["expired"]]
    require(len(matches) == 1, "Expected one unexpired APK artifact")
    a = matches[0]
    require(not expected_id or a["id"] == expected_id, "APK artifact ID mismatch")
    return a


def sha256(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def verify_apk(path, version, version_code=None):
    sdk = Path(os.environ.get("ANDROID_HOME") or os.environ.get("ANDROID_SDK_ROOT") or "/usr/local/lib/android/sdk")
    tools = sorted((sdk / "build-tools").glob("*/aapt"), reverse=True)
    require(tools, "Android SDK build-tools unavailable")
    aapt = tools[0]
    signer = aapt.with_name("apksigner")
    require(signer.is_file(), "apksigner unavailable")
    if version_code is None:
        subprocess.run([str(signer), "verify", "--verbose", str(path)], check=True)
    else:
        signature = cmd(str(signer), "verify", "--verbose", str(path))
        print(signature, flush=True)
        for scheme in (2, 3):
            require(re.search(rf"^Verified using v{scheme} scheme .*: true$", signature, re.M), f"APK signature v{scheme} missing")
    info = cmd(str(aapt), "dump", "badging", str(path))
    package = next((line for line in info.splitlines() if line.startswith("package:")), "")
    require("name='com.nightball.android.dev'" in package, "Unexpected APK package")
    require(f"versionName='{version}'" in package, "APK version mismatch")
    if version_code is not None:
        require(f"versionCode='{version_code}'" in package, "APK versionCode mismatch")
    print(package, flush=True)


def releases():
    return pages("releases?per_page=100")


def check_tag(tag, sha):
    lines = cmd("git", "ls-remote", "--tags", "origin", f"refs/tags/{tag}", f"refs/tags/{tag}^{{}}").splitlines()
    if lines:
        refs = dict((line.split()[1], line.split()[0]) for line in lines)
        target = refs.get(f"refs/tags/{tag}^{{}}", refs.get(f"refs/tags/{tag}"))
        require(target == sha, f"Tag {tag} points to another commit")
    return bool(lines)


def publish(tag, version, sha, archive, checksum, notes, temp, release_id=None, extra_files=()):
    # Work by release ID, including drafts. The tag lookup/list may not
    # expose a newly created draft immediately. Never create a second
    # draft merely because the post-create list is stale.
    from urllib.parse import quote

    all_releases = releases()
    matches = [r for r in all_releases if r["tag_name"] == tag]
    require(len(matches) <= 1, f"Multiple releases for {tag}; reconcile manually")
    current = api(f"releases/{int(release_id)}") if release_id else (matches[0] if matches else None)
    has_tag = check_tag(tag, sha)
    if current:
        require(current["tag_name"] == tag, "Release ID/tag mismatch")
        require(not matches or matches[0]["id"] == current["id"], "Release ID/list mismatch")
        require(has_tag or current["target_commitish"] == sha, "Existing release target mismatch")
    else:
        # Use the POST response itself rather than searching the list again.
        current = json.loads(gh("api", "--method", "POST", f"{BASE}/releases",
                                "-f", f"tag_name={tag}", "-f", f"target_commitish={sha}",
                                "-f", f"name=NIGHTBALL Android v{version}",
                                "-f", f"body={notes.read_text()}", "-F", "draft=true",
                                "-F", "prerelease=false"))
        require(current["tag_name"] == tag and current["draft"] and current["target_commitish"] == sha,
                "Unexpected create response")
    rid = int(current["id"])
    print(f"Using release ID {rid} for {tag} (draft={current['draft']})", flush=True)
    for file in (archive, checksum, *extra_files):
        assets = pages(f"releases/{rid}/assets?per_page=100")
        asset = next((a for a in assets if a["name"] == file.name), None)
        if not asset:
            require(current["draft"], "Published release is missing an asset; refusing to change it")
            upload_url = current["upload_url"].split("{", 1)[0]
            require(upload_url == f"https://uploads.github.com/{BASE}/releases/{rid}/assets", "Unexpected upload endpoint")
            # Raw upload to the draft's numeric ID; no tag lookup.
            asset = json.loads(gh("api", "--method", "POST",
                                  "-H", "Content-Type: application/octet-stream",
                                  "--input", str(file), upload_url + "?name=" + quote(file.name, safe="")))
        require(asset and asset["name"] == file.name and asset["state"] == "uploaded" and asset["size"] == file.stat().st_size,
                f"Upload incomplete: {file.name}")
        expected = "sha256:" + sha256(file)
        if asset.get("digest"):
            require(asset["digest"] == expected, f"Asset digest mismatch: {file.name}")
        else:
            check = temp / ("verify-" + file.name)
            with check.open("wb") as out:
                subprocess.run(["gh", "api", "-H", "Accept: application/octet-stream",
                                f"{BASE}/releases/assets/{int(asset['id'])}"], stdout=out, check=True)
            require(sha256(check) == sha256(file), f"Asset content mismatch: {file.name}")
        print(f"Verified asset {file.name}: {expected}", flush=True)
    newer = any(not r["draft"] and not r["prerelease"] and re.fullmatch(r"android-v\d+\.\d+\.\d+", r["tag_name"]) and version_key(r["tag_name"][9:]) > version_key(version) for r in releases())
    if current["draft"]:
        result = json.loads(gh("api", "--method", "PATCH", f"{BASE}/releases/{rid}",
                               "-F", "draft=false", "-F", "prerelease=false",
                               "-f", f"make_latest={'false' if newer else 'true'}"))
    else:
        require(not current["prerelease"], "Existing release is a prerelease")
        result = current if newer else json.loads(gh("api", "--method", "PATCH", f"{BASE}/releases/{rid}", "-f", "make_latest=true"))
    require(result["id"] == rid and result["tag_name"] == tag and not result["draft"] and not result["prerelease"],
            "Release is not published")
    # Give tag/latest read endpoints a bounded propagation window.
    for attempt in range(12):
        try:
            if check_tag(tag, sha) and (newer or api("releases/latest")["tag_name"] == tag):
                return result["html_url"], not newer, result.get("published_at") or api(f"releases/{rid}").get("published_at")
        except subprocess.CalledProcessError:
            if attempt == 11:
                raise
        time.sleep(5)
    raise RuntimeError("Release published but tag/latest verification did not converge")


def update_ledger(version, tag, release_url, archive_name, digest, sha, build, parity, ui, latest, details=None):
    row = f"| v{version} | [Release]({release_url}) / [ZIP]({URL}/releases/download/{tag}/{archive_name}) | [#{build['id']}]({build['html_url']}) | [#{parity['id']}]({parity['html_url']}) | "
    row += f"[#{ui['id']}]({ui['html_url']})" if ui else "対象外（当時未導入）"
    row += f" | \x60{sha}\x60 | \x60{digest}\x60 |"
    # Fetch the latest branch before each attempt, so a long build cannot
    # overwrite unrelated work. Only the managed table and APK row change.
    subprocess.run(["git", "config", "user.name", "github-actions[bot]"], check=True)
    subprocess.run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], check=True)
    for _ in range(4):
        subprocess.run(["git", "fetch", "--depth=1", "origin", f"refs/heads/{BRANCH}"], check=True)
        subprocess.run(["git", "reset", "--hard", "FETCH_HEAD"], check=True)
        original = PLAN.read_text()
        require(original.count(START) == original.count(END) == 1, "Release ledger markers missing")
        before, rest = original.split(START)
        middle, after = rest.split(END)
        rows = [line for line in middle.splitlines() if re.match(r"^\| v\d+\.\d+\.\d+ \|", line)]
        rows = [line for line in rows if not line.startswith(f"| v{version} |")] + [row]
        rows.sort(key=lambda line: version_key(line.split("|")[1].strip()[1:]), reverse=True)
        updated = before + START + "\n" + HEADER + "\n" + "\n".join(rows) + "\n" + END + after
        if latest and rows[0] == row:
            updated = re.sub(r"^\| APK \|.*$", f"| APK | [最新版 GitHub Releases]({URL}/releases/latest) / [v{version} ZIP]({URL}/releases/download/{tag}/{archive_name}) |", updated, count=1, flags=re.M)
        if version == "0.24.1" and latest and rows[0] == row:
            updated = updated.replace("- [ ] 6-04 ドリームチーム、カスタムチーム、既存特殊キャラクター球団を登録。", "- [x] 6-04 ドリームチーム、カスタムチーム、既存特殊キャラクター球団を登録。実戦・保存回帰 #47646207434、UI #47646207429、節目APK内部検査・署名・公開成功。実機品質は別管理。")
            updated = updated.replace("6-04 CI依存配置・対戦相手件数修正、特殊球団実戦と既存保存ハッシュ回帰へ", "6-05 カスタム編集・共有コードへ（6-04正式完了、工程6 4/8=50%）")
            updated = updated.replace("6-04 節目APK生成・内部検査・公開待ち", "6-05 カスタム編集・共有コードへ（6-04正式完了、工程6 4/8=50%）")
            updated = updated.replace("6-03 自動検証完了、6-04 着手", "6-04 正式完了（4/8=50%）")
        if details:
            # Keep per-version details outside the rebuilt release table.
            from datetime import datetime, timedelta, timezone
            published = details["published_at"]
            require(published, "Release published_at missing")
            jst = datetime.fromisoformat(published.replace("Z", "+00:00")).astimezone(timezone(timedelta(hours=9)))
            start = f"<!-- android-release-details:{tag}:start -->"
            end = f"<!-- android-release-details:{tag}:end -->"
            block = (f"{start}\n"
                     f"- v{version} 正式公開: [{tag}]({release_url}) / {published}（{jst:%Y-%m-%d %H:%M:%S} JST） / "
                     f"versionCode {details['version_code']} / 公開元 `{sha}`\n"
                     f"  - [APK]({URL}/releases/download/{tag}/{APK}) SHA256: `{details['apk_digest']}`\n"
                     f"  - [ZIP]({URL}/releases/download/{tag}/{archive_name}) SHA256: `{digest}` / APK署名 v2/v3 検証済み / ZIP内APKと単体APKの一致確認済み。\n"
                     f"{end}")
            require(updated.count(start) == updated.count(end) <= 1, "Release detail markers invalid")
            if start in updated:
                updated = re.sub(re.escape(start) + r".*?" + re.escape(end), lambda _: block, updated, count=1, flags=re.S)
            else:
                updated = updated.replace(END, END + "\n\n" + block, 1)
        if updated == original:
            return
        PLAN.write_text(updated)
        subprocess.run(["git", "add", str(PLAN)], check=True)
        subprocess.run(["git", "commit", "-m", f"docs: record published Android v{version} APK"], check=True)
        if subprocess.run(["git", "push", "origin", f"HEAD:refs/heads/{BRANCH}"]).returncode == 0:
            return
        time.sleep(5)
    raise RuntimeError("Release published but ledger push failed; rerun to reconcile")


def main():
    require(REPO == "tacurry0/bbg" and os.environ["GITHUB_REF"] == f"refs/heads/{BRANCH}", "Unexpected repository/branch")
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    message = event["head_commit"]["message"]
    backfill = "[android-release-backfill]" in message
    request = json.loads((ROOT / "releases/backfill.json").read_text()) if backfill else {}
    sha = request["sha"] if backfill else os.environ["GITHUB_SHA"]
    require(re.fullmatch(r"[0-9a-f]{40}", sha), "Invalid source SHA")
    version = source_version(sha)
    require(not backfill or request["version"] == version, "Requested version mismatch")
    tag = "android-v" + version
    build = successful_run(BUILD, sha, request.get("build_run_id"), not backfill)
    parity = successful_run(PARITY, sha, request.get("parity_run_id"), not backfill)
    stage1 = "[stage1-milestone]" in build["head_commit"]["message"]
    # Only the historical stage-1 release predates UI quick. All future
    # milestone publications require the independent UI workflow as well.
    historical = backfill and sha == "fc1eae053415805655c298efee2118989d822758"
    ui = None if historical else successful_run(UI, sha, request.get("ui_run_id"), not backfill)
    validate_checks(build, parity, ui, stage1)
    # Q playability APKs additionally require the independent Web/engine comparison.
    engine = None
    roster = None
    if "[q-playability]" in build["head_commit"]["message"] or version_key(version) >= (0,25,0):
        engine = successful_run("android-engine-quick.yml", sha, None, not backfill)
    if version_key(version) >= (0,26,0):
        require(engine and any(s["name"] == "Normal match start to final and resume" and s["conclusion"] == "success" for j in jobs(engine) for s in j["steps"]), "Independent normal match end-to-end regression missing")
    # From v0.25.0 require same-source legacy save and roster isolation regression.
    if version_key(version) >= (0,25,0):
        roster = successful_run("android-roster-inventory.yml", sha, None, not backfill)
        inventory = next((j for j in jobs(roster) if j["name"] == "inventory"), None)
        require(inventory and inventory["conclusion"] == "success", "Roster inventory missing")
        steps = {s["name"]: s["conclusion"] for s in inventory["steps"]}
        require(steps.get("Exercise imported match scene with isolated legacy save") == "success", "Legacy save isolation regression missing")
    artifact = artifact_for(build, request.get("artifact_id"))
    with tempfile.TemporaryDirectory() as directory:
        temp = Path(directory)
        extracted = temp / "artifact"
        gh("run", "download", str(build["id"]), "--repo", REPO, "--name", ARTIFACT, "--dir", str(extracted))
        files = [p for p in extracted.rglob("*") if p.is_file()]
        require(len(files) == 1 and files[0].name == APK, "Unexpected APK artifact contents")
        apk = files[0]
        direct_apk = version_key(version) >= (0,28,0) and not backfill
        version_code = source_version_code(sha) if direct_apk else None
        verify_apk(apk, version, version_code)
        apk_digest = sha256(apk)
        archive = temp / f"NIGHTBALL-{tag}.zip"
        # Deterministic ZIP, so retries/backfills produce identical bytes.
        info = zipfile.ZipInfo(APK, date_time=(1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_STORED
        info.external_attr = 0o100644 << 16
        with zipfile.ZipFile(archive, "w") as z:
            with z.open(info, "w", force_zip64=True) as dest, apk.open("rb") as source:
                import shutil
                shutil.copyfileobj(source, dest)
        with zipfile.ZipFile(archive) as z:
            require(z.testzip() is None and z.namelist() == [APK], "ZIP verification failed")
            if direct_apk:
                with z.open(APK) as embedded:
                    require(hashlib.file_digest(embedded, "sha256").hexdigest() == apk_digest, "ZIP embedded APK SHA256 mismatch")
                print(f"Verified embedded APK SHA256: {apk_digest}", flush=True)
        digest = sha256(archive)
        checksum = temp / (archive.name + ".sha256")
        checksum.write_text(f"{digest}  {archive.name}\n")
        extra_files = ()
        if direct_apk:
            apk_checksum = temp / (APK + ".sha256")
            apk_checksum.write_text(f"{apk_digest}  {APK}\n")
            extra_files = (apk, apk_checksum)
        notes = temp / "notes.md"
        notes.write_text(f"Android v{version} — milestone debug APK\n\n"
                         f"Source: {sha}\n\n"
                         f"- Full regression / signed APK: {build['html_url']}\n"
                         f"- Core visual comparison: {parity['html_url']}\n"
                         + (f"- UI quick: {ui['html_url']}\n" if ui else "- UI quick: not yet introduced at this historical milestone.\n")
                         + (f"- Engine quick / Web dynamic comparison: {engine['html_url']}\n" if engine else "")
                         + (f"- Roster and legacy save regression: {roster['html_url']}\n" if roster else "")
                         + f"- Original Actions artifact: {build['html_url']}/artifacts/{artifact['id']}\n"
                         f"- ZIP SHA256: {digest}\n"
                         + (f"- APK versionCode: {version_code}\n- APK SHA256: {apk_digest}\n- Standalone APK and ZIP contain identical verified APK bytes.\n" if direct_apk else "")
                         + "\n"
                         +
                         "Extract the ZIP and install the APK. Debug-signed test build; device acceptance and upgrade compatibility are not implied by CI success. If Android rejects an in-place update, do not uninstall an existing installation containing saves merely to install this candidate.\n")
        release_url, latest, published_at = publish(tag, version, sha, archive, checksum, notes, temp, request.get("release_id"), extra_files)
        print(f"Published: {release_url} at {published_at} (latest={latest})", flush=True)
        details = {"published_at": published_at, "version_code": version_code, "apk_digest": apk_digest} if direct_apk else None
        update_ledger(version, tag, release_url, archive.name, digest, sha, build, parity, ui, latest, details)


if __name__ == "__main__":
    main()
