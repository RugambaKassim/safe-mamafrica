# Contributing

Help make the follow-up queue easier to integrate and test. A useful contribution starts with a specific problem that another developer can reproduce.

## Good places to start

- **Keyboard navigation.** After an action removes a row from a filtered list, explore moving focus to the next visible row. Demonstrate behavior when the last row disappears.
- **Localization.** Extract the demo interface strings and provide a language switcher. Include a native speaker review for any translations and verify that longer labels wrap on a narrow screen.
- **Integration examples.** Show how to transform a fictional delivery retry into a stable event ID. Verify with a test that replaying the same event cannot increase the reply count.
- **Scale testing.** Measure a generated snapshot of 10,000 check-ins. Include the Node version, dataset generator and reproducible command.

## Before a pull request

1. Check for related issues. For a behavior change, describe the example, expected result and compatibility implications.
2. Fork the project and create a branch. Use Node.js 20 or newer.
3. Keep the queue independent of storage, wall-clock reads and network access. Add a regression test in test/ for changed behavior.
4. Run `npm test` and `npm run demo`. For interface changes, try the walkthrough in the README with a keyboard and a small screen.
5. Explain what you tested, any remaining limits, and any AI-assisted code you reviewed. Use only made-up examples. Never include patient details, screenshots of real messages or access credentials.

The generated HTML is a local build artifact. Edit the files under demo/ and src/ instead. By contributing, you agree to license your contribution under the repository's MIT license.
