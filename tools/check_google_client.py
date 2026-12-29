#!/usr/bin/env python3
"""Do this Google Client ID and secret belong together? Used by infra/aws/golive.sh before it saves them.

  LR_A=<client id> LR_B=<client secret> python3 tools/check_google_client.py https://auth.learners-room.com/oauth2/idpresponse

Asks Google's token address to exchange a made-up sign-in code. Google looks at the client first: with a wrong secret it
answers "invalid_client", with the right one it only complains about the code. Both values are read from the environment,
sent only to Google and never printed."""
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

URL = "https://oauth2.googleapis.com/token"


def verdict(answer):
    """What is wrong with the client, or None. Anything but a refusal of the client itself is fine here."""
    if answer.get("error") not in ("invalid_client", "unauthorized_client"):
        return None
    return "Google does not accept this Client ID and secret together: " + str(answer.get("error_description") or answer["error"])


def main(redirect):
    form = {"client_id": os.environ["LR_A"], "client_secret": os.environ["LR_B"], "redirect_uri": redirect,
            "grant_type": "authorization_code", "code": "a-made-up-code"}
    try:
        with urllib.request.urlopen(URL, urllib.parse.urlencode(form).encode(), timeout=20) as r:
            answer = json.load(r)
    except urllib.error.HTTPError as e:
        try:
            answer = json.load(e)
        except ValueError:
            answer = {}
    except urllib.error.URLError:
        print("  Google could not be reached to check them; going on.")
        return 0
    bad = verdict(answer)
    if bad:
        print(bad, file=sys.stderr)
        return 1
    print("  Google accepts this Client ID and secret.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
