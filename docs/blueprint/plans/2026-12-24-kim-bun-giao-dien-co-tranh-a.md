# Kim Bun — Giao diện có tranh, plan A: bộ tranh Implementation Plan

Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/blueprint/specs/2026-12-24-kim-bun-giao-dien-co-tranh-design.md`

**Status:** approved 2026-12-24

**Goal:** App có sẵn 24 cảnh và 21 icon màu để các plan sau dùng: tệp cảnh được phục vụ và lưu sẵn cho lúc mất mạng, icon vẽ được bằng `<ArtIcon>`, và có luật chọn cảnh theo tư thế, buổi, họ theme. Chưa màn hình nào đổi.

**Architecture:** `lib/rules/art.ts` giữ mọi luật thuần (họ tranh, buổi, tư thế, đường dẫn cảnh, lời chào). Cảnh là tệp tĩnh trong `public/art/scenes/`, service worker lưu sẵn cả 24 tệp. Icon là tệp SVG trong `content/art/icons/`; `scripts/build-art.ts` gom chúng thành module `lib/art/iconMarkup.ts` (được commit), và `ArtIcon` vẽ markup đó thẳng vào trang với id gradient riêng cho từng lần vẽ. `useArtFamily` đọc `data-theme` của `<html>` bằng `useSyncExternalStore`.

**Tech Stack:** Next.js 16.4.6, React 19.3.1, TypeScript `strict`, Tailwind 4, Vitest 5.0.5 (môi trường `node`, không jsdom), Bun. Không thêm gói nào.

**Nhánh:** Tạo nhánh `feat/kim-bun-giao-dien-co-tranh` từ `main` @ `e708bea` (Task 1 Step 0). Baseline: `Test Files  233 passed (233)`, `Tests  2331 passed (2331)`.

**Các plan của spec này** (một unit, cắt theo mốc A–F của spec §5.9; chạy lần lượt trên cùng nhánh). Mới có plan A; mỗi plan sau được viết khi plan trước xong, để nó dựa trên interface thật.

| Plan | Mốc của spec | Nội dung | File |
| --- | --- | --- | --- |
| A | A | Bộ tranh: luật, tệp cảnh, service worker, module icon, `ArtIcon`. Chưa đổi màn hình. | `docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md` |
| B | B | Icon màu ở mọi chỗ có icon loại ghi. | chưa viết |
| C | C | Trang Hôm nay. | chưa viết |
| D | D | Thanh tab, Lớn lên, Tiện ích. | chưa viết |
| E | E | Sổ kỷ niệm (cần bước thủ công M1 trước khi triển khai). | chưa viết |
| F | F | Tăng trưởng, Tiêm chủng; kiểm cuối, checklist Bước 44, hỏi trước khi lên `main`. | chưa viết |

## Global Constraints

Chép nguyên văn mục 3 của spec:

### 3.1 Dữ liệu và ghi

- Đúng một migration: `supabase/migrations/20261224000100_photo_title.sql`, chỉ thêm cột `title` (R60). Không đổi RLS, trigger, RPC, bucket.
- `lib/supabase/types.ts` có thêm `title: string | null` cho bảng `photos`.
- Mọi lần ghi `logs` vẫn đi qua outbox như hiện tại; spec này không thêm đường ghi nào cho `logs`. "Bé ngủ" gọi đúng hàm mà nút "Ngủ" của hàng Bấm giờ đang gọi; "Bé dậy" gọi đúng hàm mà nút "Dừng" đang gọi.
- Ảnh vẫn chỉ ghi khi có mạng (`OnlineOnly`), như hiện tại.
- Lệnh `supabase db push` lên cơ sở dữ liệu thật do người dùng tự chạy (M1). Code của mốc E chỉ được triển khai sau khi bước thủ công M1 xong.

### 3.2 Giờ

- Múi giờ `Asia/Ho_Chi_Minh` (`VN_TZ`, `lib/rules/time.ts`).
- Buổi tính theo giờ Việt Nam của `now`: sáng 05:00–10:59, trưa 11:00–13:59, chiều 14:00–17:59, tối 18:00–04:59.
- Tuổi in bằng `formatAgeVi`; ngày in bằng `formatDayShort`, `formatDayFull`, `formatDueDate` có sẵn.

### 3.3 Giao diện

- Chữ trên màn hình viết đúng như trong ngoặc kép. Dấu chấm giữa là "·" (U+00B7).
- Vùng bấm tối thiểu 44 px.
- Ở bề rộng 375 px và 390 px: không chữ nào trong nút, nhãn hoặc ô bị cắt hay đè lên nhau, không có thanh cuộn ngang.
- Màu chỉ lấy token trong `lib/ui/tokens.ts`; icon nét chỉ lấy từ `lib/ui/icons.ts`; icon màu chỉ lấy qua `ArtIcon` (R5). Chữ đạt tương phản 4,5:1 ở cả 7 theme (`THEME_NAMES`), kể cả chữ nằm trên tranh.
- Ba họ tranh: `light` cho các theme `light`, `rose`, `peach`, `lavender`, `sea`; `dark` cho theme `dark`; `night` cho theme `night`.
- Chạy được trên iOS 16.3 (browserslist `safari 16` trong `package.json`). Thuộc tính mask viết cả `-webkit-mask-image` và `mask-image`.
- Không thêm chuyển động nào ngoài một lần hiện dần 200 ms của tranh (R18); lần hiện dần đó tắt khi `prefers-reduced-motion: reduce`.
- Tranh và icon màu là trang trí: `alt=""` hoặc `aria-hidden="true"`. Tên cho trình đọc màn hình luôn đến từ chữ của nút hoặc `aria-label`.
- Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/` (yêu cầu của `AGENTS.md`).

### 3.4 Tranh nguồn

- `docs/blueprint/art-src/app/scenes/`: 24 tệp `{pose}-{period}-{family}.svg`, `pose` ∈ `awake`, `sleep`; `period` ∈ `sang`, `trua`, `chieu`, `toi`; `family` ∈ `light`, `dark`, `night`. Khung nhìn `0 0 390 340`. Không có dải mờ ở đáy.
- `docs/blueprint/art-src/app/icons/`: 42 tệp, mỗi icon hai tệp `{name}.svg` và `{name}.night.svg`, khung nhìn `0 0 64 64`. 21 tên: `feed`, `bottle`, `sleep`, `diaper`, `pump`, `tummy`, `med`, `temp`, `solids`, `water`, `bath`, `note`, `symptom`, `growth`, `vaccine`, `milestone`, `memory`, `stats`, `noise`, `music`, `holding`.
- `docs/blueprint/art-src/build2.py` và `art_base.py` là mã đã sinh ra các tệp trên (chạy `python3 build2.py <thư mục ra>`). Chúng là tài liệu tham khảo, không phải một bước build của app. Từ khi các tệp SVG được chép vào chỗ của app (R1, R2), bản trong app là bản gốc; sửa tranh là sửa thẳng tệp SVG đó.
- Không sửa nét vẽ, màu hay bố cục của tranh trong spec này.

### 3.5 Kiểm thử và kết thúc

- Luật thuần nằm trong `lib/rules/`, có test vitest (môi trường `node`, không jsdom). Component có test bằng `renderToStaticMarkup` như các file `*.test.tsx` hiện có.
- Migration có test pgTAP trong `supabase/tests/` (`bun run db:test`, cần Docker đang chạy).
- Mốc làm việc gọi bằng chữ A–F (§5.9); M1–M11 là các bước kiểm thủ công (§7.2). Hết mỗi mốc: `bun run typecheck` sạch, toàn bộ vitest xanh, `bun run build` thoát 0. Mỗi mốc để app ở trạng thái dùng được.
- Kiểm trình duyệt trên dữ liệu thật của gia đình là chỉ xem, không bấm Lưu, Dừng, Xóa. Trạng thái cần dữ liệu giả thì dùng trang fixture tạm, không commit.

### 3.6 Chỗ bản vẽ khác spec

- Khung 1A vẽ vòng tròn trạng thái trong thẻ là vòng đậm với icon nét; spec dùng icon màu trên nền nhạt (R9, R21), theo quyết định D8.
- Khung 1A không vẽ băng cảnh báo; spec đặt chúng giữa tranh và thẻ (R19).
- Khung 1A vẽ nền ô icon ở 13%; spec dùng lớp `CATEGORY_CHIP` có sẵn (15%).
- Khung 3B bản đã sửa không vẽ mục "Cần chú ý"; spec giữ mục đó ở trên cùng (R41).
- Khung 3B ghi "Tiếp: 16/02" dưới ô Tiêm chủng; spec dùng dòng `vaccineCardText` có sẵn (R44).
- Khung 4A vẽ ô ảnh là khối màu; app hiện ảnh thật.
- Khung 5B và 6B vẽ biểu đồ và bảng bằng hình mẫu; app giữ `GrowthChart` và `DoseGrid` hiện có.
- Các khung 1B, 2B, 3A, 4B, 5A, 6A không được chọn.

