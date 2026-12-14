# threads-agent-skill

**v0.3.0 公開測試版** · [創作者設定](skills/threads-agent-skill/references/creator.md)

任何領域的創作者都能以自己的語言、讀者和時區，讓 Claude Code 和 Codex 找出讀者反覆問的問題、排出三週內容，並依發文七天後的成效決定下一輪要測什麼。離線版不需要 Threads 帳號。

## 按任務選一個 Skill

六個入口都能單獨安裝。前五個只做離線工作。只有主 Skill 能操作 Threads 帳號，單裝主 Skill 也能執行文風檢查。

| Skill | 適用任務 |
| --- | --- |
| [th-research](skills/th-research/SKILL.md) | 從提供的討論樣本找需求，拆解熱門貼文、趨勢和受眾適配度 |
| [th-write](skills/th-write/SKILL.md) | 寫單篇、串文、改開頭或轉寫長文 |
| [th-human](skills/th-human/SKILL.md) | 保留口頭禪與事實，修掉套話、檢查改稿差異 |
| [th-reply](skills/th-reply/SKILL.md) | 撰寫留言、回覆和引用貼文草稿 |
| [th-audit](skills/th-audit/SKILL.md) | 檢視定位、簡介、成效，規劃下一輪實驗 |
| [threads-agent-skill](skills/threads-agent-skill/SKILL.md) | 連線搜尋、預覽、核准後排程與發文、追蹤成效及自動經營 |

只需要改稿時，依使用的工具選一行。安裝其他專業 Skill 時替換 `th-human` 即可。

```sh
gh skill install walkerdyan/threads-agent-skill th-human --agent codex --scope user
gh skill install walkerdyan/threads-agent-skill th-human --agent claude-code --scope user
```

重開工作階段後，在 Codex 輸入 `$th-human` 或 Claude Code 輸入 `/th-human`，接著寫「保留『先講喔』跟名額，幫我改得自然點。原稿是『先講喔，值得注意的是，這個班只剩 3 個位子。』」

Agent 負責改寫。腳本標示需要複查的地方，無法判定作者是否為 AI，也不預測流量。可在 `skills/th-human` 內試跑

```sh
node scripts/human.mjs examples/before.txt examples/after.txt examples/voice.json
```

