# Privacy and security boundaries

This prototype is for synthetic data. Keep message bodies, person identifiers, credentials and production exports out of the repository, issues, tests and demo. Even a combination of event times and random identifiers can be sensitive.

The queue does not implement authentication, consent, access controls, storage, transport security, alert delivery, clinical review protocols or audit logging. Input checks are designed to catch mistakes in plain JSON, not to anonymize data. Never copy real messages into fields that accept identifiers.

The local demo discards changes on reload. Do not use it to manage real follow-up. A missed response cannot establish a person's health status.

For a suspected vulnerability, use GitHub private vulnerability reporting if offered on the Security tab. Otherwise request a private contact channel from the maintainer without posting technical details, logs or sensitive records publicly.