### Ghi chú khi thực thi (của plan này, không thuộc spec)

- **Patch.** Mọi thay đổi code viết tay là các khối `diff`, đánh số theo thứ tự trong file này (13 khối). Áp bằng lệnh dưới (dán cả hàm và lệnh vào cùng một lần gọi shell), hoặc sửa tay: `-` là bỏ, `+` là thêm.

```bash
kb_patch() {
  awk -v n="$1" 'BEGIN { f = sprintf("%c%c%c", 96, 96, 96) }
    $0 == f "diff" { c++; on = (c == n); next }
    $0 == f { on = 0 }
    on' docs/blueprint/plans/2026-12-24-kim-bun-giao-dien-co-tranh-a.md
}
kb_patch 1 | git apply --verbose   # đổi số 1 thành số patch cần áp
```

- **Tệp tranh không nằm trong patch.** 24 cảnh và 42 tệp icon được chép bằng `cp` từ `docs/blueprint/art-src/app/`; `lib/art/iconMarkup.ts` (khoảng 36 kB) do `bun scripts/build-art.ts` ghi ra. Không sửa tay ba thứ này.
- **Số đo.** Mọi `Expected` không ghi gì thêm là số đo thật trên một bản sao của repo ở `e708bea`, đã áp đúng các patch và lệnh của plan này theo thứ tự. Bước chưa chạy được thì ghi `Expected (not run here)`.
- **Không sửa file plan bằng Edit/Write.** Một hook chạy prettier lên file vừa sửa và làm hỏng khối `diff`. Đánh dấu checkbox và ghi kết quả bằng script (`python3` đọc, thay chuỗi, ghi lại).
- **Dòng `Co-Authored-By`** ghi model của phiên viết plan; thay bằng dòng attribution của phiên thực thi nếu khác.
- Spec, file plan này và `docs/blueprint/art-src/` chưa commit: `git status` thấy chúng là untracked. Chúng phải có mặt trong thư mục làm việc khi chạy plan (Task 2 và 3 chép từ `art-src`). Plan F commit chúng khi người dùng đồng ý. Không push trước đó.

## Requirement Coverage

| Task | Delivers |
| --- | --- |
| Task 1 | R7; tests T3, T6 |
| Task 2 | R1, R6; tests T1, T5 |
| Task 3 | R2, R3; test T2 |
| Task 4 | R4, R5; test T4 |
| Task 5 | R8; test T7; lượt chạy của T26 cho mốc A (T26 chạy lại ở cuối mỗi plan) |
| Not in this plan | R9–R16, R104; T8 — plan B |
| Not in this plan | R17–R26, R100–R103, R105–R108; T9–T12, T27; M2–M6, M10, M11 — plan C |
| Not in this plan | R30–R35, R40–R48, R70, R109; T13–T19; M7 — plan D |
| Not in this plan | R60–R69, R110–R113; T20–T23, T28; M1, M8 — plan E |
| Not in this plan | R80–R82, R90–R92; T24, T25; M9; T26 lần cuối — plan F |

Hàm `sceneVisible` của R100 và phần luật của R101, R103 đã được viết và test ở Task 1 (T6 gọi tên chúng); phần nối vào màn hình thuộc plan C, nên ba yêu cầu đó tính cho plan C.

## Spec Deviations

Plan không trái spec ở điểm nào. Ba chỗ spec không nói mà plan tự chọn (đều không đổi thứ người dùng thấy):

| Spec nói | Plan làm | Vì sao | Ai quyết |
| --- | --- | --- | --- |
| R5: id riêng "từ `useId`, bỏ mọi ký tự không phải chữ cái hoặc chữ số" | Thêm tiền tố `ai` trước chuỗi đó | Một id phải bắt đầu bằng chữ cái; `useId` có thể cho chuỗi bắt đầu bằng số | gap filled — assistant |
| R5: `ArtIcon` nhận `name` và `size` | Thêm prop tùy chọn `className`, và xuất `ArtIconView` nhận thêm `family`, `id` | Test và trang fixture cần vẽ một họ cụ thể mà không có DOM; plan sau cần chỉnh lề icon | gap filled — assistant |
| R3: script đọc tệp icon và ghi module | Script dừng với lỗi khi tệp không phải một thẻ `<svg>`, hoặc markup có nháy đơn, dấu `\` hay xuống dòng | Các ký tự đó làm hỏng chuỗi trong module sinh ra; dừng sớm hơn là ghi ra tệp sai | gap filled — assistant |

## Contracts with Other Plans

**Consumes:** không có.

**Produces** (cho plan B–F; chữ ký ghi ở Interfaces của từng task):

- `lib/rules/art.ts`: `ART_FAMILIES`, `ArtFamily`, `DAY_PERIODS`, `DayPeriod`, `SCENE_POSES`, `ScenePose`, `artFamily`, `dayPeriod`, `scenePose`, `sceneSrc`, `SCENE_PATHS`, `greeting`, `sceneVisible`.
- `public/art/scenes/{pose}-{period}-{family}.svg` (24 tệp, khung nhìn `0 0 390 340`, không có dải mờ ở đáy), phục vụ tại `/art/scenes/…`, được service worker lưu sẵn và trả theo kiểu cache trước.
- `lib/art/iconMarkup.ts`: `ART_ICON_NAMES`, `ArtIconName`, `ArtIconMarkup`, `ART_ICON_MARKUP`.
- `lib/hooks/useArtFamily.ts`: `useArtFamily(): ArtFamily`, `artFamilyStore`.
- `components/ui/ArtIcon.tsx`: `<ArtIcon name size className? />`, `<ArtIconView name size family id className? />`.
- `lib/ui/categories.ts`: `ART_FOR_LOG`, và trường `art: ArtIconName` trên mọi phần tử của `CATEGORIES` và trên kết quả của `categoryOf`.

---

### Task 1: Luật của tranh (spec R7, và hàm thuần của R4, R100)

**Files:**

- Create: `lib/rules/art.ts`
- Test: `lib/rules/art.test.ts`

**Interfaces:**

- Consumes: `VN_TZ` từ `lib/rules/time.ts`.
- Produces:
  - `ART_FAMILIES = ["light", "dark", "night"] as const`, `type ArtFamily`
  - `DAY_PERIODS = ["sang", "trua", "chieu", "toi"] as const`, `type DayPeriod`
  - `SCENE_POSES = ["awake", "sleep"] as const`, `type ScenePose`
  - `artFamily(theme: string | undefined): ArtFamily`
  - `dayPeriod(now: Date): DayPeriod`
  - `scenePose(logs: readonly { type: string; ended_at: string | null }[]): ScenePose`
  - `sceneSrc(pose: ScenePose, period: DayPeriod, family: ArtFamily): string`
  - `SCENE_PATHS: string[]` (24 đường dẫn)
  - `greeting(period: DayPeriod): string`
  - `sceneVisible(src: string, failedSrc: string | null): boolean`

- [x] **Step 0: Tạo nhánh và đo baseline**

```bash
git checkout main && git checkout -b feat/kim-bun-giao-dien-co-tranh
```

Run: `git log -1 --format=%h && bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|Tests "`
Expected: `e708bea`, `tsc --noEmit` không in lỗi, `Test Files  233 passed (233)`, `Tests  2331 passed (2331)`. Nếu `main` đã đi quá `e708bea`: vẫn làm tiếp trên `main` mới, ghi lại số baseline thật, và cộng phần chênh vào hai con số toàn bộ ở Task 5 Step 5 (plan này thêm 5 file test và 34 test).

- [x] **Step 1: Viết test (patch 1)**

