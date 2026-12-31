"""Fetch only the pinned public compiler. No package installation or lifecycle scripts."""
import hashlib, io, tarfile, urllib.request, base64, pathlib, sys
buf=urllib.request.urlopen("https://registry.npmjs.org/solc/-/solc-0.4.26.tgz",timeout=25).read()
if base64.b64encode(hashlib.sha512(buf).digest()).decode()!="o+c6FpkiHd+HPjmjEVpQgH7fqZ14tJpXhho+/bQXlXbliLIS/xjXb42Vxh+qQY1WCSTMQ0+a5vR9vi0MfhU6mA==":
    sys.exit("compiler archive mismatch")
data=tarfile.open(fileobj=io.BytesIO(buf),mode='r:gz').extractfile('package/soljson.js').read()
if hashlib.sha256(data).hexdigest()!="357adb49bb74c9eabaa034db28f96b4105def2b052c7795db8e30ad9a34cc551":
    sys.exit("compiler mismatch")
with pathlib.Path(sys.argv[1]).open('xb') as out:
    out.write(data)
