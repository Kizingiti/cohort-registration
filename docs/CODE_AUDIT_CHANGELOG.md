# Cohort registration audit

Baseline `9635d8a6b4b29fdf21fb9391ce6e9b773e2d1177` on `main`. Three files: README.md describes the independent static site, index.html contains the styling and all application logic, and logo.png is the local brand asset. No open PRs or Actions runs were present. The workspace began without a checkout. There are no package manifests, third-party runtime packages, migrations, API, authentication, payment processor or build pipeline. Hosting instructions in the README describe a separate static deployment.

## Findings register

| ID | Severity and status | Evidence and disposition |
| --- | --- | --- |
| REG-001 | Medium, corrected | `index.html:511–530`, copyVal and fallbackCopy. A false return or exception from the legacy clipboard API still invoked the success callback. Repeated clicks could also restore a stale Copied label. The revised fallback checks the result, reports Copy manually on failure, restores focus, and resets one timer per button. |
| REG-002 | Low, corrected | `index.html:320,365–378` and buildMessage at lines 481–490. The privacy note omitted email, and review copy implied that opening WhatsApp submitted the registration. The page now identifies the email field and describes the separate Send action. |
| REG-003 | High, operational risk | The visible event and the generated message refer to 3 October 2026. As of 30 November the source still invites payment. Confirm the live registration policy, archive the event or supply verified replacement event and payment details before publication. Source inspection cannot establish current live availability or ownership of payment details. |
| REG-004 | Testing gap | Browser permission prompts and the native WhatsApp handoff need real-device acceptance. A static page cannot verify a payment reference, reserve a seat or observe whether a message was sent. The organiser must reconcile it. |

REG-001 and REG-002 are in `660a994d07885d2b8a90d9699ddcbe6f16858e34`. Files changed: `index.html` and `tests/registration.test.cjs`. The regression suite evaluates the page's real script with browser interfaces substituted. Two clipboard checks failed on baseline (actual Copied, expected Copy manually) and the handoff test passed. All three passed on the candidate with Node 24 and `node --test --test-isolation=none tests/registration.test.cjs`. The handoff test compares the decoded destination message with the fallback text, verifies escaping in the review and checks code normalization. No external message, registration or payment was sent. Existing browser support for the local phone formats and the manual fallback were preserved.

Revert `660a994d07885d2b8a90d9699ddcbe6f16858e34` on a review branch to restore the original copy and clipboard behavior. If reverting after the test-harness documentation commit, remove the regression file if Git reports a modify/delete conflict. No database rollback is required.
