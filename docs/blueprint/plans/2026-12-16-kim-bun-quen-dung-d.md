# Kim Bun — Quên dừng và sửa số phút, plan D: Gần đây bấm được và kiểm cuối Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-16-kim-bun-quen-dung-design.md`

**Status:** approved 2026-12-16

**Goal:** Bấm một dòng trong Gần đây mở đúng sheet sửa của Nhật ký; cả tính năng được kiểm trên trình duyệt, rồi lên `main` khi người dùng đồng ý.

**Architecture:** `LogSheets` nhận `HistorySheet` và mở "Bản ghi" hoặc bảng triệu chứng, dùng chung cho Nhật ký và Hôm nay. `RecentCard` vẫn không có state: bấm dòng gọi `onOpen`, `HomeScreen` giữ sheet đang mở.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, TanStack Query 5.105.0, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** `feat/kim-bun-quen-dung`, chạy tiếp sau 12 commit của plan A, B và C. Baseline: `Test Files  232 passed (232)`, `Tests  2317 passed (2317)`.

**Các plan của spec này** (một unit, cắt theo mốc cho vừa một phiên; chạy lần lượt trên cùng nhánh, chỉ plan D đưa lên `main`):

| Plan | Nội dung | File |
| --- | --- | --- |
| A | Luật tính giờ của bảng "Quên dừng?" (spec §5.1) và dừng đồng hồ ở giờ đã chọn. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-a.md` |
| B | Bảng "Quên dừng?" (§5.2) và ba chỗ mở nó trên Hôm nay (§5.3). Hết plan này tính năng quên dừng dùng được trọn vẹn. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-b.md` |
| C | Số phút trong sheet "Bản ghi" (§5.4). | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-c.md` |
| D | Gần đây bấm được (§5.5); kiểm cuối, trình duyệt, checklist Bước 43, hỏi trước khi lên `main`. | `docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-d.md` |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Không migration, không đổi RLS, không đổi RPC `stop_timer(p_log_id, p_ended_at)`. RPC này đã nhận giờ kết thúc tùy ý và cho mọi thành viên gia đình dừng.
- Mọi lần ghi đi qua `enqueueLogChange` (outbox) với `networkMode: "always"`. Dừng dùng op `stop` có sẵn với `row.ended_at` là giờ đã chọn. Sửa dùng op `update` có sẵn. Không sửa outbox.
- Bốn loại bấm giờ: `breast`, `sleep`, `pump`, `tummy` (`isTimerType`, `lib/rules/logDetails.ts`).
- Quyền sửa, xóa: `canModifyLog` (`lib/rules/history.ts`), giữ nguyên.

### 3.2 Giờ

- Múi giờ hiển thị `Asia/Ho_Chi_Minh`, qua `formatVnTime`, `vnDateString`, `toVnLocalInput`, `fromVnLocalInput` (`lib/rules/time.ts`).
- Số phút luôn là `Math.floor(mili giây / 60_000)`.
- Số phút in bằng `formatMinutes` (`lib/rules/hero.ts`), riêng 0 in "dưới 1 phút".

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu trừ trên nút là "−" (U+2212), dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút hoặc chip bị cắt hay xuống dòng, không có thanh cuộn ngang.
- Chip: cùng kiểu với chip của sheet Ghi sau (`components/home/LateEntrySheet.tsx`): chọn là `bg-ink font-semibold text-bg`, chưa chọn là `glass font-medium text-ink`, `min-h-11 rounded-full px-1 text-center text-[15px] whitespace-nowrap`. Chip không bấm được: `disabled`, mờ 40%.
- Nút − + giữ để chạy liên tục bằng `useHoldRepeat` (`lib/hooks/useHoldRepeat.ts`), như `StepRow`.
- Icon chỉ lấy từ `lib/ui/icons.ts`; màu chỉ lấy token trong `lib/ui/tokens.ts`. Chữ đạt tương phản 4,5:1 ở cả 7 giao diện (`THEME_NAMES`) (không tính nút và chip đang `disabled`).
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`).
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Chỗ bản vẽ khác spec

- Bản vẽ gọi hàng đồng hồ nhỏ là "Đồng hồ thứ hai"; thực tế là mọi đồng hồ không nằm trên thẻ lớn (`TimerRow`).
- Khung 5 không vẽ dòng gợi ý của ô "Kết thúc" khi bản ghi còn đang chạy; spec giữ dòng đó (R31).
- Khung 5 vẽ ô "Bên" là ô chữ; app giữ ô chọn hiện có.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Hết việc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Mọi thay đổi code là các khối `diff`, đánh số theo thứ tự trong file này. Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-d.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo ở `761ec58`, đã áp đúng các patch này. Bước chưa chạy được thì ghi `Expected (not run here)`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec và bốn file plan chưa commit: `git status` thấy chúng là untracked. Plan D commit chúng khi người dùng đồng ý. Không push trước đó.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R34, R35, R36, R44; tests T14, T15 |
| Task 2 | manual M1, M2, M3 |
| Not in this plan | R1–R5, R38, R41; T1–T6, T9 — plan A (đã xong) |
| Not in this plan | R6–R23, R37, R39, R40, R42; T7, T8, T10 — plan B (đã xong) |
| Not in this plan | R24–R33, R43; T11–T13 — plan C (đã xong) |

## Spec Deviations

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| §3.3: không chữ nào trong nút bị cắt hay xuống dòng; R34: nội dung dòng giữ nguyên | Dòng chữ chính trong Gần đây được xuống hàng thứ hai, quá hai hàng thì cắt "…" (`line-clamp-2` thay cho `truncate`) | Mũi tên lấy khoảng 30 px, ở 375 px "Hút sữa · 20 phút · 115 ml" không còn đủ một hàng | user, 2026-12-16 |

## Contracts with Other Plans

**Consumes:** từ plan B: `QuickActionsValue.openStopAt`, ba chỗ mở bảng (trang fixture đi qua chúng). Từ plan C: `LogEditSheet`, `MinutesField`.

**Produces:** không plan nào chạy sau. Sau plan D: `Test Files  233 passed (233)`, `Tests  2323 passed (2323)`.

---

### Task 1: Gần đây bấm được (spec §5.5)

**Files:**

- Create: `components/history/LogSheets.tsx`
- Modify: `app/page.tsx`, `components/history/HistoryScreen.tsx`, `components/home/HomeScreen.tsx`, `components/home/RecentCard.tsx`
- Test: `components/history/logsheets.test.tsx`, `components/home/homescreen.test.tsx`, `components/home/stats.test.tsx`

**Interfaces:**

- Consumes: plan C: `LogEditSheet`. Từ `main`: `SymptomDaySheet`, `historySheet`, `HistorySheet`, `canModifyLog` (`lib/rules/history.ts`).
- Produces: `components/history/LogSheets.tsx`: `LogSheets({ sheet: HistorySheet<LogRow> | null, baby, member, userId, rows, now, nameOf, onClose })`. `RecentCard` có prop bắt buộc `onOpen: (log: LogRow) => void`. `HomeScreen` có prop bắt buộc `member: FamilyMember`.

- [x] **Step 1: Viết test đỏ (Patch 1)**