```diff
diff --git a/lib/rules/art.test.ts b/lib/rules/art.test.ts
new file mode 100644
index 0000000..776d396
--- /dev/null
+++ b/lib/rules/art.test.ts
@@ -0,0 +1,124 @@
+import { describe, expect, it } from "vitest";
+import {
+  ART_FAMILIES,
+  artFamily,
+  DAY_PERIODS,
+  dayPeriod,
+  greeting,
+  SCENE_PATHS,
+  SCENE_POSES,
+  scenePose,
+  sceneSrc,
+  sceneVisible,
+} from "./art";
+
+// Vietnam is UTC+7 all year.
+const vn = (time: string) => new Date(`2026-12-24T${time}:00+07:00`);
+
+describe("artFamily", () => {
+  it("maps the five light themes to light", () => {
+    for (const theme of ["light", "rose", "peach", "lavender", "sea"])
+      expect(artFamily(theme), theme).toBe("light");
+  });
+
+  it("keeps dark and night", () => {
+    expect(artFamily("dark")).toBe("dark");
+    expect(artFamily("night")).toBe("night");
+  });
+
+  it("falls back to light without a theme or with an unknown one", () => {
+    expect(artFamily(undefined)).toBe("light");
+    expect(artFamily("")).toBe("light");
+    expect(artFamily("neon")).toBe("light");
+  });
+});
+
+describe("dayPeriod", () => {
+  it("changes at 05:00, 11:00, 14:00 and 18:00 Vietnam time", () => {
+    const cases: [string, string][] = [
+      ["04:59", "toi"],
+      ["05:00", "sang"],
+      ["10:59", "sang"],
+      ["11:00", "trua"],
+      ["13:59", "trua"],
+      ["14:00", "chieu"],
+      ["17:59", "chieu"],
+      ["18:00", "toi"],
+      ["23:59", "toi"],
+      ["00:00", "toi"],
+    ];
+    for (const [time, period] of cases)
+      expect(dayPeriod(vn(time)), time).toBe(period);
+  });
+
+  it("reads the hour in Vietnam, not in UTC", () => {
+    // 22:30 UTC on the 23rd is 05:30 on the 24th in Vietnam.
+    expect(dayPeriod(new Date("2026-12-23T22:30:00Z"))).toBe("sang");
+  });
+});
+
+describe("scenePose", () => {
+  const log = (type: string, ended_at: string | null) => ({ type, ended_at });
+
+  it("is awake with no logs", () => {
+    expect(scenePose([])).toBe("awake");
+  });
+
+  it("is awake once the sleep has ended", () => {
+    expect(scenePose([log("sleep", "2026-12-24T03:00:00Z")])).toBe("awake");
+  });
+
+  it("is sleep while a sleep runs", () => {
+    expect(scenePose([log("sleep", null)])).toBe("sleep");
+  });
+
+  it("is sleep while a sleep runs beside another timer", () => {
+    expect(scenePose([log("breast", null), log("sleep", null)])).toBe("sleep");
+  });
+
+  it("is awake while only another timer runs", () => {
+    expect(scenePose([log("pump", null)])).toBe("awake");
+  });
+});
+
+describe("sceneSrc", () => {
+  it("builds the path of one scene file", () => {
+    expect(sceneSrc("sleep", "toi", "night")).toBe(
+      "/art/scenes/sleep-toi-night.svg",
+    );
+    expect(sceneSrc("awake", "sang", "light")).toBe(
+      "/art/scenes/awake-sang-light.svg",
+    );
+  });
+
+  it("SCENE_PATHS lists every pose, period and family once", () => {
+    expect(SCENE_PATHS).toHaveLength(
+      SCENE_POSES.length * DAY_PERIODS.length * ART_FAMILIES.length,
+    );
+    expect(SCENE_PATHS).toHaveLength(24);
+    expect(new Set(SCENE_PATHS).size).toBe(24);
+    expect(SCENE_PATHS).toContain("/art/scenes/awake-chieu-dark.svg");
+  });
+});
+
+describe("greeting", () => {
+  it("greets by period", () => {
+    expect(greeting("sang")).toBe("Chào buổi sáng");
+    expect(greeting("trua")).toBe("Chào buổi trưa");
+    expect(greeting("chieu")).toBe("Chào buổi chiều");
+    expect(greeting("toi")).toBe("Chào buổi tối");
+  });
+});
+
+describe("sceneVisible", () => {
+  const src = "/art/scenes/awake-trua-light.svg";
+
+  it("shows a scene that has not failed", () => {
+    expect(sceneVisible(src, null)).toBe(true);
+    expect(sceneVisible(src, "/art/scenes/sleep-toi-light.svg")).toBe(true);
+  });
+
+  it("hides the scene whose file failed to load", () => {
+    expect(sceneVisible(src, src)).toBe(false);
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/rules/art.test.ts 2>&1 | grep -E "Error|Test Files|Tests "`
Expected: `Error: Cannot find module './art' imported from …/lib/rules/art.test.ts`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add lib/rules/art.test.ts
git commit -m "test(art): rules for the scene and the art family" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Viết luật (patch 2)**

```diff
diff --git a/lib/rules/art.ts b/lib/rules/art.ts
new file mode 100644
index 0000000..eb0226d
--- /dev/null
+++ b/lib/rules/art.ts
@@ -0,0 +1,75 @@
+import { VN_TZ } from "./time";
+
+// Spec 2026-12-24 §3.3: one set of pictures for the five light themes, one
+// for Tối, one for Ban đêm.
+export const ART_FAMILIES = ["light", "dark", "night"] as const;
+export type ArtFamily = (typeof ART_FAMILIES)[number];
+
+// Spec §3.2. The names are the ones in the scene file names.
+export const DAY_PERIODS = ["sang", "trua", "chieu", "toi"] as const;
+export type DayPeriod = (typeof DAY_PERIODS)[number];
+
+export const SCENE_POSES = ["awake", "sleep"] as const;
+export type ScenePose = (typeof SCENE_POSES)[number];
+
+// The value of <html data-theme>. Anything unknown draws the light pictures.
+export function artFamily(theme: string | undefined): ArtFamily {
+  return theme === "dark" || theme === "night" ? theme : "light";
+}
+
+const hourFormat = new Intl.DateTimeFormat("en-GB", {
+  timeZone: VN_TZ,
+  hour: "2-digit",
+  hourCycle: "h23",
+});
+
+// Spec §3.2: sáng 05:00–10:59, trưa 11:00–13:59, chiều 14:00–17:59, tối the rest.
+export function dayPeriod(now: Date): DayPeriod {
+  const hour = Number(hourFormat.format(now));
+  if (hour >= 5 && hour < 11) return "sang";
+  if (hour >= 11 && hour < 14) return "trua";
+  if (hour >= 14 && hour < 18) return "chieu";
+  return "toi";
+}
+
+// Spec R7: the sleeping picture while any sleep log is running, whatever
+// else runs beside it.
+export function scenePose(
+  logs: readonly { type: string; ended_at: string | null }[],
+): ScenePose {
+  return logs.some((log) => log.type === "sleep" && log.ended_at === null)
+    ? "sleep"
+    : "awake";
+}
+
+export function sceneSrc(
+  pose: ScenePose,
+  period: DayPeriod,
+  family: ArtFamily,
+): string {
+  return `/art/scenes/${pose}-${period}-${family}.svg`;
+}
+
+// Every scene file, for the service worker's list and the file check.
+export const SCENE_PATHS: string[] = SCENE_POSES.flatMap((pose) =>
+  DAY_PERIODS.flatMap((period) =>
+    ART_FAMILIES.map((family) => sceneSrc(pose, period, family)),
+  ),
+);
+
+const GREETING: Record<DayPeriod, string> = {
+  sang: "Chào buổi sáng",
+  trua: "Chào buổi trưa",
+  chieu: "Chào buổi chiều",
+  toi: "Chào buổi tối",
+};
+
+export function greeting(period: DayPeriod): string {
+  return GREETING[period];
+}
+
+// Spec R100: a scene whose file failed to load is not drawn again until the
+// source changes.
+export function sceneVisible(src: string, failedSrc: string | null): boolean {
+  return src !== failedSrc;
+}
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/rules/art.test.ts 2>&1 | grep -E "Test Files|Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  15 passed (15)`.

