# Autopilot · 持續經營

一次授權後，排程器可在指定範圍內自行生成並發布新文。這與逐批核准共用同一個帳號佇列。先跑一篇人工審核的測試文，核對發布、數據與暫停功能。請先閱讀 [Threads 設定](operations.md)。

1. 在可信任的電腦安裝 Node 24 和已登入的 Codex CLI 或 Claude Code。確認指令可以在非互動模式使用。Windows 上 Codex 需要 PATH 找得到 codex.exe。使用既有模型帳號，可能消耗付費額度。只有模型和 Meta 雙方都能連線才適合啟用。
2. 將 [policy.json](../examples/policy.json) 複製到專案外。改成自己的數字帳號 ID、讀者、口吻、允許題材、可公開的事實、禁用詞和附時差的未來時段。runner 可填 codex 或 claude。search 為 true 時需要額外搜尋權限。請勿放入秘密、未授權個資或不能對外分享的內容。
3. 在安裝目錄執行下列前三行，核對目的帳號、既有佇列與完整授權內容。只有本人同意讓系統在這些時段自行撰文和發布，才用輸出的 authorization 取代 HASH 執行第四行。FILE 是檔案的實際路徑。雜湊用來偵測檔案變更，不是身分驗證。
4. 停止發布請先執行最後一行，再用 Ctrl+C 停止排程器。停止排程器不會取消已排入的文章。用 status 找出未送出的編號，逐一 cancel 後再決定是否 resume。已送出的請求無法撤回。停用後欲完全收回權限，請向 Meta 撤銷授權。

```sh
node scripts/cli.mjs whoami
node scripts/cli.mjs status
node scripts/cli.mjs policy FILE
node scripts/watch.mjs auto FILE HASH
node scripts/cli.mjs pause
```

## Contract

Start with the [creator profile](creator.md) to generate dated slots and choose language, audience, time zone, goal and search fallback. Legacy policies without these fields still use voice, explicit offsets, views and stop-on-error.

An authorized policy delegates **new text generation and public posting**, without manual approval of each post. Use only for low-risk content. Your worker runs every ten minutes. For a trusted external scheduler use `node scripts/cli.mjs auto FILE HASH` instead, every ten minutes. Do not run multiple independent databases for the same account. Both modes can deliver any already approved jobs in the account queue. Changes to the policy invalidate the supplied digest. Previously queued jobs remain authorized until cancelled, expired or paused.

- The policy has 1–9 evidence-backed topics, 1–60 explicit slots at least 24 hours apart over at most 90 days and a cap of 1–31 planning attempts. No automatic renewal. The last job expires one hour after its slot. Collection continues while the worker runs. Failed, skipped or rejected attempts consume budget. Each unique policy hash has its own budget.
- From 12 hours before a slot until its start, the worker checks the account and reserves the slot once. Start the worker in advance. With search enabled it samples two seven-day windows, TOP and RECENT, per keyword. Only aggregate question counts enter the writing prompt. They are exploratory signals. Use authorized public search or disable it. Missing access can limit results to your own posts.
- The local model gets the approved evidence and voice, up to 20 previous texts, demand signals, and seven-day summaries from mature local posts in the last 90 days. It chooses a topic, writes one post and records why. A separate invocation of the same runner checks it. At most two invocations per reserved slot. No real-time A/B guarantees. For tightly controlled paired trials use batch mode.
- The worker rejects unlisted topics, blocked phrases, common links and mentions, empty, excessive or duplicate text. Automated review cannot guarantee factual accuracy or brand safety. No automatic replies. Use batch mode for sensitive or regulated content.
- The writing subprocess receives no THREADS_* environment variables. It uses a temporary working directory. Codex uses ephemeral read-only execution with user config ignored. Claude uses print mode with built-in tools disabled. Use a trusted environment with no unrelated credentials or custom execution hooks. The model provider processes your supplied material. Model authentication, usage charges and infrastructure remain your responsibility.
- Monitor console events and status. If collection fails, later planning may have incomplete history. A policy can explicitly allow a keyword permission denial to fall back to local evidence. An uncertain delivery blocks new automatic planning. Consult the recovery guide before restarting. Changing the digest does not cancel queued jobs or reset a paused account.