```diff
diff --git a/components/history/logsheets.test.tsx b/components/history/logsheets.test.tsx
new file mode 100644
index 0000000..4b5205c
--- /dev/null
+++ b/components/history/logsheets.test.tsx
@@ -0,0 +1,103 @@
+import type { ComponentProps } from "react";
+import { renderToStaticMarkup } from "react-dom/server";
+import { beforeEach, describe, expect, it, vi } from "vitest";
+import { historySheet } from "@/lib/rules/history";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
+import { LogSheets } from "./LogSheets";
+
+const seen = vi.hoisted(() => ({
+  edit: null as Record<string, unknown> | null,
+  symptoms: null as Record<string, unknown> | null,
+}));
+vi.mock("./LogEditSheet", () => ({
+  LogEditSheet: (props: Record<string, unknown>) => {
+    seen.edit = props;
+    return null;
+  },
+}));
+vi.mock("@/components/quick/SymptomDaySheet", () => ({
+  SymptomDaySheet: (props: Record<string, unknown>) => {
+    seen.symptoms = props;
+    return null;
+  },
+}));
+
+const baby = { id: "b1", dob: "2026-09-10" } as Baby;
+const viewer = (role: string) => ({ role, user_id: "u1" }) as FamilyMember;
+const log = (type: string, createdBy: string) =>
+  ({
+    id: "l1",
+    type,
+    // 00:30 on 14/11 in Vietnam.
+    started_at: "2026-11-13T17:30:00.000Z",
+    created_by: createdBy,
+  }) as LogRow;
+const onClose = () => {};
+const render = (props: Partial<ComponentProps<typeof LogSheets>>) =>
+  renderToStaticMarkup(
+    <LogSheets
+      sheet={null}
+      baby={baby}
+      member={viewer("member")}
+      userId="u1"
+      rows={[]}
+      now={new Date("2026-11-14T05:00:00Z")}
+      nameOf={(id) => `tên ${id}`}
+      onClose={onClose}
+      {...props}
+    />,
+  );
+
+beforeEach(() => {
+  seen.edit = null;
+  seen.symptoms = null;
+});
+
+// Spec 2026-12-16 R35 (T15).
+describe("LogSheets", () => {
+  it("opens the edit sheet for a log, with who wrote it and the baby's age", () => {
+    const mine = log("breast", "u1");
+    render({ sheet: historySheet(mine), rows: [mine] });
+    expect(seen.symptoms).toBeNull();
+    expect(seen.edit).toMatchObject({
+      babyId: "b1",
+      userId: "u1",
+      log: mine,
+      canModify: true,
+      who: "tên u1",
+      recentLogs: [mine],
+      ageDays: 65,
+      onClose,
+    });
+  });
+
+  it("lets only the writer or the owner change a log", () => {
+    const other = historySheet(log("breast", "u2"));
+    render({ sheet: other });
+    expect(seen.edit?.canModify).toBe(false);
+    render({ sheet: other, member: viewer("owner") });
+    expect(seen.edit?.canModify).toBe(true);
+    // Ghi bù: no log yet.
+    render({ sheet: { kind: "log", log: null } });
+    expect(seen.edit).toMatchObject({ log: null, canModify: true, who: "" });
+  });
+
+  it("opens the day's symptom sheet for a symptom", () => {
+    render({ sheet: historySheet(log("symptom", "u2")) });
+    expect(seen.edit).toBeNull();
+    expect(seen.symptoms).toMatchObject({
+      baby,
+      userId: "u1",
+      day: "2026-11-14",
+      sub: "Cả ngày",
+      onClose,
+    });
+    const may = seen.symptoms?.canModify as (createdBy: string) => boolean;
+    expect([may("u1"), may("u2")]).toEqual([true, false]);
+  });
+
+  it("draws nothing while no log is open", () => {
+    expect(render({})).toBe("");
+    expect(seen).toEqual({ edit: null, symptoms: null });
+  });
+});
diff --git a/components/home/homescreen.test.tsx b/components/home/homescreen.test.tsx
index 2f0c92d..ff486f7 100644
--- a/components/home/homescreen.test.tsx
+++ b/components/home/homescreen.test.tsx
@@ -4,3 +4,8 @@ import { beforeEach, describe, expect, it, vi } from "vitest";
 import { SyncBarProvider } from "@/components/sync/SyncSlot";
-import type { Baby, EpisodeRow, LogRow } from "@/lib/supabase/rows";
+import type {
+  Baby,
+  EpisodeRow,
+  FamilyMember,
+  LogRow,
+} from "@/lib/supabase/rows";
 import { HomeScreen } from "./HomeScreen";
@@ -151,2 +156,4 @@ const baby = {
 
+const member = { role: "owner", user_id: "u1" } as FamilyMember;
+
 function render(logs: Record<string, unknown>) {
@@ -156,3 +163,3 @@ function render(logs: Record<string, unknown>) {
       <SyncBarProvider userId="u1">
-        <HomeScreen baby={baby} userId="u1" />
+        <HomeScreen baby={baby} member={member} userId="u1" />
       </SyncBarProvider>
@@ -357,2 +364,10 @@ describe("HomeScreen with logs", () => {
 
+  // Spec 2026-12-16 R34, R35: the rows of "Gần đây" are buttons; no sheet opens by itself.
+  it("draws the rows of Gần đây as buttons and no sheet", () => {
+    const html = loaded(DAY);
+    const recent = html.slice(html.indexOf(">Gần đây<"));
+    expect(recent.match(/<li [^>]*><button type="button"/g)).toHaveLength(4);
+    expect(html).not.toContain("<dialog");
+  });
+
   it("shows the three status tiles and the Vitamin D time, not the Vitamin D button", () => {
diff --git a/components/home/stats.test.tsx b/components/home/stats.test.tsx
index 0f4a6e9..cbe60c1 100644
--- a/components/home/stats.test.tsx
+++ b/components/home/stats.test.tsx
@@ -1,3 +1,4 @@
 import { renderToStaticMarkup } from "react-dom/server";
-import { describe, expect, it } from "vitest";
+import { describe, expect, it, vi } from "vitest";
+import { hostElements } from "@/components/ui/testTree";
 import type { HomeStatTile } from "@/lib/rules/summaryText";
@@ -114,2 +115,3 @@ describe("RecentCard", () => {
         pending={new Set(["b1"])}
+        onOpen={() => {}}
       />,
@@ -141,2 +143,3 @@ describe("RecentCard", () => {
         pending={new Set()}
+        onOpen={() => {}}
       />,
@@ -147,2 +150,25 @@ describe("RecentCard", () => {
 
+  // Spec 2026-12-16 R34 (T14).
+  it("every row is a button with a chevron that opens its log", () => {
+    const logs = [1, 2, 3, 4, 5, 6, 7].map(bottle);
+    const onOpen = vi.fn();
+    const tree = RecentCard({
+      logs,
+      now: NOW,
+      nameOf: () => "Ba",
+      pending: new Set(),
+      onOpen,
+    });
+    const html = renderToStaticMarkup(tree);
+    expect(html.match(/<li [^>]*><button type="button"/g)).toHaveLength(6);
+    expect(html.match(/min-h-\[60px\] w-full/g)).toHaveLength(6);
+    expect(html.split(`d="${ICON_PATHS.chevronRight}"`)).toHaveLength(7);
+    // Long text wraps to a second line instead of being cut on the first.
+    expect(html).not.toContain("truncate");
+    expect(html.match(/line-clamp-2/g)).toHaveLength(6);
+    const rows = hostElements(tree, "button");
+    (rows[2].props.onClick as () => void)();
+    expect(onOpen.mock.calls).toEqual([[logs[2]]]);
+  });
+
   it("says so when nothing was logged", () => {
@@ -154,2 +180,3 @@ describe("RecentCard", () => {
         pending={new Set()}
+        onOpen={() => {}}
       />,
```