```bash
git add lib/rules/art.ts
git commit -m "feat(art): rules for the scene and the art family" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 2: 24 tệp cảnh và service worker (spec R1, R6)

**Files:**

- Create: `public/art/scenes/` (24 tệp, chép từ `docs/blueprint/art-src/app/scenes/`)
- Modify: `sw/sw.template.js`
- Modify: `scripts/sw.test.ts`
- Test: `scripts/art-scenes.test.ts`

**Interfaces:**

- Consumes: `SCENE_PATHS` (Task 1).
- Produces: tệp `/art/scenes/{pose}-{period}-{family}.svg`; hằng `ART` trong service worker; mọi yêu cầu GET cùng gốc tới `/art/…` được trả theo kiểu cache trước.

- [x] **Step 1: Viết test cho tệp cảnh (patch 3)**

```diff
diff --git a/scripts/art-scenes.test.ts b/scripts/art-scenes.test.ts
new file mode 100644
index 0000000..fdf33ac
--- /dev/null
+++ b/scripts/art-scenes.test.ts
@@ -0,0 +1,33 @@
+import { readdirSync, readFileSync } from "node:fs";
+import { describe, expect, it } from "vitest";
+import { SCENE_PATHS } from "@/lib/rules/art";
+
+const DIR = "public/art/scenes";
+
+// Spec 2026-12-24 R1 and R6: the 24 scene files, and the same 24 in the
+// service worker's list so each one opens offline.
+describe("scene files", () => {
+  it("public/art/scenes holds exactly the 24 scenes", () => {
+    expect(readdirSync(DIR).sort()).toEqual(
+      SCENE_PATHS.map((path) => path.replace("/art/scenes/", "")).sort(),
+    );
+  });
+
+  it("every scene is an SVG drawn on 390 by 340, with no bottom fade", () => {
+    for (const name of readdirSync(DIR)) {
+      const svg = readFileSync(`${DIR}/${name}`, "utf8");
+      expect(svg.startsWith("<svg"), name).toBe(true);
+      expect(svg, name).toContain('viewBox="0 0 390 340"');
+      // The app fades the bottom with a CSS mask (spec R17).
+      expect(svg, name).not.toContain('id="bottom"');
+    }
+  });
+
+  it("the service worker lists the same 24 paths", () => {
+    const template = readFileSync("sw/sw.template.js", "utf8");
+    const listed = template.match(/"\/art\/scenes\/[^"]+"/g) ?? [];
+    expect(listed.map((quoted) => quoted.slice(1, -1)).sort()).toEqual(
+      [...SCENE_PATHS].sort(),
+    );
+  });
+});
```

- [x] **Step 2: Thêm test cho service worker (patch 4)**

`fakeCaches` nhận thêm tập URL mà `cache.add()` từ chối, để dựng được cảnh "một tệp tải lỗi lúc cài".

```diff
diff --git a/scripts/sw.test.ts b/scripts/sw.test.ts
index 82f33c1..3aeae2c 100644
--- a/scripts/sw.test.ts
+++ b/scripts/sw.test.ts
@@ -13,7 +13,8 @@ function pageHtml(url: string): string {
   return `<script src="/_next/static/chunks${url}.js"></script>`;
 }
 