一次安裝全部時，解壓縮 [六件組](https://github.com/walkerdyan/threads-agent-skill/releases/download/v0.3.0/threads-skills-v0.3.0.zip)，將六個資料夾並排放進使用者家目錄下的 `.agents/skills/`（Codex）或 `.claude/skills/`（Claude Code）。先備份同名目錄，再重開工作階段。

## 安裝主 Skill

需要 Node.js 24 以上，以及支援 gh skill 的 GitHub CLI。選擇你的工具，安裝後另開一個工作階段。

**Claude Code**

```sh
gh skill install walkerdyan/threads-agent-skill threads-agent-skill --agent claude-code --scope user
```

**Codex**

```sh
gh skill install walkerdyan/threads-agent-skill threads-agent-skill --agent codex --scope user
```

沒有 gh 時可先 git clone，再把整個 `skills/threads-agent-skill` 資料夾複製到尚未使用的 ~/.claude/skills/threads-agent-skill 或 ~/.agents/skills/threads-agent-skill。

## 第一次使用

> 請用 threads-agent-skill 跑離線示範，解釋移除最高瀏覽貼文後哪個題材還是領先，再寫下一輪測試的兩個開頭。先不要發文。

換成自己的帳號時，先提供讀者、題材、時區、可引用素材和禁區。沒有公開搜尋權限時，可提供去識別資料。參考[輸入格式](skills/threads-agent-skill/references/data.md)和 [examples](skills/threads-agent-skill/examples)。

1. **找題材**　分開看近期與熱門樣本。比較不同提問者、討論天數及現有解法。搜尋結果無法代表全站流量。
2. **排九篇**　三個主題輪流在不同星期發文。第一輪固定格式和時間，不同文章使用不同案例。
3. **發布**　先看完整預覽，核准指定帳號、文案和時間後才能加入佇列。請用一篇測試文驗證。只有執行中的排程器能代發。可隨時暫停後續作業。
4. **讀成效**　分開記發布後 24 小時和 7 天的瀏覽。瀏覽是次數，不能代替獨立觀眾人數。同期追蹤變化只屬於帳號。
5. **調整策略**　挑出移除最高篇後仍穩定的主題，先測有無相關主題標籤。至少三對、七日中位數增加兩成且至少贏三分之二才優先複測。這是試點門檻，沒有保證觸及。

## 自訂題材、語言和時區

> 我教初學者水彩，讀者在巴西。請用巴西葡萄牙文撰稿，目標是增加回覆。以聖保羅時間週一、三、五晚間七點排三週，只用我的教學筆記，先給我看草稿，不發文。

在安裝目錄用下列指令建立設定檔。請將檔案放到專案外，編輯第一個檔案後再執行後兩行。

```sh
node scripts/cli.mjs init NEW_PROFILE.json
node scripts/cli.mjs schedule NEW_PROFILE.json NEW_POLICY.json
node scripts/cli.mjs policy NEW_POLICY.json
```

language 是貼文語言，timeZone 使用如 America/Sao_Paulo 的時區名稱。goal 可選 views 或 replies。預設不搜尋，若已開啟搜尋，可設定 onSearchDenied 為 own-data，讓指定的搜尋權限不足錯誤改用自己的資料。預設 stop 會跳過該次。

想用自己的模型試跑，可在確認額度後執行 `node scripts/cli.mjs rehearse NEW_POLICY.json`。最多呼叫兩次模型，僅生成與審核草稿，不接觸 Threads，也不建立正式排程。

## 讓排程實際執行

**持續經營模式**可一次核准指定帳號、素材、禁區、時段和上限。排程器會呼叫 Codex 或 Claude Code，自行選題、撰文、複查、排程、發文和蒐集數據，下一篇參考已滿七天的結果。免逐篇核准。模型呼叫可能計費，需保持電腦和排程器運作。詳見[授權設定與停止方式](skills/threads-agent-skill/references/autopilot.md)。安裝不會自行啟用。

**逐批模式**適合想先看過全文再讓系統代發的使用者。以下步驟介紹此模式。

先讀[操作與復原指南](skills/threads-agent-skill/references/operations.md)。自己取得 Meta Threads 使用者授權，在可信任的執行環境設定 THREADS_ACCESS_TOKEN，再以 whoami 核對 THREADS_ACCOUNT_ID。不要將憑證貼給 AI。公開搜尋、發布與成效各有權限要求，這個專案沒有內建共用 OAuth 服務。

在 Skill 目錄內使用 `node scripts/cli.mjs` 加上下列動作。

| 動作 | 用途 |
| --- | --- |
| demo | 用模擬資料跑分析 |
| search 關鍵字 | 查近期及熱門樣本，未取得公開搜尋核准時可能只有自己的文章 |
| preview 檔案 | 以 examples/batch.json 的結構預覽整批，時間顯示為 UTC |
| approve 檔案 雜湊值 | 只在本人同意後排入該批次。已運行的排程器將按時發布 |
| status / pause / resume | 查看、停止或恢復這個帳號的後續發布 |
| cancel 編號 | 取消尚未送出的單篇 |
| cycle | 執行一次到期發布與成效蒐集 |
| report 批次雜湊值 | 查看實際數據與下輪建議 |

在持續開機的環境使用 `node scripts/watch.mjs`，每十分鐘執行一次。Ctrl+C 結束。錯過一小時的發文時段會過期，錯過快照不補填。已送出的請求無法靠暫停撤回。不確定是否已發布時，先對帳。建立新一輪策略需要 Agent 再次執行，新批次需要另行核准。

本版本已做離線與模擬 API 測試。未以真實帳號驗證發布、平台審核或流量成長。