- [x] **Step 2: Chạy để thấy đỏ, rồi commit test**

Run: `bunx vitest run components/history/logsheets.test.tsx components/home/homescreen.test.tsx components/home/stats.test.tsx`
Expected: `Test Files  3 failed (3)`, `Tests  2 failed | 26 passed (28)`; `logsheets.test.tsx` không nạp được vì `Cannot find module '/components/history/LogSheets'`.

```bash
git add components/history/logsheets.test.tsx components/home/homescreen.test.tsx components/home/stats.test.tsx
git commit -m "test(recent): a row of Gần đây opens its log" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết code (Patch 2)**

Phần chọn sheet đang nằm trong `HistoryScreen` chuyển nguyên sang `LogSheets` để Nhật ký và Hôm nay dùng chung một chỗ; Nhật ký không đổi gì.

```diff
diff --git a/app/page.tsx b/app/page.tsx
index c64ff80..338fd4e 100644
--- a/app/page.tsx
+++ b/app/page.tsx
@@ -10,3 +10,7 @@ export default function Page() {
         ctx?.baby && session ? (
-          <HomeScreen baby={ctx.baby} userId={session.user.id} />
+          <HomeScreen
+            baby={ctx.baby}
+            member={ctx.member}
+            userId={session.user.id}
+          />
         ) : null
diff --git a/components/history/HistoryScreen.tsx b/components/history/HistoryScreen.tsx
index 679427a..1d91dcd 100644
--- a/components/history/HistoryScreen.tsx
+++ b/components/history/HistoryScreen.tsx
@@ -4,3 +4,2 @@ import { memo, useCallback, useDeferredValue, useMemo, useState } from "react";
 import { useQuickActions } from "@/components/actions/QuickActions";
-import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
 import { Button } from "@/components/ui/Button";
@@ -27,3 +26,2 @@ import {
 import {
-  canModifyLog,
   daySummary,
@@ -35,6 +33,5 @@ import {
 } from "@/lib/rules/history";
-import { ageDays } from "@/lib/rules/time";
 import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
 import { HistoryList } from "./HistoryList";
-import { LogEditSheet } from "./LogEditSheet";
+import { LogSheets } from "./LogSheets";
 
@@ -218,26 +215,12 @@ export function HistoryScreen({
 
-      {sheet?.kind === "symptoms" && (
-        <SymptomDaySheet
-          baby={baby}
-          userId={userId}
-          canModify={(createdBy) => canModifyLog(member, createdBy)}
-          day={sheet.day}
-          sub="Cả ngày"
-          onClose={() => setSheet(null)}
-        />
-      )}
-      {sheet?.kind === "log" && (
-        <LogEditSheet
-          babyId={baby.id}
-          userId={userId}
-          log={sheet.log}
-          canModify={
-            sheet.log === null || canModifyLog(member, sheet.log.created_by)
-          }
-          who={sheet.log ? nameOf(sheet.log.created_by) : ""}
-          recentLogs={rows}
-          ageDays={ageDays(baby.dob, now)}
-          onClose={() => setSheet(null)}
-        />
-      )}
+      <LogSheets
+        sheet={sheet}
+        baby={baby}
+        member={member}
+        userId={userId}
+        rows={rows}
+        now={now}
+        nameOf={nameOf}
+        onClose={() => setSheet(null)}
+      />
     </main>
diff --git a/components/history/LogSheets.tsx b/components/history/LogSheets.tsx
new file mode 100644
index 0000000..0a2de04
--- /dev/null
+++ b/components/history/LogSheets.tsx
@@ -0,0 +1,53 @@
+import { SymptomDaySheet } from "@/components/quick/SymptomDaySheet";
+import { canModifyLog, type HistorySheet } from "@/lib/rules/history";
+import { ageDays } from "@/lib/rules/time";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
+import { LogEditSheet } from "./LogEditSheet";
+
+// Spec 2026-11-27 §6.2, spec 2026-12-16 R35: what a tap on a log opens, in
+// Nhật ký and in "Gần đây": the sheet of the day for a symptom, else "Bản ghi".
+export function LogSheets({
+  sheet,
+  baby,
+  member,
+  userId,
+  rows,
+  now,
+  nameOf,
+  onClose,
+}: {
+  sheet: HistorySheet<LogRow> | null;
+  baby: Baby;
+  member: FamilyMember;
+  userId: string;
+  rows: LogRow[];
+  now: Date;
+  nameOf: (userId: string) => string;
+  onClose: () => void;
+}) {
+  if (!sheet) return null;
+  if (sheet.kind === "symptoms")
+    return (
+      <SymptomDaySheet
+        baby={baby}
+        userId={userId}
+        canModify={(createdBy) => canModifyLog(member, createdBy)}
+        day={sheet.day}
+        sub="Cả ngày"
+        onClose={onClose}
+      />
+    );
+  const { log } = sheet;
+  return (
+    <LogEditSheet
+      babyId={baby.id}
+      userId={userId}
+      log={log}
+      canModify={log === null || canModifyLog(member, log.created_by)}
+      who={log ? nameOf(log.created_by) : ""}
+      recentLogs={rows}
+      ageDays={ageDays(baby.dob, now)}
+      onClose={onClose}
+    />
+  );
+}
diff --git a/components/home/HomeScreen.tsx b/components/home/HomeScreen.tsx
index 5066de2..68f3171 100644
--- a/components/home/HomeScreen.tsx
+++ b/components/home/HomeScreen.tsx
@@ -2,3 +2,5 @@
 
+import { useState } from "react";
 import { useQuickActions } from "@/components/actions/QuickActions";
+import { LogSheets } from "@/components/history/LogSheets";
 import { SyncBarSlot } from "@/components/sync/SyncSlot";
@@ -15,2 +17,3 @@ import { homeAlerts, vitaminDToday } from "@/lib/rules/alerts";
 import { heroState } from "@/lib/rules/hero";
+import { historySheet, type HistorySheet } from "@/lib/rules/history";
 import { medicinePrefill } from "@/lib/rules/quickEntry";
@@ -21,3 +24,3 @@ import { ageDays, formatAgeVi } from "@/lib/rules/time";
 import { nextBreastSide, overdueTimers } from "@/lib/rules/timer";
-import type { Baby } from "@/lib/supabase/rows";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
 import { AlertBanners } from "./AlertBanners";
@@ -37,3 +40,11 @@ import { VitaminDButton } from "./VitaminDButton";
 
-export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
+export function HomeScreen({
+  baby,
+  member,
+  userId,
+}: {
+  baby: Baby;
+  member: FamilyMember;
+  userId: string;
+}) {
   const now = useNow(1000);
@@ -46,2 +57,4 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
   const actions = useQuickActions();
+  // Spec 2026-12-16 R35: what a tapped row of "Gần đây" opened.
+  const [sheet, setSheet] = useState<HistorySheet<LogRow> | null>(null);
   const pending = pendingRowIds(entriesFor(useOutboxEntries(userId), "logs"));
@@ -206,2 +219,3 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
               pending={pending}
+              onOpen={(log) => setSheet(historySheet(log))}
             />
@@ -210,2 +224,13 @@ export function HomeScreen({ baby, userId }: { baby: Baby; userId: string }) {
       )}
+
+      <LogSheets
+        sheet={sheet}
+        baby={baby}
+        member={member}
+        userId={userId}
+        rows={rows}
+        now={now}
+        nameOf={nameOf}
+        onClose={() => setSheet(null)}
+      />
     </main>
diff --git a/components/home/RecentCard.tsx b/components/home/RecentCard.tsx
index 6465498..c7d5a26 100644
--- a/components/home/RecentCard.tsx
+++ b/components/home/RecentCard.tsx
@@ -20,2 +20,3 @@ export function RecentCard({
   pending,
+  onOpen,
 }: {
@@ -25,2 +26,4 @@ export function RecentCard({
   pending: Set<string>;
+  // Spec 2026-12-16 R34: a row opens its log, like a row of Nhật ký.
+  onOpen: (log: LogRow) => void;
 }) {
@@ -46,28 +49,36 @@ export function RecentCard({
             return (
-              <li
-                key={log.id}
-                className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0"
-              >
-                {category && (
-                  <span
-                    className={cx(
-                      "flex size-8 shrink-0 items-center justify-center rounded-full",
-                      CATEGORY_CHIP[category.token],
-                    )}
-                  >
-                    <Icon name={category.icon} size={17} strokeWidth={2.2} />
+              <li key={log.id} className="border-b border-line last:border-b-0">
+                <button
+                  type="button"
+                  onClick={() => onOpen(log)}
+                  className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left"
+                >
+                  {category && (
+                    <span
+                      className={cx(
+                        "flex size-8 shrink-0 items-center justify-center rounded-full",
+                        CATEGORY_CHIP[category.token],
+                      )}
+                    >
+                      <Icon name={category.icon} size={17} strokeWidth={2.2} />
+                    </span>
+                  )}
+                  <span className="flex min-w-0 flex-1 flex-col">
+                    <span className="line-clamp-2 text-base font-medium text-ink">
+                      {describeLog(log, now)}
+                    </span>
+                    <span className="text-[13px] leading-[18px] text-muted">
+                      {nameOf(log.created_by)}{" "}
+                      <PendingMark pending={pending.has(log.id)} />
+                    </span>
                   </span>
-                )}
-                <span className="flex min-w-0 flex-1 flex-col">
-                  <span className="truncate text-base font-medium text-ink">
-                    {describeLog(log, now)}
+                  <span className="text-[15px] font-semibold text-ink tabular-nums">
+                    {logTimeText(log)}
                   </span>
-                  <span className="text-[13px] leading-[18px] text-muted">
-                    {nameOf(log.created_by)}{" "}
-                    <PendingMark pending={pending.has(log.id)} />
-                  </span>
-                </span>
-                <span className="text-[15px] font-semibold text-ink tabular-nums">
-                  {logTimeText(log)}
-                </span>
+                  <Icon
+                    name="chevronRight"
+                    size={18}
+                    className="shrink-0 text-muted"
+                  />
+                </button>
               </li>
```

- [x] **Step 4: Chạy để thấy xanh, rồi commit code**

Run: `bunx vitest run components/history/logsheets.test.tsx components/home/homescreen.test.tsx components/home/stats.test.tsx && bun run typecheck && bunx vitest run`
Expected: `Test Files  3 passed (3)`, `Tests  32 passed (32)`; `tsc --noEmit` không báo lỗi; cả bộ `Test Files  233 passed (233)`, `Tests  2323 passed (2323)`.

```bash
git add app/page.tsx components/history/HistoryScreen.tsx components/history/LogSheets.tsx components/home/HomeScreen.tsx components/home/RecentCard.tsx
git commit -m "feat(recent): a row of Gần đây opens its log" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Task 2: Kiểm cuối, trình duyệt, checklist, rồi hỏi trước khi lên `main`

**Files:**

- Create (tạm, không commit): `app/chk/page.tsx`, `public/chk/measure.js`, `public/chk/walk.js`
- Modify: `docs/device-checklist.md`

**Interfaces:**

- Consumes: mọi thứ của plan A, B, C và Task 1.
- Produces: không có code mới.

- [x] **Step 1: Chạy cả bộ kiểm và build**

Run: `bun run typecheck && bunx vitest run && bun run build`
Expected: không lỗi; `Test Files  233 passed (233)`, `Tests  2323 passed (2323)`; build thoát 0. Build hoặc dev dừng với cảnh báo bảo mật của Next.js (`SecurityFatalError`) thì chạy lại đúng lệnh; không chạy lệnh nâng cấp mà cảnh báo gợi ý.

Run: `git diff --stat main -- supabase lib/data/outbox.ts lib/data/outboxCore.ts lib/data/outboxDeps.ts package.json`
Expected: không in gì.

- [x] **Step 2: Tạo trang fixture tạm (Patch 3)**

Trang này là màn Hôm nay thật chạy trên bản ghi bịa, nên bấm được cả "Lưu".

```diff
diff --git a/app/chk/page.tsx b/app/chk/page.tsx
new file mode 100644
index 0000000..c0e4229
--- /dev/null
+++ b/app/chk/page.tsx
@@ -0,0 +1,125 @@
+"use client";
+
+// Temporary fixture for the browser check of spec 2026-12-16 (M1). Not
+// committed. The real home page on made-up logs: run `next dev` with the dummy
+// Supabase address of the plan, so nothing can reach the family's data.
+import { useQueryClient } from "@tanstack/react-query";
+import { useEffect, useState } from "react";
+import { ActionChrome } from "@/components/actions/ActionChrome";
+import { ChromeVisibilityProvider } from "@/components/actions/ChromeVisibility";
+import { QuickActionsProvider } from "@/components/actions/QuickActions";
+import { HomeScreen } from "@/components/home/HomeScreen";
+import { SyncBarProvider } from "@/components/sync/SyncSlot";
+import { logsKey } from "@/lib/data/logs";
+import type { Baby, FamilyMember, LogRow } from "@/lib/supabase/rows";
+
+const baby = {
+  id: "chk-baby",
+  family_id: "chk-family",
+  name: "Bun",
+  dob: "2026-07-10",
+  feed_interval_min: 180,
+} as Baby;
+const member = {
+  role: "owner",
+  user_id: "chk-user",
+  display_name: "Mẹ",
+} as FamilyMember;
+
+const MINUTE = 60_000;
+const ago = (minutes: number, now: number) =>
+  new Date(now - minutes * MINUTE).toISOString();
+// `from` and `to` are minutes before now; `to` null is a running timer.
+const log = (
+  id: string,
+  type: string,
+  from: number,
+  to: number | null,
+  details: unknown,
+  now: number,
+) =>
+  ({
+    id,
+    baby_id: baby.id,
+    type,
+    started_at: ago(from, now),
+    ended_at: to === null ? null : ago(to, now),
+    details,
+    note: null,
+    created_by: "chk-user",
+    created_at: ago(from, now),
+    updated_at: ago(from, now),
+  }) as LogRow;
+
+const LEFT = { side: "left" };
+// The running timers of each ?timer=… scenario.
+const RUNNING: Record<string, [string, number, unknown][]> = {
+  none: [],
+  breast: [["breast", 47.4, LEFT]],
+  long: [["breast", 72.3, LEFT]],
+  sleep: [["sleep", 130.2, {}]],
+  night: [["sleep", 1570, {}]],
+  pump: [["pump", 22.6, {}]],
+  tummy: [["tummy", 12.1, {}]],
+  young: [["breast", 0.2, LEFT]],
+  two: [
+    ["sleep", 130.2, {}],
+    ["tummy", 35.5, {}],
+  ],
+};
+
+function rowsFor(timer: string, now: number): LogRow[] {
+  return [
+    ...(RUNNING[timer] ?? []).map(([type, from, details], i) =>
+      log(`run${i}`, type, from, null, details, now),
+    ),
+    log("cough", "symptom", 150, 150, { codes: ["cough"] }, now),
+    log("feed1", "breast", 200.6, 185.8, { side: "right" }, now),
+    log("bottle", "bottle", 250, 250, { ml: 120, milk: "formula" }, now),
+    log("nap", "sleep", 360, 295, {}, now),
+    log("feed2", "breast", 420, 405, LEFT, now),
+    log("pump1", "pump", 500, 480, { mlLeft: 60, mlRight: 55 }, now),
+    log("feed3", "breast", 600, 585, { side: "right" }, now),
+    log("wet", "diaper", 700, 700, { wet: true, dirty: false }, now),
+  ];
+}
+
+export default function CheckPage() {
+  const queryClient = useQueryClient();
+  const [ready, setReady] = useState(false);
+  useEffect(() => {
+    const timer =
+      new URLSearchParams(window.location.search).get("timer") ?? "breast";
+    queryClient.setQueryData(logsKey(baby.id), rowsFor(timer, Date.now()));
+    queryClient.setQueryData(["members", baby.family_id], [member]);
+    setReady(true);
+  }, [queryClient]);
+  if (!ready) return null;
+  return (
+    <QuickActionsProvider baby={baby} member={member} userId="chk-user">
+      <ChromeVisibilityProvider>
+        <SyncBarProvider userId="chk-user">
+          <div className="pb-[120px]">
+            <HomeScreen baby={baby} member={member} userId="chk-user" />
+            <button
+              type="button"
+              data-gone
+              className="sr-only"
+              onClick={() =>
+                queryClient.setQueryData<LogRow[]>(logsKey(baby.id), (rows) =>
+                  rows?.map((row) => ({
+                    ...row,
+                    ended_at: row.ended_at ?? new Date().toISOString(),
+                  })),
+                )
+              }
+            >
+              Máy khác dừng hết
+            </button>
+          </div>
+        </SyncBarProvider>
+        <ActionChrome babyName={baby.name} />
+      </ChromeVisibilityProvider>
+    </QuickActionsProvider>
+  );
+}
diff --git a/public/chk/measure.js b/public/chk/measure.js
new file mode 100644
index 0000000..b3a4a14
--- /dev/null
+++ b/public/chk/measure.js
@@ -0,0 +1,187 @@
+(async () => {
+  const WIDTH = window.CHK_WIDTH ?? 375;
+  const THEMES = ["light", "rose", "peach", "lavender", "sea", "dark", "night"];
+  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
+  const until = async (test) => {
+    for (let i = 0; i < 100; i += 1) {
+      const found = test();
+      if (found) return found;
+      await wait(100);
+    }
+    throw new Error(`timeout: ${test}`);
+  };
+  const ctx = document.createElement("canvas").getContext("2d");
+  const rgba = (c) => {
+    ctx.clearRect(0, 0, 1, 1);
+    ctx.fillStyle = "#000";
+    ctx.fillStyle = c;
+    ctx.fillRect(0, 0, 1, 1);
+    const d = ctx.getImageData(0, 0, 1, 1).data;
+    return [d[0], d[1], d[2], d[3] / 255];
+  };
+  const over = (top, base) =>
+    [0, 1, 2].map((i) => top[i] * top[3] + base[i] * (1 - top[3])).concat(1);
+  const lum = (c) => {
+    const f = (v) =>
+      (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
+    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
+  };
+  const open = async (timer) => {
+    document.querySelector("iframe[data-chk]")?.remove();
+    const frame = document.createElement("iframe");
+    frame.dataset.chk = "";
+    frame.style.cssText = `position:fixed;inset:0;width:${WIDTH}px;height:812px;border:0;z-index:99999;background:#fff`;
+    frame.src = `/chk?timer=${timer}`;
+    document.body.append(frame);
+    await until(() =>
+      [...(frame.contentDocument?.querySelectorAll("h2") ?? [])].some(
+        (h) => h.textContent === "Gần đây",
+      ),
+    );
+    await wait(300);
+    return frame;
+  };
+  // Ends every running transition and slide: a covered window stalls them.
+  const settle = async (frame) => {
+    for (let i = 0; i < 3; i += 1) {
+      for (const a of frame.contentDocument.getAnimations())
+        if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
+      await wait(50);
+    }
+  };
+  // One look at everything visible in `root`, in every theme.
+  const look = async (frame, root, problems, where) => {
+    const { contentDocument: doc, contentWindow: win } = frame;
+    const css = (el) => win.getComputedStyle(el);
+    const say = (what, el) =>
+      problems.push(
+        `${where}: ${what}: ${(el?.ariaLabel || el?.textContent || "").trim().slice(0, 40)}`,
+      );
+    if (doc.documentElement.scrollWidth > WIDTH) say("side scroll");
+    for (const b of root.querySelectorAll("button, a")) {
+      const r = b.getBoundingClientRect();
+      if (b.matches(".sr-only") || !r.width) continue;
+      if (Math.min(r.width, r.height) < 43.9)
+        say(`small ${r.width}x${r.height}`, b);
+      // The "Nên bú" badge of the timer row has always stuck out of its button.
+      if (b.scrollWidth > b.clientWidth + 1 && !b.ariaLabel?.endsWith("nên bú"))
+        say("text cut", b);
+      if (b.hasAttribute("aria-pressed") && r.height > 46) say("chip wraps", b);
+    }
+    // Text cut inside a row: on one line with "…", or after the second line.
+    for (const el of root.querySelectorAll(".truncate, .line-clamp-2"))
+      if (
+        el.closest("button, a") &&
+        (el.scrollWidth > el.clientWidth + 1 ||
+          el.scrollHeight > el.clientHeight + 1)
+      )
+        say("row text cut", el);
+    let worst = 99;
+    const html = doc.documentElement;
+    let theme = "";
+    const hold = new win.MutationObserver(() => {
+      if (html.dataset.theme !== theme) html.dataset.theme = theme;
+    });
+    hold.observe(html, { attributeFilter: ["data-theme"] });
+    for (theme of THEMES) {
+      html.dataset.theme = theme;
+      await wait(50);
+      await settle(frame);
+      const page = rgba(css(html).getPropertyValue("--color-bg").trim());
+      for (const el of root.querySelectorAll("span, p, button, h2, input")) {
+        const own = [...el.childNodes].some(
+          (n) => n.nodeType === 3 && n.data.trim(),
+        );
+        if (!own && el.tagName !== "INPUT") continue;
+        if (el.closest(":disabled, .sr-only") || !el.getClientRects().length)
+          continue;
+        let bg = page;
+        const chain = [];
+        for (let e = el; e; e = e.parentElement) chain.unshift(e);
+        for (const e of chain) bg = over(rgba(css(e).backgroundColor), bg);
+        const fg = over(rgba(css(el).color), bg);
+        const [x, y] = [lum(fg), lum(bg)].sort((p, q) => q - p);
+        const ratio = (x + 0.05) / (y + 0.05);
+        worst = Math.min(worst, ratio);
+        if (ratio < 4.5) say(`${theme} contrast ${ratio.toFixed(2)}`, el);
+      }
+    }
+    hold.disconnect();
+    return +worst.toFixed(2);
+  };
+  const press = (root, text) =>
+    [...root.querySelectorAll("button")]
+      .find((b) => (b.ariaLabel || b.textContent).trim().startsWith(text))
+      .click();
+  const dialogOf = (frame) =>
+    until(() => frame.contentDocument.querySelector("dialog[open]"));
+  const inView = (dialog, text) => {
+    const b = [...dialog.querySelectorAll("button")].find(
+      (x) => x.textContent === text,
+    );
+    const r = b.getBoundingClientRect();
+    return r.top >= 0 && r.bottom <= 812;
+  };
+  const problems = [];
+  const worst = {};
+  const card = {};
+  for (const timer of [
+    "breast",
+    "long",
+    "sleep",
+    "night",
+    "pump",
+    "tummy",
+    "young",
+    "two",
+  ]) {
+    const frame = await open(timer);
+    const main = frame.contentDocument.querySelector("main");
+    worst[`${timer} home`] = await look(frame, main, problems, `${timer} home`);
+    press(main, "Quên dừng?");
+    const dialog = await dialogOf(frame);
+    await settle(frame);
+    if (timer !== "breast" && timer !== "long" && timer !== "young")
+      press(dialog, timer === "night" ? "30p trước" : "5p trước");
+    await wait(100);
+    if (!inView(dialog, "Lưu"))
+      problems.push(`${timer} sheet: Lưu out of view`);
+    worst[`${timer} sheet`] = await look(
+      frame,
+      dialog,
+      problems,
+      `${timer} sheet`,
+    );
+    card[timer] = [
+      ...dialog.querySelector('[aria-label="Bớt 1 phút"]').nextElementSibling
+        .children,
+    ].map((s) => s.textContent);
+    if (timer === "breast") {
+      frame.contentDocument.querySelector("[data-gone]").click();
+      await wait(300);
+      worst["stopped elsewhere"] = await look(
+        frame,
+        dialog,
+        problems,
+        "stopped elsewhere",
+      );
+      card.gone = dialog.querySelector('[role="status"]').textContent;
+      if (!inView(dialog, "Lưu")) problems.push("gone sheet: Lưu out of view");
+    }
+  }
+  // The rows of "Gần đây": a breast feed, a sleep, a pump log, a symptom.
+  for (const row of ["Bú phải", "Ngủ", "Hút sữa", "Triệu chứng"]) {
+    const frame = await open("none");
+    const list = [...frame.contentDocument.querySelectorAll("main section")].at(
+      -1,
+    );
+    press(list, row);
+    const dialog = await dialogOf(frame);
+    await settle(frame);
+    if (!inView(dialog, "Lưu")) problems.push(`row ${row}: Lưu out of view`);
+    worst[`row ${row}`] = await look(frame, dialog, problems, `row ${row}`);
+    card[row] = dialog.querySelector("h2").textContent;
+  }
+  document.querySelector("iframe[data-chk]").remove();
+  return { problems: [...new Set(problems)], worst, card };
+})();
diff --git a/public/chk/walk.js b/public/chk/walk.js
new file mode 100644
index 0000000..8890521
--- /dev/null
+++ b/public/chk/walk.js
@@ -0,0 +1,83 @@
+(async () => {
+  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
+  const steps = [];
+  const dialog = () => document.querySelector("dialog[open]");
+  const find = (root, text) =>
+    [...root.querySelectorAll("button")].find((b) =>
+      (b.ariaLabel || b.textContent).trim().startsWith(text),
+    );
+  const press = async (root, text, ms = 150) => {
+    find(root, text).click();
+    await wait(ms);
+  };
+  // A finger held on a − or + button.
+  const hold = async (text, ms) => {
+    const b = find(dialog(), text);
+    b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
+    await wait(ms);
+    b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
+    await wait(100);
+  };
+  const result = () =>
+    [...find(dialog(), "Bớt 1 phút").nextElementSibling.children]
+      .map((s) => s.textContent)
+      .join(" | ");
+  const lit = () =>
+    [...dialog().querySelectorAll('[aria-pressed="true"]')]
+      .map((b) => b.textContent)
+      .join(",");
+  const recent = () =>
+    [
+      ...[...document.querySelectorAll("main section")]
+        .at(-1)
+        .querySelectorAll("li"),
+    ][0].innerText.replace(/\s+/g, " ");
+  const toast = () =>
+    [...document.querySelectorAll('[role="status"][aria-live]')]
+      .map((t) => t.textContent)
+      .join("");
+  const queued = async () => {
+    const db = await new Promise((ok) => {
+      const open = indexedDB.open("be-yeu");
+      open.onsuccess = () => ok(open.result);
+    });
+    const rows = await new Promise((ok) => {
+      const all = db.transaction("outbox").objectStore("outbox").getAll();
+      all.onsuccess = () => ok(all.result);
+    });
+    db.close();
+    return rows.map((r) => `${r.op} ${r.rowId} ${JSON.stringify(r.row)}`);
+  };
+  const main = document.querySelector("main");
+  await press(main, "Quên dừng?", 900);
+  steps.push(["opened", lit(), result()]);
+  await press(dialog(), "5p trước");
+  steps.push(["5p trước", lit(), result()]);
+  await hold("Bớt 1 phút", 1500);
+  const held = result();
+  await wait(500);
+  steps.push([
+    "− held 1.5 s",
+    held,
+    held === result() ? "stopped" : "still running",
+  ]);
+  await hold("Thêm 1 phút", 6000);
+  steps.push(["+ held 6 s", result(), find(dialog(), "Thêm 1 phút").disabled]);
+  await press(dialog(), "15p");
+  await press(dialog(), "Lưu", 900);
+  steps.push(["saved", dialog() ? "still open" : "closed", toast(), recent()]);
+  await press(
+    [...document.querySelectorAll("main section")].at(-1),
+    "Bú trái",
+    900,
+  );
+  steps.push(["row opened", lit(), result()]);
+  await press(dialog(), "20p");
+  const end = [
+    ...dialog().querySelectorAll('input[type="datetime-local"]'),
+  ].map((i) => i.value);
+  steps.push(["20p", lit(), result(), ...end]);
+  await press(dialog(), "Lưu", 900);
+  steps.push(["row saved", dialog() ? "still open" : "closed", recent()]);
+  return { steps, queued: await queued() };
+})();
```

Run: `bun run typecheck`
Expected: không lỗi.

- [x] **Step 3: Chạy dev với địa chỉ Supabase giả**

Chạy nền. Hai biến này đè `.env.local`, nên "Lưu" trên fixture không thể tới dữ liệu của gia đình; cổng 3123 có kho IndexedDB riêng.

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3123
```

Mở `http://localhost:3123/chk?timer=none` bằng Claude in Chrome (mặc định của người dùng). Không kết nối được thì hỏi người dùng trước khi dùng khung Browser trong app. Giữ tab này ở trước: tab bị che thì trình duyệt làm chậm đồng hồ và hiệu ứng, phép thử giữ nút sẽ sai. Console có lỗi `ERR_UNSAFE_PORT` và WebSocket tới `127.0.0.1:9`: đó là địa chỉ giả, bỏ qua. Không thấy các lỗi đó thì dừng lại, đừng bấm gì: dev đang dùng địa chỉ thật.

- [x] **Step 4: Đo giao diện ở 375 và 390 px, 7 giao diện (M1)**

Script mở từng trạng thái trong một iframe rộng 375 px, nên cửa sổ rộng bao nhiêu cũng đo được. Nó chạy khoảng 80 giây (tab bị che thì lâu hơn); chạy trong trang:

```js
const src = await (await fetch("/chk/measure.js", { cache: "no-store" })).text();
window.__r = null;
(0, eval)(src).then((r) => (window.__r = r), (e) => (window.__r = String(e.stack)));
```

Chờ rồi đọc `window.__r`.
Expected: `problems` là `[]`; mọi số trong `worst` ≥ 4.5 (lúc soạn plan: nhỏ nhất 5); `card.gone` là "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký."; `card.young` là `["Chọn số phút", "Đã chạy dưới 1 phút"]`; `card.night` có "hôm qua"; ba dòng "Bú phải", "Ngủ", "Hút sữa" mở "Bản ghi", dòng "Triệu chứng" mở "Triệu chứng · …".

Đặt `window.CHK_WIDTH = 390` rồi chạy lại. Expected: như trên.

Có mục trong `problems`: dừng, ghi số, hỏi người dùng. Chụp một hình bảng "Quên dừng?" và một hình sheet "Bản ghi" để gửi họ.

- [x] **Step 5: Đi trọn đường chính của Goal**

Mở `http://localhost:3123/chk?timer=breast`, chạy trong trang:

```js
await (0, eval)(await (await fetch("/chk/walk.js", { cache: "no-store" })).text());
```

Expected (giờ tùy lúc chạy, phần còn lại đúng như dưới):

| Bước | Kết quả |
| --- | --- |
| `opened` | chip "15p" sáng; "Bú 15 phút", "xong 32 phút trước" |
| `5p trước` | chip "5p trước" sáng; "Bú 42 phút", "xong 5 phút trước" |
| `− held 1.5 s` | giảm liên tục (khoảng 15 phút), thả ra thì `stopped` |
| `+ held 6 s` | "Bú 47 phút", "Vừa xong", nút + mờ (`true`) |
| `saved` | `closed`; "Đã ghi Bú trái · 15 phút lúc …Hoàn tác"; dòng đầu Gần đây "Bú trái · 15 phút" |
| `row opened` | "Trái" và "15p" sáng; "15 phút" |
| `20p` | "20 phút"; ô Kết thúc hơn ô Bắt đầu đúng 20 phút |
| `row saved` | `closed`; "Bú trái · 20 phút" |

`queued` có đúng hai mục: `stop run0` với `ended_at` bằng giờ bắt đầu + 15 phút, rồi `update run0` với `started_at` không đổi tới mili giây và `ended_at` = `started_at` + 20 phút.

- [x] **Step 6: Xóa fixture, rồi xem trang thật, chỉ xem (M2)**

Trong trang fixture chạy `(await indexedDB.databases()).forEach((d) => indexedDB.deleteDatabase(d.name))`, đóng tab, tắt dev. Rồi:

```bash
rm -r app/chk public/chk
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
git status --short       # chỉ còn spec và bốn plan untracked
bun run typecheck        # không lỗi
```

Chạy `bun run dev` (dùng `.env.local`, tức dữ liệu thật) và mở `http://localhost:3000/`; người dùng tự đăng nhập nếu cần. **Không bấm Lưu, Dừng, Xóa, nút bấm giờ nào.**

1. Mở một dòng bú hoặc ngủ trong Gần đây. Expected (not run here): sheet "Bản ghi" với số phút giống hệt dòng đó; bấm Đóng, không bị hỏi "Bỏ thay đổi?".
2. Mở một dòng triệu chứng nếu có. Expected (not run here): bảng triệu chứng của ngày đó; đóng.
3. Nếu đang có đồng hồ chạy: thẻ lớn có "Quên dừng? Chọn số phút"; mở bảng rồi đóng. Expected (not run here): đồng hồ vẫn chạy.
4. Sang Nhật ký, bấm "Ghi bù". Expected (not run here): "Bú bao lâu?" với "dưới 1 phút"; đóng. Nếu đang có đồng hồ chạy thì mở bản ghi đó: "Vẫn đang chạy" và dòng "Để trống nếu vẫn đang chạy."; đóng.
5. Xem các yêu cầu mạng của trang. Expected (not run here): không có `POST`, `PATCH`, `DELETE` nào tới `/rest/v1/logs`, không có `/rest/v1/rpc/stop_timer`. `POST /rest/v1/rpc/claim_membership` là lời gọi sẵn có lúc tải trang, không phải lần ghi bản ghi.

Tắt dev.

- [x] **Step 7: Thêm Bước 43 vào checklist (M3, Patch 4)**

```diff
diff --git a/docs/device-checklist.md b/docs/device-checklist.md
index d9162ac..f381a54 100644
--- a/docs/device-checklist.md
+++ b/docs/device-checklist.md
@@ -782,3 +782,27 @@ Kết quả: Chờ người dùng.
 | iPhone 11     |     |         |         |
 | iPhone 16     |     |         |         |
 | iPhone 17 Pro |     |         |         |
+
+## Bước 43 — Quên dừng và sửa số phút (spec 2026-12-16)
+
+Bước này có ghi dữ liệu thật: làm xong thì xóa các bản ghi thử. Mục 7 và 8 cần hai máy, các mục khác một máy là đủ.
+
+1. Bấm giờ "Bú trái", chờ ít nhất 6 phút. Kỳ vọng: thẻ lớn có "Đổi bên", "Dừng" và bên dưới là nút dài "Quên dừng? Chọn số phút". Bấm nút đó. Kỳ vọng: bảng "Quên dừng?" trượt lên, dòng đầu "Bú trái, bắt đầu lúc …"; nếu bé đã có từ 3 cữ bú trong 7 ngày thì có dòng "{tên bé} thường bú … phút"; chip dài hơn thời gian đã chạy thì mờ; đồng hồ trên thẻ lớn vẫn chạy.
+2. Bấm "5p trước". Kỳ vọng: thẻ kết quả đổi số phút, giờ và "xong 5 phút trước". Bấm "Vừa xong" rồi giữ nút −. Kỳ vọng: số chạy liên tục, thả ra thì dừng, không xuống dưới 1 phút. Bấm nút Đóng. Kỳ vọng: hỏi "Bỏ thay đổi?"; bấm "Bỏ thay đổi", đồng hồ vẫn chạy.
+3. Mở lại bảng, bấm "5p", bấm "Lưu". Kỳ vọng: bảng đóng, thông báo "Đã ghi Bú trái · 5 phút lúc …" kèm "Hoàn tác", Gần đây có dòng "Bú trái · 5 phút". Bấm "Hoàn tác". Kỳ vọng: đồng hồ chạy tiếp từ giờ bắt đầu cũ. Mở lại bảng và lưu 5 phút lần nữa.
+4. Bấm dòng vừa ghi trong Gần đây. Kỳ vọng: sheet "Bản ghi" mở, giữa "Bắt đầu" và "Kết thúc" có "Bú bao lâu?" với chip "5p" sáng và "5 phút". Bấm + hai lần. Kỳ vọng: "7 phút", ô Kết thúc tăng 2 phút. Bấm "Lưu". Kỳ vọng: dòng đó ghi "Bú trái · 7 phút", ô "Bú gần nhất" đổi theo.
+5. Sang Nhật ký, mở lại bản ghi đó, sửa ô "Kết thúc" muộn hơn 1 phút. Kỳ vọng: số phút tự thành "8 phút". Bấm "Xóa bản ghi". Kỳ vọng: bản ghi mất ở cả Nhật ký và Gần đây.
+6. Bấm giờ "Ngủ", chờ ít nhất 2 phút, bấm "Quên dừng? Chọn số phút". Kỳ vọng: hỏi "Ngủ được bao lâu?" và "Hoặc dậy lúc nào?", chưa chip nào sáng, "Lưu" mờ, thẻ ghi "Chọn số phút". Bấm "Vừa dậy", "Lưu". Làm tương tự với "Hút sữa". Kỳ vọng: sau "Lưu", app hỏi số ml trước rồi mới hiện thông báo.
+7. Bấm giờ "Nằm sấp", mở bảng "Quên dừng?" trên máy thứ nhất, rồi bấm "Dừng" trên máy thứ hai. Kỳ vọng: trong vòng khoảng 30 giây, bảng ở máy thứ nhất hiện "Đồng hồ này đã dừng ở máy khác. Sửa ở Gần đây hoặc Nhật ký." và "Lưu" mờ.
+8. Bấm giờ "Nằm sấp", chờ 4 phút, bật chế độ máy bay, mở bảng, bấm "3p", "Lưu". Kỳ vọng: Gần đây có "Nằm sấp · 3 phút" kèm dấu chờ đồng bộ. Tắt chế độ máy bay. Kỳ vọng: dấu chờ mất, máy khác thấy đúng 3 phút. Làm lại, nhưng trong lúc máy thứ nhất đang ở chế độ máy bay thì bấm "Dừng" trên máy thứ hai trước. Kỳ vọng: sau khi tắt chế độ máy bay, cả hai máy hiện số phút của máy thứ hai (lần dừng tới máy chủ trước được giữ).
+9. Bấm một dòng triệu chứng trong Gần đây (nếu có). Kỳ vọng: mở bảng triệu chứng của ngày đó. Đóng, không lưu.
+10. Bật Ban đêm, mở bảng "Quên dừng?" và sheet "Bản ghi". Kỳ vọng: chip sáng, chip mờ và thẻ kết quả phân biệt được, chữ đọc được. Tắt Ban đêm.
+11. Xóa các bản ghi thử.
+
+Kết quả: Chờ người dùng.
+
+| Máy           | iOS | Kết quả | Ghi chú |
+| ------------- | --- | ------- | ------- |
+| iPhone 11     |     |         |         |
+| iPhone 16     |     |         |         |
+| iPhone 17 Pro |     |         |         |
```

Run: `git diff --stat`
Expected: `docs/device-checklist.md | 24 ++++++++++++++++++++++++`.

- [x] **Step 8: Ghi kết quả, hỏi người dùng trước khi commit docs và lên `main`**

Đánh dấu các bước đã làm và thêm mục "Kết quả thực thi" vào bốn file plan bằng script. Rồi hỏi một câu: commit spec, bốn plan, Bước 43 và đưa nhánh lên `main`, hay để lại trên nhánh. Nói rõ: "Lưu" mới chỉ được bấm trên dữ liệu bịa; lần đầu trên dữ liệu thật sẽ là Bước 43 trên iPhone. Chỉ làm khi họ đồng ý:

```bash
git add docs/device-checklist.md docs/blueprint/specs/2026-12-16-kim-bun-quen-dung-design.md docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-a.md docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-b.md docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-c.md docs/blueprint/plans/2026-12-16-kim-bun-quen-dung-d.md
git commit -m "docs: Quên dừng? spec, plans and step 43 of the device checklist" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git checkout main
git merge --ff-only feat/kim-bun-quen-dung
git push origin main
```

Expected (not run here): merge không báo lỗi (`main` đã đi tiếp thì dừng và hỏi); push thành công. Nhắc người dùng làm Bước 43.

## Kết quả thực thi

2026-12-16, trên `feat/kim-bun-quen-dung`. Hai commit code: `42040a7`, `392ad43`.

- Task 1 và Task 2 Step 1: mọi số đúng như `Expected`; 233 file, 2323 test, typecheck sạch, build thoát 0; không đổi gì trong `supabase`, outbox, `package.json`.
- Claude in Chrome không kết nối được; người dùng đồng ý dùng khung Browser trong app.
- Step 4 (M1), 375 px và 390 px, 7 giao diện: `problems` là `[]` ở cả hai bề rộng, tương phản nhỏ nhất 5; chữ các thẻ và tên sheet đúng như `Expected`.
- Step 5: tám bước đúng như bảng ("− held 1.5 s" giảm từ 42 xuống 27 phút rồi dừng). `queued` in `update` trước `stop` vì `walk.js` đọc theo `id` ngẫu nhiên; theo `createdAt`, là thứ tự gửi thật, `stop` đi trước. Giờ kết thúc là giờ bắt đầu + 15 phút, rồi + 20 phút, đúng tới mili giây.
- Step 6: fixture và kho IndexedDB tạm đã xóa, typecheck sạch. Trang thật (M2, chỉ xem, người dùng tự đăng nhập trong khung Browser):
  - Mở và đóng cả sáu dòng Gần đây (bốn bú, hai ngủ): "Bản ghi" có số phút giống hệt dòng, đóng không bị hỏi.
  - "Ghi bù" (nhãn "Thêm bản ghi cũ"): "Bú bao lâu?" với "dưới 1 phút"; đóng không bị hỏi.
  - Không có dòng triệu chứng và không có đồng hồ chạy lúc xem, nên mục 2, 3 và phần "Vẫn đang chạy" của mục 4 chưa xem trên dữ liệu thật; bảng triệu chứng và bảng "Quên dừng?" đã xem trên fixture, "Vẫn đang chạy" chỉ có test tự động.
  - Danh sách mạng của khung không ghi được yêu cầu của trang thật, nên dùng Resource Timing (49 mục, chưa đầy bộ đệm): mọi yêu cầu `/rest/v1/` đều có `select` (đọc), trừ `rpc/claim_membership` sẵn có; không có `rpc/stop_timer`; outbox rỗng.
- Step 7: đã thêm Bước 43.
- Step 8: người dùng đồng ý đưa lên `main` ngày 2026-12-16. Bước 43 chờ người dùng làm trên iPhone.
