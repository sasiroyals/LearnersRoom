"""Cognito pre sign-up trigger: accounts are created only through Continue with Google.
Anyone calling Cognito's SignUp API directly with the site's public client id is refused."""


def handler(event, _context):
    if event.get("triggerSource") != "PreSignUp_ExternalProvider":
        raise Exception("Please use Continue with Google on learners-room.com.")
    return event
