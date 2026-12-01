# Cloud CapCut authorization

Use this helper when ChatGPT manages the installed CapCut app connection, including on Web, mobile, ChatGPT desktop Work mode, and Codex desktop. ChatGPT owns the OAuth flow and credentials. Keep the original request and its existing task, asset, and card references while linking.

## Start in the conversation

- For a sign-in or connection check, call the selected CapCut app's `capcut_get_profile` with `{}` when available. A successful result verifies the connection. An ordinary profile error does not require reauthorization.
- For a business request, call its original protected tool directly. If a tool returns an authorization challenge or the host reports a connector authentication failure, let the user complete the host's OAuth prompt. Use the connection controls below if the host cannot show that prompt.
- When a protected tool is missing or returns `Unknown tool`, use the connection controls to distinguish an unlinked app from a tool-loading failure. A public renderer failure alone does not start this flow.
- For an explicit account switch, start with the selected app's account controls and verify the new profile after authorization.

## Connection controls

1. Locate the exact selected CapCut plugin in ChatGPT's installed plugins and use the **Manage** link from its details page. Reuse the exact official plugin details or management link when the host already provides it. Match the selected app or plugin ID when several CapCut variants have similar names.
2. When browser controls are available, open that page and inspect the app's connection status. If the app offers **Connect** or **Link**, activate that action for the selected app and leave sign-in and consent to the user. If a connected account is already shown and the error was `Unknown tool`, follow [New-Task Handoff](../SKILL.md#new-task-handoff). For explicit reauthorization or an account switch, use the corresponding control on the same app.
3. When the host cannot open or operate the page, give the user its exact HTTPS link in the conversation and tell them to select **Connect** or **Link**. If the exact link is unavailable, give [ChatGPT Plugin Settings](https://chatgpt.com/settings/plugins-settings) and name the selected CapCut plugin. On mobile, the user can complete the flow in their phone browser using the same ChatGPT account and workspace, then return to the conversation.

Use the host's connection controls or authorization URL. A management link opens the connection settings. The host generates the actual OAuth URL when authorization starts. This workflow uses no local CLI, login script, or callback listener.

## Verify and resume

Resume after the host confirms OAuth completion. If the host cannot report completion for settings-page authorization, resume when the user returns and confirms they linked the account. Carry forward any fork request made before login. When the user requested a fork, follow [Post-login fork in Codex](#post-login-fork-in-codex).

When continuing in the current chat, retry the original protected tool once. For sign-in or account switch, use `capcut_get_profile` to verify the connection. A missing tool after confirmed authorization goes to [New-Task Handoff](../SKILL.md#new-task-handoff) without restarting OAuth. Resume an already submitted task using its saved references and next unfinished step.

## Post-login fork in Codex

After authorization is confirmed, follow [Fork and continue in Codex](../SKILL.md#fork-and-continue-in-codex) when the user requested a fork and the current chat is a Codex task. If the current chat is backed by ChatGPT, the fork tool is unavailable, or the fork definitively fails before creating a child, explain the limitation and continue in the current chat.
