# BlankPage | Usage Guidelines & Checking AI Answers

English · [华文](disclaimer-zh.md) · [Privacy notice](privacy-en.md) · [Service status](notice-en.md)

Policy v0 · 14 December 2026 · Unpublished review draft

Welcome to BlankPage! We’re building a place to explore semiconductor concepts, organise engineering projects, analyse data and create charts. We hope you’ll try out new ideas here. Before you start, please take a moment to understand the limits of this test version.

**AI can give a confident but incorrect answer or even invent a source. This is called an AI hallucination.** Before using a number, formula or quotation from an answer, follow the checks in section 4. Start with data you can replace and keep your own backup of important files.

## 1. What the preview shows

The preview lets you explore screens and workflows. A sample task marked “Running” in Miru’s Task Tracker does not actually train a model in the background. Frank’s chat box supports local drafts. In Miru, you first need to enable local drafts. Neither assistant currently sends your drafts to an AI service. Refreshing the page may erase them. The upload and chart features described below apply to test environments where you have access to a connected local service.

## 2. Outages and failed actions

Servers can crash, restart or go offline for maintenance. Your connection can also drop during an operation. A page may stop responding, an upload may be interrupted, a task may fail or your latest changes may go unsaved. We cannot guarantee continuous availability or full recovery of your progress after an interruption.

For example, if the page stops responding after an upload, the server may have received your file even though you never saw a confirmation. Reopen the project and check the file list before trying again to avoid uploading a duplicate.

## 3. Saving, backing up and recovering files

Keep your own copies of original files, edited versions and charts you need to deliver. The local Windows test version can create an encrypted local archive for new uploads marked “Important”. A “verified locally” message means only that the original and first processed version passed verification. It does not confirm an independent backup. There is no self-service restore option in the current interface. Do not rely on the archive to recover later edits. Device failure, a change of service account or a software update could make some data unreadable or impossible to recover.

If an assignment or project is due tomorrow, download your work today. Open it on your own device to check it and have a way to finish or submit it if BlankPage goes offline.

## 4. How to check AI answers

Frank and Miru currently support local drafts only. If AI replies become available, here are three situations to check.

- **The assistant cites a paper.** Open the original and check the title, authors and relevant passage. If you cannot find the paper or it does not support the claim, mark the claim as unverified.
- **The assistant gives a precise number.** Check the material, units and conditions against a textbook or original data sheet. Repeat the calculation independently. Asking the same assistant again does not verify the result.
- **The assistant says it completed an action.** If it says it saved a project, reopen the project and check your latest changes. If it says a task finished, open the task details from the Task Panel, check the ID and status, then look for the expected file or result.

Calculations and charts depend on your data, units and the limits of the model. For example, entering a Celsius value when the Band Gap Analyzer expects kelvin can still produce a plausible-looking result. Check the material, temperature units, formula and chart axes. Ask a teacher or qualified professional to review results before relying on them for real equipment, lab safety or significant engineering decisions.

## 5. Privacy and data cleanup

Keep passwords, API keys, identity documents and material you lack permission to share out of chats, files and screenshots. Use sample data in place of real personal details where possible. The server may process files in readable form. On a shared device, sign out and check the downloads folder when you finish.

Signing out does not delete saved projects. The planned ten-day cycle groups temporary data for review. A preview does not trigger cleanup. Automatic cleanup is not active. If introduced, it will require separate permission that you can withdraw at any time. Do not assume a file will remain available for ten full days or disappear automatically on day ten. For details about collection, access, retention and external copies, read the separate [privacy notice](privacy-en.md).

## 6. External services and costs

“Check connection” currently tests only the materials service used by the Band Gap Analyzer. A successful check does not mean Frank or Miru is connected to an AI provider. If external AI or cloud connections become available, providers may have their own usage limits, fees and retention rules. Before enabling a connection, check what data will be sent, what it may cost and how to disconnect.

## 7. Using your results and reporting problems

Only upload materials you have permission to use. Follow your school, team or project rules on AI use, attribution and confidentiality. You decide whether the information and results are suitable for your purpose. For work where loss, errors or delays would have serious consequences, keep independent copies and a separate way to verify results.

If something goes wrong, please tell us which page you were on, what you did, what you expected and what happened. Hide private details before sharing a screenshot.

Thank you for trying BlankPage while it’s still growing. Your feedback helps us find problems and improve the experience.

*If you suspect an AI hallucination, you can share the sentence in question and the original source you found when reporting it to us.*