-function fakeCaches() {
+// `failing`: the URLs cache.add() rejects, as a file that cannot be fetched.
+function fakeCaches(failing: ReadonlySet<string>) {
   const stores = new Map<string, Map<string, Response>>();
   const keyOf = (input: string | Request) =>
     typeof input === "string"
@@ -29,6 +30,7 @@ function fakeCaches() {
         store.set(keyOf(input), response);
       },
       add: vi.fn(async (url: string) => {
+        if (failing.has(url)) throw new TypeError("Failed to fetch");
         store.set(keyOf(url), new Response(pageHtml(url)));
       }),
       addAll: vi.fn(async (urls: string[]) => {
@@ -47,9 +49,12 @@ function fakeCaches() {
   };
 }
 
-function loadWorker(fetchImpl: (request: Request) => Promise<Response>) {
+function loadWorker(
+  fetchImpl: (request: Request) => Promise<Response>,
+  failing: ReadonlySet<string> = new Set(),
+) {
   const listeners: Record<string, Listener> = {};
-  const caches = fakeCaches();
+  const caches = fakeCaches(failing);
   const windowClient = {
     focus: vi.fn(async () => undefined),
     navigate: vi.fn(async () => undefined),
@@ -172,6 +177,41 @@ describe("service worker", () => {
     expect(await get(`${ORIGIN}/api/x`, "POST")).toBeUndefined();
   });
 
+  // Spec 2026-12-24 R6: the scenes of the home page.
+  it("install keeps the scenes, and one that fails does not stop the install", async () => {
+    const { listeners, caches, self } = loadWorker(
+      async () => new Response(),
+      new Set(["/art/scenes/sleep-toi-night.svg"]),
+    );
+    await dispatch(listeners.install, {});
+    const store = caches.stores.get("be-yeu-test")!;
+    expect(store.has("/art/scenes/awake-sang-light.svg")).toBe(true);
+    expect(store.has("/art/scenes/sleep-toi-dark.svg")).toBe(true);
+    expect(store.has("/art/scenes/sleep-toi-night.svg")).toBe(false);
+    // A scene is not a page: nothing is read out of it.
+    expect(
+      [...store.keys()].some((key) =>
+        key.startsWith("/_next/static/chunks/art"),
+      ),
+    ).toBe(false);
+    expect(self.skipWaiting).toHaveBeenCalled();
+  });
+
+  it("scenes are cache-first", async () => {
+    const network = vi.fn(async () => new Response("<svg/>", { status: 200 }));
+    const { listeners } = loadWorker(network);
+    const get = (path: string) =>
+      dispatch(listeners.fetch, {
+        request: { method: "GET", url: `${ORIGIN}${path}`, mode: "no-cors" },
+      });
+    expect(await (await get("/art/scenes/awake-trua-light.svg"))!.text()).toBe(
+      "<svg/>",
+    );
+    await get("/art/scenes/awake-trua-light.svg");
+    expect(network).toHaveBeenCalledTimes(1);
+    expect(await get("/content/vaccines.vi.json")).toBeUndefined();
+  });
+
   it("push always shows a notification, even with a broken payload", async () => {
     const { listeners, self } = loadWorker(async () => new Response());
     await dispatch(listeners.push, {
```

- [x] **Step 3: Chạy để thấy test đỏ**

Run: `bunx vitest run scripts/art-scenes.test.ts scripts/sw.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: năm dòng `×` ("public/art/scenes holds exactly the 24 scenes", "every scene is an SVG drawn on 390 by 340, with no bottom fade", "the service worker lists the same 24 paths", "install keeps the scenes, and one that fails does not stop the install", "scenes are cache-first"), `Test Files  2 failed (2)`, `Tests  5 failed | 6 passed (11)`.

```bash
git add scripts/art-scenes.test.ts scripts/sw.test.ts
git commit -m "test(art): the 24 scenes and the service worker's list" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Chép 24 tệp cảnh**

```bash
mkdir -p public/art/scenes && cp docs/blueprint/art-src/app/scenes/*.svg public/art/scenes/
```

Run: `ls public/art/scenes | wc -l`
Expected: `24`.

- [x] **Step 5: Sửa service worker (patch 5)**

Cảnh được lưu chung một lượt với các trang, nhưng không nằm trong vòng đọc trang để tìm tệp tĩnh: một tệp SVG không phải là trang.

```diff
diff --git a/sw/sw.template.js b/sw/sw.template.js
index e04940a..257193b 100644
--- a/sw/sw.template.js
+++ b/sw/sw.template.js
@@ -45,6 +45,33 @@ const GUIDES = [
   "/bong-be",
   "/phat-trien",
 ];
+// Spec 2026-12-24 R6: the 24 scenes of the home page (lib/rules/art.ts, SCENE_PATHS).
+const ART = [
+  "/art/scenes/awake-sang-light.svg",
+  "/art/scenes/awake-sang-dark.svg",
+  "/art/scenes/awake-sang-night.svg",
+  "/art/scenes/awake-trua-light.svg",
+  "/art/scenes/awake-trua-dark.svg",
+  "/art/scenes/awake-trua-night.svg",
+  "/art/scenes/awake-chieu-light.svg",
+  "/art/scenes/awake-chieu-dark.svg",
+  "/art/scenes/awake-chieu-night.svg",
+  "/art/scenes/awake-toi-light.svg",
+  "/art/scenes/awake-toi-dark.svg",
+  "/art/scenes/awake-toi-night.svg",
+  "/art/scenes/sleep-sang-light.svg",
+  "/art/scenes/sleep-sang-dark.svg",
+  "/art/scenes/sleep-sang-night.svg",
+  "/art/scenes/sleep-trua-light.svg",
+  "/art/scenes/sleep-trua-dark.svg",
+  "/art/scenes/sleep-trua-night.svg",
+  "/art/scenes/sleep-chieu-light.svg",
+  "/art/scenes/sleep-chieu-dark.svg",
+  "/art/scenes/sleep-chieu-night.svg",
+  "/art/scenes/sleep-toi-light.svg",
+  "/art/scenes/sleep-toi-dark.svg",
+  "/art/scenes/sleep-toi-night.svg",
+];
 const FALLBACK_TITLE = "Kim Bun có thông báo mới";
 
 function staticAssets(html) {
@@ -57,7 +84,10 @@ self.addEventListener("install", (event) => {
       const cache = await caches.open(CACHE);
       await cache.addAll(SHELL);
       const optional = [...PAGES, ...GUIDES];
-      await Promise.allSettled(optional.map((url) => cache.add(url)));
+      // The scenes are kept too, but they are not pages: nothing is read out of them below.
+      await Promise.allSettled(
+        [...optional, ...ART].map((url) => cache.add(url)),
+      );
       const assets = [];
       for (const url of ["/", "/offline", ...optional]) {
         const page = await cache.match(url);
@@ -117,7 +147,10 @@ self.addEventListener("fetch", (event) => {
   // Supabase and every other host go straight to the network.
   if (url.origin !== self.location.origin) return;
   if (request.mode === "navigate") event.respondWith(networkFirst(request));
-  else if (url.pathname.startsWith("/_next/static/"))
+  else if (
+    url.pathname.startsWith("/_next/static/") ||
+    url.pathname.startsWith("/art/")
+  )
     event.respondWith(cacheFirst(request));
 });
 
```

- [x] **Step 6: Chạy để thấy test xanh**

Run: `bunx vitest run scripts/art-scenes.test.ts scripts/sw.test.ts scripts/build-sw.test.ts 2>&1 | grep -E "Test Files|Tests "`
Expected: `Test Files  3 passed (3)`, `Tests  13 passed (13)`.

```bash
git add public/art/scenes sw/sw.template.js
git commit -m "feat(art): the 24 scenes, kept by the service worker" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 3: 21 icon màu thành một module (spec R2, R3)

**Files:**

- Create: `content/art/icons/` (42 tệp, chép từ `docs/blueprint/art-src/app/icons/`)
- Create: `scripts/build-art.ts`
- Create: `lib/art/iconMarkup.ts` (do script ghi ra, không viết tay)
- Test: `scripts/build-art.test.ts`

**Interfaces:**

- Consumes: không có.
- Produces:
  - `scripts/build-art.ts`: `ART_ICON_ORDER` (21 tên), `iconMarkup(svg: string): string`, `buildIconModule(dir: string): string`; lệnh `bun scripts/build-art.ts`.
  - `lib/art/iconMarkup.ts`: `ART_ICON_NAMES` (21 tên, cùng thứ tự), `type ArtIconName`, `type ArtIconMarkup = { light: string; night: string }`, `ART_ICON_MARKUP: Record<ArtIconName, ArtIconMarkup>`. Trong mỗi chuỗi, mọi id là `__ID__-<tên>`.

- [x] **Step 1: Viết test (patch 6)**

```diff
diff --git a/scripts/build-art.test.ts b/scripts/build-art.test.ts
new file mode 100644
index 0000000..ef49441
--- /dev/null
+++ b/scripts/build-art.test.ts
@@ -0,0 +1,80 @@
+import { readdirSync, readFileSync } from "node:fs";
+import { describe, expect, it } from "vitest";
+import { ART_ICON_MARKUP, ART_ICON_NAMES } from "@/lib/art/iconMarkup";
+import { ART_ICON_ORDER, buildIconModule, iconMarkup } from "./build-art";
+
+const DIR = "content/art/icons";
+
+describe("iconMarkup", () => {
+  it("keeps the inside of the file and gives every id a slot", () => {
+    expect(
+      iconMarkup(
+        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="a"><stop offset="0" stop-color="#FF8FA3"/></linearGradient></defs><path d="M1 2" fill="url(#a)"/></svg>\n',
+      ),
+    ).toBe(
+      '<defs><linearGradient id="__ID__-a"><stop offset="0" stop-color="#FF8FA3"/></linearGradient></defs><path d="M1 2" fill="url(#__ID__-a)"/>',
+    );
+  });
+
+  it("refuses a file that is not one SVG element", () => {
+    expect(() => iconMarkup("<p>hello</p>")).toThrow("not an SVG file");
+  });
+});
+
+// Spec 2026-12-24 R2 and R3.
+describe("art icons", () => {
+  it("content/art/icons holds a light and a night file for each of the 21 icons", () => {
+    expect(readdirSync(DIR).sort()).toEqual(
+      ART_ICON_ORDER.flatMap((name) => [
+        `${name}.night.svg`,
+        `${name}.svg`,
+      ]).sort(),
+    );
+    expect(ART_ICON_ORDER).toHaveLength(21);
+  });
+
+  it("lib/art/iconMarkup.ts is what the script writes from those files", () => {
+    expect(readFileSync("lib/art/iconMarkup.ts", "utf8")).toBe(
+      buildIconModule(DIR),
+    );
+  });
+
+  it("the module lists the icons in the spec's order", () => {
+    expect(ART_ICON_NAMES).toEqual([
+      "feed",
+      "bottle",
+      "sleep",
+      "diaper",
+      "pump",
+      "tummy",
+      "med",
+      "temp",
+      "solids",
+      "water",
+      "bath",
+      "note",
+      "symptom",
+      "growth",
+      "vaccine",
+      "milestone",
+      "memory",
+      "stats",
+      "noise",
+      "music",
+      "holding",
+    ]);
+  });
+
+  it("every icon has light and night markup, with no bare id left", () => {
+    for (const name of ART_ICON_NAMES) {
+      const { light, night } = ART_ICON_MARKUP[name];
+      for (const markup of [light, night]) {
+        expect(markup, name).not.toContain("<svg");
+        expect(markup, name).not.toMatch(/id="(?!__ID__-)/);
+        expect(markup, name).not.toMatch(/url\(#(?!__ID__-)/);
+        expect(markup.length, name).toBeGreaterThan(100);
+      }
+      expect(night, name).not.toBe(light);
+    }
+  });
+});
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run scripts/build-art.test.ts 2>&1 | grep -E "Error|Test Files|Tests "`
Expected: `Error: Cannot find package '@/lib/art/iconMarkup' imported from …/scripts/build-art.test.ts`, `Test Files  1 failed (1)`, `Tests  no tests`.

```bash
git add scripts/build-art.test.ts
git commit -m "test(art): the art icons as a generated module" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Chép 42 tệp icon**

`scripts/copy-content.ts` chỉ chép các tệp `*.vi.json` nằm ngay trong `content/`, nên thư mục con này không bị đưa ra `public/content/`.

```bash
mkdir -p content/art/icons && cp docs/blueprint/art-src/app/icons/*.svg content/art/icons/
```

Run: `ls content/art/icons | wc -l`
Expected: `42`.

- [x] **Step 4: Viết script (patch 7)**

Chuỗi được ghi trong nháy đơn và mỗi chuỗi nằm trên dòng riêng dưới khóa của nó, vì đó là cách prettier để lại một chuỗi dài chứa nhiều nháy kép; nhờ vậy tệp sinh ra không đổi khi có ai chạy prettier lên nó.

```diff
diff --git a/scripts/build-art.ts b/scripts/build-art.ts
new file mode 100644
index 0000000..adb0804
--- /dev/null
+++ b/scripts/build-art.ts
@@ -0,0 +1,77 @@
+import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
+import { join } from "node:path";
+
+// Spec 2026-12-24 §3.4: the 21 art icons, in the order the app lists them.
+export const ART_ICON_ORDER = [
+  "feed",
+  "bottle",
+  "sleep",
+  "diaper",
+  "pump",
+  "tummy",
+  "med",
+  "temp",
+  "solids",
+  "water",
+  "bath",
+  "note",
+  "symptom",
+  "growth",
+  "vaccine",
+  "milestone",
+  "memory",
+  "stats",
+  "noise",
+  "music",
+  "holding",
+] as const;
+
+// ArtIcon replaces the slot with an id of its own, so two icons on one page
+// never share a gradient.
+const ID_SLOT = "__ID__";
+
+// The inside of one icon file, every id and every reference to it prefixed
+// with the slot.
+export function iconMarkup(svg: string): string {
+  const match = /^<svg[^>]*>([\s\S]*)<\/svg>\s*$/.exec(svg);
+  if (!match) throw new Error("not an SVG file");
+  return match[1]
+    .replace(/id="([^"]+)"/g, `id="${ID_SLOT}-$1"`)
+    .replace(/url\(#([^)]+)\)/g, `url(#${ID_SLOT}-$1)`);
+}
+
+// Single quotes: the markup is full of double quotes and has none of these.
+function quoted(text: string): string {
+  if (text.includes("'") || text.includes("\\") || text.includes("\n"))
+    throw new Error("icon markup has a quote, a backslash or a line break");
+  return `'${text}'`;
+}
+
+// The text of lib/art/iconMarkup.ts, laid out the way prettier leaves it.
+export function buildIconModule(dir: string): string {
+  const read = (file: string) =>
+    quoted(iconMarkup(readFileSync(join(dir, file), "utf8")));
+  const names = ART_ICON_ORDER.map((name) => `  "${name}",\n`).join("");
+  const entries = ART_ICON_ORDER.map(
+    (name) =>
+      `  ${name}: {\n` +
+      `    light:\n      ${read(`${name}.svg`)},\n` +
+      `    night:\n      ${read(`${name}.night.svg`)},\n` +
+      "  },\n",
+  ).join("");
+  return (
+    "// Generated by scripts/build-art.ts from content/art/icons/. Do not edit:\n" +
+    "// change the SVG files, then run `bun scripts/build-art.ts`.\n" +
+    `export const ART_ICON_NAMES = [\n${names}] as const;\n` +
+    "export type ArtIconName = (typeof ART_ICON_NAMES)[number];\n" +
+    "export type ArtIconMarkup = { light: string; night: string };\n\n" +
+    "// The inside of each icon's <svg>; __ID__ is filled per instance by ArtIcon.\n" +
+    `export const ART_ICON_MARKUP: Record<ArtIconName, ArtIconMarkup> = {\n${entries}};\n`
+  );
+}
+
+if (process.argv[1]?.endsWith("build-art.ts")) {
+  mkdirSync("lib/art", { recursive: true });
+  writeFileSync("lib/art/iconMarkup.ts", buildIconModule("content/art/icons"));
+  console.log(`lib/art/iconMarkup.ts written (${ART_ICON_ORDER.length} icons)`);
+}
```

- [x] **Step 5: Sinh module**

Run: `bun scripts/build-art.ts && wc -c < lib/art/iconMarkup.ts`
Expected: `lib/art/iconMarkup.ts written (21 icons)`, rồi `36106`.

- [x] **Step 6: Chạy để thấy test xanh**

Run: `bunx vitest run scripts/build-art.test.ts scripts/copy-content.test.ts 2>&1 | grep -E "Test Files|Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  7 passed (7)`.

```bash
git add content/art/icons scripts/build-art.ts lib/art/iconMarkup.ts
git commit -m "feat(art): the 21 art icons as a generated module" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 4: `useArtFamily` và `ArtIcon` (spec R4, R5)

**Files:**

- Create: `lib/hooks/useArtFamily.ts`
- Create: `components/ui/ArtIcon.tsx`
- Test: `lib/hooks/useArtFamily.test.ts`
- Test: `components/ui/articon.test.tsx`

**Interfaces:**

- Consumes: `artFamily`, `ArtFamily` (Task 1); `ART_ICON_MARKUP`, `ArtIconName` (Task 3).
- Produces:
  - `artFamilyStore: { subscribe(onChange: () => void): () => void; getSnapshot(): ArtFamily; getServerSnapshot(): ArtFamily }`
  - `useArtFamily(): ArtFamily`
  - `ArtIcon(props: { name: ArtIconName; size: number; className?: string })`
  - `ArtIconView(props: { name: ArtIconName; size: number; family: ArtFamily; id: string; className?: string })`, để test và trang fixture vẽ được một họ cụ thể.

- [x] **Step 1: Viết test của hook (patch 8)**

Môi trường test không có DOM, nên `document` và `MutationObserver` là đồ thế thân gắn bằng `vi.stubGlobal`; chỉ có chúng là giả, còn `artFamily` là hàm thật.

```diff
diff --git a/lib/hooks/useArtFamily.test.ts b/lib/hooks/useArtFamily.test.ts
new file mode 100644
index 0000000..1f7646c
--- /dev/null
+++ b/lib/hooks/useArtFamily.test.ts
@@ -0,0 +1,52 @@
+import { afterEach, describe, expect, it, vi } from "vitest";
+import { artFamilyStore } from "./useArtFamily";
+
+afterEach(() => vi.unstubAllGlobals());
+
+// Spec 2026-12-24 R4. No DOM here: <html> and MutationObserver are stand-ins.
+describe("artFamilyStore", () => {
+  it("is light where there is no document", () => {
+    expect(artFamilyStore.getServerSnapshot()).toBe("light");
+  });
+
+  it("reads the family from <html data-theme>", () => {
+    const html = { dataset: { theme: "night" } as { theme?: string } };
+    vi.stubGlobal("document", { documentElement: html });
+    expect(artFamilyStore.getSnapshot()).toBe("night");
+    html.dataset.theme = "lavender";
+    expect(artFamilyStore.getSnapshot()).toBe("light");
+    html.dataset.theme = "dark";
+    expect(artFamilyStore.getSnapshot()).toBe("dark");
+    delete html.dataset.theme;
+    expect(artFamilyStore.getSnapshot()).toBe("light");
+  });
+
+  it("follows data-theme and stops when unsubscribed", () => {
+    const html = { dataset: {} };
+    const observe = vi.fn();
+    const disconnect = vi.fn();
+    let changed: (() => void) | undefined;
+    vi.stubGlobal("document", { documentElement: html });
+    vi.stubGlobal(
+      "MutationObserver",
+      class {
+        constructor(callback: () => void) {
+          changed = callback;
+        }
+        observe = observe;
+        disconnect = disconnect;
+      },
+    );
+    const onChange = vi.fn();
+    const stop = artFamilyStore.subscribe(onChange);
+    expect(observe).toHaveBeenCalledWith(html, {
+      attributes: true,
+      attributeFilter: ["data-theme"],
+    });
+    changed!();
+    expect(onChange).toHaveBeenCalledTimes(1);
+    expect(disconnect).not.toHaveBeenCalled();
+    stop();
+    expect(disconnect).toHaveBeenCalledTimes(1);
+  });
+});
```

- [x] **Step 2: Viết test của `ArtIcon` (patch 9)**

```diff
diff --git a/components/ui/articon.test.tsx b/components/ui/articon.test.tsx
new file mode 100644
index 0000000..e41ab8f
--- /dev/null
+++ b/components/ui/articon.test.tsx
@@ -0,0 +1,55 @@
+import { renderToStaticMarkup } from "react-dom/server";
+import { describe, expect, it } from "vitest";
+import { ART_ICON_MARKUP } from "@/lib/art/iconMarkup";
+import { ArtIcon, ArtIconView } from "./ArtIcon";
+
+// Spec 2026-12-24 R5.
+describe("ArtIcon", () => {
+  it("draws a decorative 64 by 64 picture at the given size", () => {
+    const html = renderToStaticMarkup(<ArtIcon name="feed" size={38} />);
+    expect(html).toMatch(/^<svg /);
+    expect(html).toContain('viewBox="0 0 64 64"');
+    expect(html).toContain('width="38"');
+    expect(html).toContain('height="38"');
+    expect(html).toContain('aria-hidden="true"');
+    expect(html).not.toContain("__ID__");
+  });
+
+  it("gives two icons on one page ids of their own", () => {
+    const html = renderToStaticMarkup(
+      <>
+        <ArtIcon name="feed" size={24} />
+        <ArtIcon name="feed" size={24} />
+      </>,
+    );
+    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
+    expect(ids.length).toBeGreaterThan(1);
+    expect(new Set(ids).size).toBe(ids.length);
+    for (const id of ids) expect(id).toMatch(/^[A-Za-z][A-Za-z0-9]*-[a-z]$/);
+    // Every reference points at an id that is on the page.
+    for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g))
+      expect(ids).toContain(ref);
+  });
+
+  it("draws the light markup for the light and dark families", () => {
+    const light = ART_ICON_MARKUP.sleep.light.replaceAll("__ID__", "x");
+    for (const family of ["light", "dark"] as const)
+      expect(
+        renderToStaticMarkup(
+          <ArtIconView name="sleep" size={36} family={family} id="x" />,
+        ),
+      ).toContain(light);
+  });
+
+  it("draws the night markup for Ban đêm", () => {
+    const html = renderToStaticMarkup(
+      <ArtIconView name="sleep" size={36} family="night" id="x" />,
+    );
+    expect(html).toContain(
+      ART_ICON_MARKUP.sleep.night.replaceAll("__ID__", "x"),
+    );
+    expect(html).not.toContain(
+      ART_ICON_MARKUP.sleep.light.replaceAll("__ID__", "x"),
+    );
+  });
+});
```

- [x] **Step 3: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/hooks/useArtFamily.test.ts components/ui/articon.test.tsx 2>&1 | grep -E "Error|Test Files|Tests "`
Expected: `Error: Cannot find module './useArtFamily' …`, `Error: Cannot find module './ArtIcon' …`, `Test Files  2 failed (2)`, `Tests  no tests`.

```bash
git add lib/hooks/useArtFamily.test.ts components/ui/articon.test.tsx
git commit -m "test(art): ArtIcon and the art family hook" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 4: Viết hook (patch 10)**

`useSyncExternalStore` chứ không phải `useState` rồi `useEffect` (cách của `useNightMode`): lần vẽ đầu tiên trên trình duyệt đã đúng họ, nên Ban đêm không nháy icon sáng.

```diff
diff --git a/lib/hooks/useArtFamily.ts b/lib/hooks/useArtFamily.ts
new file mode 100644
index 0000000..3c553d0
--- /dev/null
+++ b/lib/hooks/useArtFamily.ts
@@ -0,0 +1,30 @@
+"use client";
+
+import { useSyncExternalStore } from "react";
+import { artFamily, type ArtFamily } from "@/lib/rules/art";
+
+// Spec 2026-12-24 R4. applyTheme() (schedule tick, system change, settings)
+// rewrites <html data-theme>; the pictures follow it.
+export const artFamilyStore = {
+  subscribe(onChange: () => void): () => void {
+    const observer = new MutationObserver(onChange);
+    observer.observe(document.documentElement, {
+      attributes: true,
+      attributeFilter: ["data-theme"],
+    });
+    return () => observer.disconnect();
+  },
+  getSnapshot: (): ArtFamily =>
+    artFamily(document.documentElement.dataset.theme),
+  getServerSnapshot: (): ArtFamily => "light",
+};
+
+// The family is right on the first client render, so Ban đêm never flashes a
+// light picture: no state set from an effect.
+export function useArtFamily(): ArtFamily {
+  return useSyncExternalStore(
+    artFamilyStore.subscribe,
+    artFamilyStore.getSnapshot,
+    artFamilyStore.getServerSnapshot,
+  );
+}
```

- [x] **Step 5: Viết `ArtIcon` (patch 11)**

```diff
diff --git a/components/ui/ArtIcon.tsx b/components/ui/ArtIcon.tsx
new file mode 100644
index 0000000..56a59d2
--- /dev/null
+++ b/components/ui/ArtIcon.tsx
@@ -0,0 +1,57 @@
+"use client";
+
+import { useId } from "react";
+import { ART_ICON_MARKUP, type ArtIconName } from "@/lib/art/iconMarkup";
+import { useArtFamily } from "@/lib/hooks/useArtFamily";
+import type { ArtFamily } from "@/lib/rules/art";
+
+// Spec 2026-12-24 R5: one art icon. Ban đêm has its own amber drawing; Tối
+// keeps the colours of the light themes.
+export function ArtIconView({
+  name,
+  size,
+  family,
+  id,
+  className,
+}: {
+  name: ArtIconName;
+  size: number;
+  family: ArtFamily;
+  // Prefix of this instance's gradient ids: letters and digits only.
+  id: string;
+  className?: string;
+}) {
+  const markup = ART_ICON_MARKUP[name][family === "night" ? "night" : "light"];
+  return (
+    <svg
+      viewBox="0 0 64 64"
+      width={size}
+      height={size}
+      aria-hidden="true"
+      className={className}
+      dangerouslySetInnerHTML={{ __html: markup.replaceAll("__ID__", id) }}
+    />
+  );
+}
+
+export function ArtIcon({
+  name,
+  size,
+  className,
+}: {
+  name: ArtIconName;
+  size: number;
+  className?: string;
+}) {
+  // useId's punctuation differs between React versions; an id starts with a letter.
+  const id = `ai${useId().replace(/[^A-Za-z0-9]/g, "")}`;
+  return (
+    <ArtIconView
+      name={name}
+      size={size}
+      family={useArtFamily()}
+      id={id}
+      className={className}
+    />
+  );
+}
```

- [x] **Step 6: Chạy để thấy test xanh**

Run: `bunx vitest run lib/hooks/useArtFamily.test.ts components/ui/articon.test.tsx 2>&1 | grep -E "Test Files|Tests "`
Expected: `Test Files  2 passed (2)`, `Tests  7 passed (7)`.

```bash
git add lib/hooks/useArtFamily.ts components/ui/ArtIcon.tsx
git commit -m "feat(art): ArtIcon and the art family hook" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

### Task 5: Mỗi loại ghi có icon màu của nó; kiểm cuối (spec R8)

**Files:**

- Modify: `lib/ui/categories.ts`
- Modify: `lib/ui/categories.test.ts`

**Interfaces:**

- Consumes: `ArtIconName`, `ART_ICON_NAMES` (Task 3).
- Produces: `ART_FOR_LOG: Record<LogType, ArtIconName>`; mọi phần tử của `CATEGORIES` và kết quả của `categoryOf` có thêm `art: ArtIconName` (loại lạ: `"note"`).

- [x] **Step 1: Sửa test (patch 12)**

Test cũ so `CATEGORIES` với đúng ba trường `token`, `icon`, `label`; nó được giữ, chỉ bỏ trường `art` mới ra trước khi so, và thêm một test riêng cho `art`.

```diff
diff --git a/lib/ui/categories.test.ts b/lib/ui/categories.test.ts
index 8daf54f..f7b5436 100644
--- a/lib/ui/categories.test.ts
+++ b/lib/ui/categories.test.ts
@@ -1,6 +1,8 @@
 import { describe, expect, it } from "vitest";
+import { ART_ICON_NAMES } from "@/lib/art/iconMarkup";
 import { LOG_TYPES } from "@/lib/rules/logDetails";
 import {
+  ART_FOR_LOG,
   CATEGORIES,
   CATEGORY_CHIP,
   CATEGORY_RUNNING,
@@ -17,7 +19,13 @@ describe("log categories", () => {
   });
 
   it("uses the spec's token, icon and label for each type", () => {
-    expect(CATEGORIES).toEqual({
+    const withoutArt = Object.fromEntries(
+      Object.entries(CATEGORIES).map(([type, { art: _art, ...rest }]) => [
+        type,
+        rest,
+      ]),
+    );
+    expect(withoutArt).toEqual({
       breast: { token: "cat-feed", icon: "heart", label: "Bú mẹ" },
       bottle: { token: "cat-bottle", icon: "bottle", label: "Bú bình" },
       sleep: { token: "cat-sleep", icon: "moon", label: "Ngủ" },
@@ -34,13 +42,38 @@ describe("log categories", () => {
     });
   });
 
+  // Spec 2026-12-24 R8.
+  it("gives every log type its art icon", () => {
+    expect(ART_FOR_LOG).toEqual({
+      breast: "feed",
+      bottle: "bottle",
+      sleep: "sleep",
+      diaper: "diaper",
+      pump: "pump",
+      tummy: "tummy",
+      medicine: "med",
+      temperature: "temp",
+      solids: "solids",
+      water: "water",
+      bath: "bath",
+      note: "note",
+      symptom: "symptom",
+    });
+    for (const type of LOG_TYPES) {
+      expect(CATEGORIES[type].art, type).toBe(ART_FOR_LOG[type]);
+      expect(ART_ICON_NAMES).toContain(ART_FOR_LOG[type]);
+    }
+  });
+
   it("categoryOf falls back to a neutral category for an unknown type", () => {
     expect(categoryOf("sleep")).toBe(CATEGORIES.sleep);
     expect(categoryOf("vaccine")).toEqual({
       token: "cat-med",
       icon: "doc",
+      art: "note",
       label: "Bản ghi",
     });
+    expect(categoryOf("sleep").art).toBe("sleep");
     expect(categoryOf("toString").label).toBe("Bản ghi");
   });
 
```

- [x] **Step 2: Chạy để thấy test đỏ**

Run: `bunx vitest run lib/ui/categories.test.ts 2>&1 | grep -E "^ +×|Test Files|^ +Tests "`
Expected: hai dòng `×` ("gives every log type its art icon", "categoryOf falls back to a neutral category for an unknown type"), `Test Files  1 failed (1)`, `Tests  2 failed | 10 passed (12)`.

```bash
git add lib/ui/categories.test.ts
git commit -m "test(art): every log type names its art icon" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 3: Sửa `categories.ts` (patch 13)**

`categoryOf("sleep")` vẫn trả đúng đối tượng `CATEGORIES.sleep` (test cũ so bằng `toBe`), nên `art` nằm ngay trên từng phần tử của `CATEGORIES`.

```diff
diff --git a/lib/ui/categories.ts b/lib/ui/categories.ts
index eb4c6be..71042a4 100644
--- a/lib/ui/categories.ts
+++ b/lib/ui/categories.ts
@@ -1,37 +1,69 @@
+import type { ArtIconName } from "@/lib/art/iconMarkup";
 import type { LogType } from "@/lib/rules/logDetails";
 import type { IconName } from "./icons";
 import type { TokenName } from "./tokens";
 
 export type CategoryToken = Extract<TokenName, `cat-${string}`>;
 
-export const CATEGORIES: Record<
-  LogType,
-  { token: CategoryToken; icon: IconName; label: string }
-> = {
-  breast: { token: "cat-feed", icon: "heart", label: "Bú mẹ" },
-  bottle: { token: "cat-bottle", icon: "bottle", label: "Bú bình" },
-  sleep: { token: "cat-sleep", icon: "moon", label: "Ngủ" },
-  diaper: { token: "cat-diaper", icon: "drop", label: "Thay tã" },
-  pump: { token: "cat-pump", icon: "cup", label: "Hút sữa" },
-  tummy: { token: "cat-tummy", icon: "smile", label: "Nằm sấp" },
-  medicine: { token: "cat-med", icon: "pill", label: "Thuốc" },
-  temperature: { token: "cat-temp", icon: "thermo", label: "Nhiệt độ" },
-  solids: { token: "cat-bottle", icon: "bowl", label: "Ăn dặm" },
-  water: { token: "cat-pump", icon: "glass", label: "Uống nước" },
-  bath: { token: "cat-bath", icon: "bath", label: "Tắm" },
-  note: { token: "cat-tummy", icon: "doc", label: "Ghi chú" },
-  symptom: { token: "cat-med", icon: "pulse", label: "Triệu chứng" },
+// Spec 2026-12-24 R8: the art icon of each log type.
+export const ART_FOR_LOG: Record<LogType, ArtIconName> = {
+  breast: "feed",
+  bottle: "bottle",
+  sleep: "sleep",
+  diaper: "diaper",
+  pump: "pump",
+  tummy: "tummy",
+  medicine: "med",
+  temperature: "temp",
+  solids: "solids",
+  water: "water",
+  bath: "bath",
+  note: "note",
+  symptom: "symptom",
+};
+
+type Category = {
+  token: CategoryToken;
+  icon: IconName;
+  art: ArtIconName;
+  label: string;
+};
+
+function category(
+  type: LogType,
+  token: CategoryToken,
+  icon: IconName,
+  label: string,
+): Category {
+  return { token, icon, art: ART_FOR_LOG[type], label };
+}
+
+export const CATEGORIES: Record<LogType, Category> = {
+  breast: category("breast", "cat-feed", "heart", "Bú mẹ"),
+  bottle: category("bottle", "cat-bottle", "bottle", "Bú bình"),
+  sleep: category("sleep", "cat-sleep", "moon", "Ngủ"),
+  diaper: category("diaper", "cat-diaper", "drop", "Thay tã"),
+  pump: category("pump", "cat-pump", "cup", "Hút sữa"),
+  tummy: category("tummy", "cat-tummy", "smile", "Nằm sấp"),
+  medicine: category("medicine", "cat-med", "pill", "Thuốc"),
+  temperature: category("temperature", "cat-temp", "thermo", "Nhiệt độ"),
+  solids: category("solids", "cat-bottle", "bowl", "Ăn dặm"),
+  water: category("water", "cat-pump", "glass", "Uống nước"),
+  bath: category("bath", "cat-bath", "bath", "Tắm"),
+  note: category("note", "cat-tummy", "doc", "Ghi chú"),
+  symptom: category("symptom", "cat-med", "pulse", "Triệu chứng"),
 };
 
 // A log type this build does not know (written by a newer release while this
 // phone still runs the old bundle) gets a neutral look instead of a crash.
-const UNKNOWN_CATEGORY: (typeof CATEGORIES)[LogType] = {
+const UNKNOWN_CATEGORY: Category = {
   token: "cat-med",
   icon: "doc",
+  art: "note",
   label: "Bản ghi",
 };
 
-export function categoryOf(type: string): (typeof CATEGORIES)[LogType] {
+export function categoryOf(type: string): Category {
   return Object.hasOwn(CATEGORIES, type)
     ? CATEGORIES[type as LogType]
     : UNKNOWN_CATEGORY;
```

- [x] **Step 4: Chạy để thấy test xanh**

Run: `bunx vitest run lib/ui/categories.test.ts 2>&1 | grep -E "Test Files|Tests "`
Expected: `Test Files  1 passed (1)`, `Tests  12 passed (12)`.

```bash
git add lib/ui/categories.ts
git commit -m "feat(art): every log type names its art icon" -m "Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
```

- [x] **Step 5: Kiểm kiểu và toàn bộ test**

Run: `bun run typecheck && bunx vitest run 2>&1 | grep -E "Test Files|Tests "`
Expected: `tsc --noEmit` không in lỗi, `Test Files  238 passed (238)`, `Tests  2365 passed (2365)`.

- [x] **Step 6: Build, rồi kiểm tệp cảnh được phục vụ thật**

Run: `bun run build 2>&1 | tail -3; grep -c '"/art/scenes/' public/sw.js`
Expected: ba dòng cuối của build là phần chú giải (`●  (SSG) …`, `ƒ  (Dynamic) …`, một dòng trống) và build thoát 0; lệnh `grep` in `24`. (Số đo trên bản sao dùng `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY` giả; ở repo thật `.env.local` đã có sẵn.)

```bash
PORT=3917 bun run start > /tmp/kb-art-start.log 2>&1 &
sleep 4
curl -sI http://localhost:3917/art/scenes/awake-trua-light.svg | grep -i -E "^HTTP|content-type"
curl -s http://localhost:3917/sw.js | grep -c '"/art/scenes/'
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
```

Expected: `HTTP/1.1 200 OK`, `Content-Type: image/svg+xml`, `24`. Dòng `kill` chỉ tắt máy chủ vừa bật ở cổng 3917.

- [x] **Step 7: Nhìn tranh và icon trong trình duyệt bằng một trang fixture tạm**

Chưa màn hình nào dùng `ArtIcon`, nên đây là lần duy nhất trong plan A thấy tranh trong trình duyệt thật. Tạo `app/fixture-art/page.tsx` (không commit):

```tsx
"use client";

import { ArtIcon, ArtIconView } from "@/components/ui/ArtIcon";
import { ART_ICON_NAMES } from "@/lib/art/iconMarkup";
import { ART_FAMILIES, sceneSrc } from "@/lib/rules/art";

// Temporary page of plan A's last check. Never committed.
export default function Page() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <img
        src={sceneSrc("sleep", "toi", "light")}
        alt=""
        width={390}
        height={340}
        className="w-full"
        style={{
          WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent)",
          maskImage: "linear-gradient(to bottom, #000 82%, transparent)",
        }}
      />
      <p className="text-ink">Theo theme đang bật:</p>
      <div className="grid grid-cols-7 gap-2">
        {ART_ICON_NAMES.map((name) => (
          <ArtIcon key={name} name={name} size={38} />
        ))}
      </div>
      {ART_FAMILIES.map((family) => (
        <div key={family} className="rounded-2xl bg-black/80 p-2">
          <p className="text-white">{family}</p>
          <div className="grid grid-cols-7 gap-2">
            {ART_ICON_NAMES.map((name) => (
              <ArtIconView
                key={name}
                name={name}
                size={38}
                family={family}
                id={`fx${family}${name}`}
              />
            ))}
          </div>
        </div>
      ))}
    </main>
  );
}
```

Bật máy chủ dev với khóa Supabase giả, để trang fixture không chạm dữ liệu của gia đình:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9 NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy-key-for-the-fixture-page bunx next dev -p 3917 > /tmp/kb-art-dev.log 2>&1 &
```

Mở `http://localhost:3917/fixture-art` trong một tab nền của Chrome (Claude in Chrome).

Expected (đo trên Chrome, trang đang ở theme `dark`): `document.querySelectorAll("main svg").length` là `84`; ảnh cảnh tải xong với kích thước gốc 390×340, là cảnh bé ngủ có trăng sao, đáy tan vào nền trang; bốn nhóm, mỗi nhóm 21 icon đủ màu, không icon nào trống hay đen một màu; nhóm `light` và `dark` giống nhau; nhóm `night` là một màu hổ phách.

Rồi trong console đổi sang một theme thuộc họ khác với họ đang bật (trang đang `night` thì đặt `"lavender"`, còn lại đặt `"night"`):

```js
document.documentElement.dataset.theme = "night";
```

Expected (đo với `dark` → `night`): nhóm "Theo theme đang bật" chuyển sang hổ phách ngay, không tải lại trang; `stop-color` đầu tiên của icon đầu tiên đổi từ `#FF8FA3` thành `#B0724E`.

Chưa đo ở đây: Safari và iOS 16.3 (bước thủ công M11 của spec, thuộc plan C).

- [x] **Step 8: Dọn trang fixture và kiểm kiểu lần cuối**

```bash
lsof -ti tcp:3917 -sTCP:LISTEN | xargs kill
rm -rf app/fixture-art
rm -rf .next/dev/types   # tsconfig gồm thư mục này; trang đã xóa làm tsc báo thiếu module
```

Đóng tab. Thiếu dòng `rm -rf .next/dev/types` thì `bun run typecheck` báo `Cannot find module '../../../app/fixture-art/page.js'` (đã đo).

Run: `bun run typecheck && git status --short`
Expected: `tsc --noEmit` không in lỗi; `git status` chỉ còn các dòng `??` của `docs/blueprint/` (spec, plan, `art-src`), không có `app/fixture-art`.
