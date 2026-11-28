#!/usr/bin/env python3
"""Post-deploy smoke test: key pages return 200 through Cloudflare, uploaded files are in the bucket with the
planned MD5, publicly readable uploads match byte-for-byte at the S3 website origin, and pruned keys are gone.

The bucket policy makes only an allowlist of files public (the A/B/C/D variants, admin and portal pages are
not), so the origin returns 403 for the rest. Every upload and delete is therefore checked in the bucket
listing (the deploy role has s3:ListBucket, and a listing carries each object's ETag, which is the MD5 for
single-part uploads). Files the origin serves are also checked over HTTP; a 403 there is expected.
"""
import hashlib
import json
import pathlib
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ORIGIN = "http://johnsonlegalteam.org.s3-website-us-east-1.amazonaws.com"
KEY_PAGES = ["/", "/practice-areas", "/contact", "/expungements", "/personal-injury"]


def fetch(url: str):
    request = urllib.request.Request(url, headers={"User-Agent": "jlt-deploy-smoke-test"})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, b""


def list_bucket(bucket: str, region: str) -> dict:
    result = subprocess.run(
        ["aws", "s3api", "list-objects-v2", "--bucket", bucket, "--region", region, "--output", "json"],
        check=True, capture_output=True, text=True)
    data = json.loads(result.stdout) if result.stdout.strip() else {}
    return {obj["Key"]: obj["ETag"].strip('"') for obj in data.get("Contents") or []}


def main():
    site_url, plan_path = sys.argv[1], sys.argv[2]
    region = sys.argv[3] if len(sys.argv) > 3 else "us-east-1"
    plan = json.loads(pathlib.Path(plan_path).read_text(encoding="utf-8"))
    stamp = int(time.time())
    failures = []
    for page in KEY_PAGES:
        status, _ = fetch(f"{site_url}{page}?smoke={stamp}")
        print(f"{status} {site_url}{page}")
        if status != 200:
            failures.append(f"{page} returned {status}")
    bucket = list_bucket(plan["bucket"], region)
    not_public = 0
    for item in plan["uploads"]:
        if bucket.get(item["key"]) != item["md5"]:
            failures.append(f"bucket object missing or wrong MD5: {item['key']} (ETag {bucket.get(item['key'])})")
    for item in plan["uploads"][:25]:
        status, body = fetch(f"{ORIGIN}/{urllib.parse.quote(item['key'])}")
        if status == 403:
            not_public += 1  # not in the bucket policy allowlist; verified via the listing above
        elif status != 200 or hashlib.md5(body).hexdigest() != item["md5"]:
            failures.append(f"origin content mismatch for {item['key']} (status {status})")
    for key in plan["deletes"]:
        if key in bucket:
            failures.append(f"deleted key still in bucket: {key}")
    for key in plan["deletes"][:25]:
        status, _ = fetch(f"{ORIGIN}/{urllib.parse.quote(key)}")
        if status not in (403, 404):
            failures.append(f"deleted key still served: {key} (status {status})")
    print(f"checked {len(plan['uploads'])} uploads and {len(plan['deletes'])} deletes in the bucket listing; "
          f"{not_public} upload(s) are not public at the origin (expected)")
    print(f"smoke test: {len(failures)} failures")
    for line in failures:
        print(f"FAIL  {line}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
