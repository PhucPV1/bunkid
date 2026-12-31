import type { MutationOptions } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PhotoRow } from "@/lib/supabase/rows";
import { PermissionDeniedError } from "./errors";
import {
  deletePhoto,
  updatePhoto,
  uploadPhoto,
  uploadPhotos,
  usePhotoActions,
  usePhotoCovers,
  usePhotos,
  usePhotoUrls,
  useSetCover,
} from "./photos";

type Result = { data: unknown; error: unknown };

const db = vi.hoisted(() => ({
  calls: [] as unknown[][],
  results: [] as Result[],
}));
const queryClient = vi.hoisted(() => ({ invalidateQueries: vi.fn() }));
// The size of what the compressor hands back.
const made = vi.hoisted(() => ({ size: 1234 }));
const nextResult = (): Result =>
  db.results.shift() ?? { data: [], error: null };

vi.mock("@/lib/supabase/client", () => ({
  supabase: () => ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      for (const name of [
        "select",
        "eq",
        "is",
        "order",
        "range",
        "insert",
        "upsert",
        "update",
        "delete",
      ])
        chain[name] = (...args: unknown[]) => {
          db.calls.push([table, name, ...args]);
          return chain;
        };
      chain.then = (resolve: (value: Result) => void) => resolve(nextResult());
      return chain;
    },
    storage: {
      from: (bucket: string) => ({
        upload: async (...args: unknown[]) => {
          db.calls.push([bucket, "upload", ...args]);
          return nextResult();
        },
        remove: async (...args: unknown[]) => {
          db.calls.push([bucket, "remove", ...args]);
          return nextResult();
        },
        createSignedUrls: async (...args: unknown[]) => {
          db.calls.push([bucket, "createSignedUrls", ...args]);
          return nextResult();
        },
      }),
    },
  }),
}));
vi.mock("@/lib/photoCompress", () => ({
  compressPhoto: async () => ({ size: made.size }) as Blob,
}));
// The hooks are called outside React here: each returns the options it was given.
vi.mock("@tanstack/react-query", () => ({
  keepPreviousData: "keep",
  useQuery: (options: unknown) => options,
  useMutation: (options: unknown) => options,
  useQueryClient: () => queryClient,
}));

const UUID = /^[0-9a-f-]{36}$/;
const THUMB = { size: 24 } as Blob;
const OPTIONS = { contentType: "image/jpeg", upsert: false };
const OK: Result = { data: null, error: null };
const failed = (error: unknown): Result => ({ data: null, error });

// The calls to the server by name, and those that carried a given name.
const names = () => db.calls.map((call) => call[1]);
const called = (name: string) => db.calls.filter((call) => call[1] === name);

beforeEach(() => {
  db.calls = [];
  db.results = [];
  queryClient.invalidateQueries.mockClear();
  made.size = 1234;
});

// Spec 2026-11-26 §8.2: the photos of a visit stay off the Photos page.
describe("usePhotos", () => {
  it("reads only the photos that belong to no visit", async () => {
    const options = usePhotos("b1") as unknown as {
      queryFn: () => Promise<unknown>;
    };
    await options.queryFn();
    expect(db.calls).toContainEqual(["photos", "is", "visit_id", null]);
  });
});

// Spec 2026-12-31 R17, R18, R111.
describe("usePhotoUrls", () => {
  it("A/G3: leaves out a file the server did not sign, keeps the old links meanwhile, signs again after 50 minutes", async () => {
    const options = usePhotoUrls(["a.jpg", "b.jpg"]) as unknown as {
      queryFn: () => Promise<Record<string, string>>;
      placeholderData: unknown;
      staleTime: number;
      refetchInterval: number;
    };
    db.results = [
      {
        data: [
          { path: "a.jpg", signedUrl: "https://x.test/a", error: null },
          { path: "b.jpg", signedUrl: null, error: "Object not found" },
        ],
        error: null,
      },
    ];
    await expect(options.queryFn()).resolves.toEqual({
      "a.jpg": "https://x.test/a",
    });
    expect(options.placeholderData).toBe("keep");
    expect(options.staleTime).toBe(3_000_000);
    expect(options.refetchInterval).toBe(3_000_000);
  });
});

describe("uploadPhoto", () => {
  it("stores the object, then a row that points at the visit", async () => {
    await uploadPhoto({
      babyId: "b1",
      familyId: "f1",
      file: {} as File,
      takenOn: "2026-11-25",
      caption: null,
      visitId: "v1",
    });
    const [upload, insert] = db.calls;
    expect(upload[0]).toBe("photos");
    expect(upload[1]).toBe("upload");
    expect(upload[2]).toMatch(/^f1\/b1\/[0-9a-f-]{36}\.jpg$/);
    expect(insert[0]).toBe("photos");
    expect(insert[1]).toBe("insert");
    const row = insert[2] as Record<string, unknown>;
    expect(row).toMatchObject({
      baby_id: "b1",
      taken_on: "2026-11-25",
      caption: null,
      size_bytes: 1234,
      visit_id: "v1",
    });
    expect(row.id).toMatch(UUID);
    expect(row.storage_path).toBe(upload[2]);
  });

  it("a photo of the Photos page has no visit", async () => {
    await uploadPhoto({
      babyId: "b1",
      familyId: "f1",
      file: {} as File,
      takenOn: "2026-11-25",
      caption: "Tắm",
    });
    expect(db.calls[1][2]).toMatchObject({ caption: "Tắm", visit_id: null });
  });

  // Spec 2026-12-24 R64, R112: the name goes with the row; a photo without
  // one sends no title at all, as before the column existed.
  it("stores the name of a memory with its row", async () => {
    await uploadPhoto({
      babyId: "b1",
      familyId: "f1",
      file: {} as File,
      takenOn: "2026-11-25",
      caption: null,
      title: "Biết lẫy",
    });
    expect(db.calls[1][2]).toMatchObject({ title: "Biết lẫy", visit_id: null });
  });

  it.each([
    ["no title given", {}],
    ["a null title", { title: null }],
  ])("%s: the row carries no title key", async (_, extra) => {
    await uploadPhoto({
      babyId: "b1",
      familyId: "f1",
      file: {} as File,
      takenOn: "2026-11-25",
      caption: null,
      ...extra,
    });
    expect(Object.keys(db.calls[1][2] as object)).not.toContain("title");
  });

  it("removes the object again when the row is refused", async () => {
    const error = { code: "42501", message: "denied" };
    db.results = [
      { data: null, error: null },
      { data: null, error },
    ];
    await expect(
      uploadPhoto({
        babyId: "b1",
        familyId: "f1",
        file: {} as File,
        takenOn: "2026-11-25",
        caption: null,
        visitId: "v1",
      }),
    ).rejects.toBe(error);
    expect(db.calls[2][1]).toBe("remove");
    expect(db.calls[2][2]).toEqual([db.calls[0][2]]);
  });
});

// Spec 2026-12-31 R12–R16: the small copy of a memory is stored with it.
describe("uploadPhoto with a small copy", () => {
  const memory = {
    babyId: "b1",
    familyId: "f1",
    file: {} as File,
    takenOn: "2026-11-25",
    caption: null,
  };
  const DENIED = { code: "42501", message: "denied" };

  it("A/G2, D/G1: a photo of a visit, without one, is the same two calls as before", async () => {
    await uploadPhoto({ ...memory, visitId: "v1" });
    expect(names()).toEqual(["upload", "insert"]);
    const [upload, insert] = db.calls;
    expect(upload[2]).toMatch(/^f1\/b1\/[0-9a-f-]{36}\.jpg$/);
    expect(upload[3]).toEqual({ size: 1234 });
    expect(upload[4]).toEqual(OPTIONS);
    expect(insert[2]).toMatchObject({ size_bytes: 1234, visit_id: "v1" });
  });

  it("A/C4: stores the file, the small copy, then the row", async () => {
    await uploadPhoto({ ...memory, title: "Biết lẫy", thumb: THUMB });
    expect(names()).toEqual(["upload", "upload", "insert"]);
    const [file, small, insert] = db.calls;
    const path = file[2] as string;
    expect(path).toMatch(/^f1\/b1\/[0-9a-f-]{36}\.jpg$/);
    expect(small[2]).toBe(path.replace(/\.jpg$/, ".thumb.jpg"));
    expect(small[3]).toBe(THUMB);
    expect(file[4]).toEqual(OPTIONS);
    expect(small[4]).toEqual(OPTIONS);
    expect(insert[2]).toMatchObject({
      storage_path: path,
      size_bytes: 1258,
      title: "Biết lẫy",
    });
  });

  it("A/C5: a small copy that is not stored does not stop the photo", async () => {
    db.results = [OK, failed({ message: "too slow" })];
    await expect(
      uploadPhoto({ ...memory, thumb: THUMB }),
    ).resolves.toBeUndefined();
    expect(names()).toEqual(["upload", "upload", "insert"]);
    expect(db.calls[2][2]).toMatchObject({ size_bytes: 1234 });
  });

  it("A/C6: the size of the row stays within what the column takes", async () => {
    made.size = 5_242_000;
    await uploadPhoto({ ...memory, thumb: { size: 1000 } as Blob });
    expect(called("insert")[0][2]).toMatchObject({ size_bytes: 5_242_880 });
  });

  it("A/C7: a refused row takes the file and the small copy away again", async () => {
    db.results = [OK, OK, failed(DENIED)];
    await expect(uploadPhoto({ ...memory, thumb: THUMB })).rejects.toBe(DENIED);
    const path = db.calls[0][2] as string;
    expect(called("remove")).toEqual([
      ["photos", "remove", [path, path.replace(/\.jpg$/, ".thumb.jpg")]],
    ]);
  });

  it("A/C8: a refused row takes away only what was stored", async () => {
    db.results = [OK, failed({ message: "too slow" }), failed(DENIED)];
    await expect(uploadPhoto({ ...memory, thumb: THUMB })).rejects.toBe(DENIED);
    expect(names()).toEqual(["upload", "upload", "insert", "remove"]);
    expect(db.calls[3][2]).toEqual([db.calls[0][2]]);
  });

  it("A/C9: a file that is not stored ends it there", async () => {
    const error = { message: "no room" };
    db.results = [failed(error)];
    await expect(uploadPhoto({ ...memory, thumb: THUMB })).rejects.toBe(error);
    expect(names()).toEqual(["upload"]);
  });
});

// Spec 2026-12-31 R19: a photo that is sent again under the same id. The errors
// are what the local server and a dropped connection were seen to give.
describe("uploadPhoto with an id", () => {
  const U = "0b8f4c1e-5a6d-4e2f-9c3b-7d1a2e4f6a8c";
  const FILE_THERE = {
    name: "StorageApiError",
    message: "The resource already exists",
    status: 400,
    statusCode: "409",
    code: "KeyAlreadyExists",
  };
  const ROW_THERE = {
    code: "23505",
    message: 'duplicate key value violates unique constraint "photos_pkey"',
  };
  const FILE_DROPPED = {
    name: "StorageUnknownError",
    message: "Failed to fetch",
  };
  const ROW_DROPPED = {
    message: "TypeError: Failed to fetch",
    hint: "",
    code: "",
  };
  const DENIED = { code: "42501", message: "denied" };
  // The words of a photo written to its row, and the answer of a server that did.
  const WRITE = ["update", "eq", "select"];
  const WRITTEN: Result = { data: [{ id: U }], error: null };
  const PATHS = [`f1/b1/${U}.jpg`, `f1/b1/${U}.thumb.jpg`];
  const memory = {
    babyId: "b1",
    familyId: "f1",
    file: {} as File,
    takenOn: "2026-11-25",
    caption: null,
  };
  const again = { ...memory, id: U, thumb: THUMB };

  it("A/G4, D/G1: without an id nothing changes: a file that is there is an error, and any failed row takes its file away", async () => {
    const visit = { ...memory, visitId: "v1" };
    db.results = [failed(FILE_THERE)];
    await expect(uploadPhoto(visit)).rejects.toBe(FILE_THERE);
    expect(names()).toEqual(["upload"]);

    db.calls = [];
    db.results = [OK, failed(ROW_DROPPED)];
    await expect(uploadPhoto(visit)).rejects.toBe(ROW_DROPPED);
    expect(names()).toEqual(["upload", "insert", "remove"]);
    expect(db.calls[2][2]).toEqual([db.calls[0][2]]);
  });

  it("A/C16: the id names the file, the small copy and the row", async () => {
    await uploadPhoto(again);
    expect(called("upload").map((call) => call[2])).toEqual(PATHS);
    expect(called("insert")[0][2]).toMatchObject({
      id: U,
      storage_path: PATHS[0],
    });
  });

  it("A/C17: files that are there already count as stored", async () => {
    db.results = [failed(FILE_THERE), failed(FILE_THERE), OK];
    await expect(uploadPhoto(again)).resolves.toBeUndefined();
    expect(names()).toEqual(["upload", "upload", "insert"]);
    expect(db.calls[2][2]).toMatchObject({ size_bytes: 1258 });
  });

  it("A/C18: a row that is there already is a photo that is saved", async () => {
    db.results = [OK, OK, failed(ROW_THERE), WRITTEN];
    await expect(uploadPhoto(again)).resolves.toBeUndefined();
    expect(names()).toEqual(["upload", "upload", "insert", ...WRITE]);
  });

  it("D/C1: a row that is there already gets the words and the day of this send", async () => {
    db.results = [OK, OK, failed(ROW_THERE), WRITTEN];
    await expect(
      uploadPhoto({ ...again, title: "B", takenOn: "2026-12-20" }),
    ).resolves.toBeUndefined();
    expect(names()).toEqual(["upload", "upload", "insert", ...WRITE]);
    expect(db.calls.slice(3)).toEqual([
      [
        "photos",
        "update",
        { title: "B", caption: null, taken_on: "2026-12-20" },
      ],
      ["photos", "eq", "id", U],
      ["photos", "select", "id"],
    ]);
  });

  it.each([
    ["the connection drops", failed(ROW_DROPPED), ROW_DROPPED],
    [
      "no row is written",
      { data: [], error: null },
      new PermissionDeniedError(),
    ],
  ])(
    "D/C2: the row is there, but %s: it is not saved yet, and keeps its files",
    async (_, answer, error) => {
      db.results = [OK, OK, failed(ROW_THERE), answer];
      await expect(uploadPhoto({ ...again, title: "B" })).rejects.toEqual(
        error,
      );
      expect(called("update")).toHaveLength(1);
      expect(called("remove")).toEqual([]);
    },
  );

  it("A/C19: a dropped connection takes no file away: the row may be there", async () => {
    db.results = [OK, OK, failed(ROW_DROPPED)];
    await expect(uploadPhoto(again)).rejects.toBe(ROW_DROPPED);
    expect(names()).toEqual(["upload", "upload", "insert"]);
  });

  it("A/C20: a row the server refuses takes both files away", async () => {
    db.results = [OK, OK, failed(DENIED)];
    await expect(uploadPhoto(again)).rejects.toBe(DENIED);
    expect(called("remove")).toEqual([["photos", "remove", PATHS]]);
  });

  it("A/C20: a refused row leaves the files of an earlier send: that one may have saved its row", async () => {
    db.results = [failed(FILE_THERE), failed(FILE_THERE), failed(DENIED)];
    await expect(uploadPhoto(again)).rejects.toBe(DENIED);
    expect(names()).toEqual(["upload", "upload", "insert"]);
  });

  it("A/C21: a file that did not arrive ends it there", async () => {
    db.results = [failed(FILE_DROPPED)];
    await expect(uploadPhoto(again)).rejects.toBe(FILE_DROPPED);
    expect(names()).toEqual(["upload"]);
    expect(db.calls[0][2]).toBe(PATHS[0]);
  });

  it("A/C22: sent again after the answer was lost: saved, once, with its files", async () => {
    db.results = [
      OK,
      OK,
      failed(ROW_DROPPED),
      failed(FILE_THERE),
      failed(FILE_THERE),
      failed(ROW_THERE),
      WRITTEN,
    ];
    await expect(uploadPhoto(again)).rejects.toBe(ROW_DROPPED);
    await expect(uploadPhoto(again)).resolves.toBeUndefined();
    const once = ["upload", "upload", "insert"];
    expect(names()).toEqual([...once, ...once, ...WRITE]);
    expect(called("upload").map((call) => call[2])).toEqual([
      ...PATHS,
      ...PATHS,
    ]);
    expect(
      called("insert").map((call) => (call[2] as { id: string }).id),
    ).toEqual([U, U]);
  });
});

// Three photos picked together, each with its own small copy.
const three = ["u1", "u2", "u3"].map((id, i) => ({
  id,
  file: {} as File,
  thumb: { size: i + 1 } as Blob,
  takenOn: "2026-12-14",
  title: null,
  caption: null,
}));

// Spec 2026-12-31 R99, R100, R103, T26.
describe("uploadPhotos", () => {
  // Sends the three photos and writes down, among the calls to the server, when
  // each one starts and when it is saved.
  const send = (signal: AbortSignal, onStart: (index: number) => void) =>
    uploadPhotos({
      babyId: "b1",
      familyId: "f1",
      photos: three,
      signal,
      onStart: (index) => {
        db.calls.push(["sheet", "start", index]);
        onStart(index);
      },
      onSaved: (id) => db.calls.push(["sheet", "saved", id]),
    });
  const ONE = ["upload", "upload", "insert"];

  it("D/C6: sends one photo after another; one that is refused does not stop the next", async () => {
    const DENIED = { code: "42501", message: "denied" };
    db.results = [OK, OK, OK, OK, OK, failed(DENIED)];
    const sent = await send(new AbortController().signal, () => {});
    expect(sent).toEqual({ saved: 2, failed: 1, error: DENIED });
    expect(sent.error).toBe(DENIED);
    expect(names()).toEqual([
      ...["start", ...ONE, "saved"],
      ...["start", ...ONE, "remove"],
      ...["start", ...ONE, "saved"],
    ]);
    expect(called("start").map((call) => call[2])).toEqual([0, 1, 2]);
    expect(called("saved").map((call) => call[2])).toEqual(["u1", "u3"]);
    expect(called("insert").map((call) => call[2])).toMatchObject([
      { id: "u1" },
      { id: "u2" },
      { id: "u3" },
    ]);
    const small = called("upload").filter((call) =>
      String(call[2]).endsWith(".thumb.jpg"),
    );
    expect(small.map((call) => [call[2], call[3]])).toEqual(
      three.map(({ id, thumb }) => [`f1/b1/${id}.thumb.jpg`, thumb]),
    );
  });

  it("D/C7: given up while the first photo is on its way: that one is finished, the others are not sent", async () => {
    const giveUp = new AbortController();
    const sent = await send(giveUp.signal, () =>
      queueMicrotask(() => giveUp.abort()),
    );
    expect(sent).toEqual({ saved: 1, failed: 0, error: undefined });
    expect(names()).toEqual(["start", ...ONE, "saved"]);
    expect(called("saved")[0][2]).toBe("u1");
  });
});

describe("deletePhoto", () => {
  const photo = { id: "p1", storage_path: "f1/b1/p1.jpg" } as PhotoRow;

  it("A/C13: removes the file and its small copy in one call, then the row", async () => {
    db.results = [
      { data: [], error: null },
      { data: [{ id: "p1" }], error: null },
    ];
    await deletePhoto(photo);
    expect(db.calls).toEqual([
      ["photos", "remove", ["f1/b1/p1.jpg", "f1/b1/p1.thumb.jpg"]],
      ["photos", "delete"],
      ["photos", "eq", "id", "p1"],
      ["photos", "select", "id"],
    ]);
  });

  it("no row deleted means not allowed", async () => {
    db.results = [
      { data: [], error: null },
      { data: [], error: null },
    ];
    await expect(deletePhoto(photo)).rejects.toThrow("permission_denied");
  });
});

// Spec 2026-12-31 R65, T20.
describe("updatePhoto", () => {
  const input = {
    id: "p1",
    title: "Biết lẫy",
    caption: null,
    taken_on: "2026-11-20",
  };

  it("C/C26: updates the name, the note and the day of that row, and asks for the row back", async () => {
    db.results = [{ data: [{ id: "p1" }], error: null }];
    await expect(updatePhoto(input)).resolves.toBeUndefined();
    expect(db.calls).toEqual([
      [
        "photos",
        "update",
        { title: "Biết lẫy", caption: null, taken_on: "2026-11-20" },
      ],
      ["photos", "eq", "id", "p1"],
      ["photos", "select", "id"],
    ]);
  });

  it("C/C26: no row updated means not allowed: the policy refuses without an error", async () => {
    db.results = [{ data: [], error: null }];
    await expect(updatePhoto(input)).rejects.toBeInstanceOf(
      PermissionDeniedError,
    );
  });

  it("C/C26: an error of the server is thrown as it is", async () => {
    const error = { code: "23514", message: "check" };
    db.results = [{ data: null, error }];
    await expect(updatePhoto(input)).rejects.toBe(error);
  });
});

describe("usePhotoActions", () => {
  it("C/C26: edit is updatePhoto, and refreshes the list like remove", () => {
    const actions = usePhotoActions("b1", "f1") as unknown as Record<
      "edit" | "remove",
      { mutationFn: unknown; onSettled: unknown }
    >;
    expect(actions.edit.mutationFn).toBe(updatePhoto);
    expect(actions.edit.onSettled).toBe(actions.remove.onSettled);
  });

  // Spec 2026-12-31 R102, T26.
  it("D/C8: uploadMany refreshes the list once for all its photos, with the function of the other two; upload is gone", async () => {
    const actions = usePhotoActions("b1", "f1") as unknown as Record<
      string,
      MutationOptions<unknown, unknown, unknown>
    >;
    expect(Object.keys(actions).sort()).toEqual([
      "edit",
      "remove",
      "uploadMany",
    ]);
    expect(actions.uploadMany.onSettled).toBe(actions.edit.onSettled);
    expect(actions.uploadMany.onSettled).toBe(actions.remove.onSettled);

    // The real thing runs it, so "once" is not only what the test calls.
    const { MutationObserver, QueryClient } = await vi.importActual<
      typeof import("@tanstack/react-query")
    >("@tanstack/react-query");
    const sent = await new MutationObserver(
      new QueryClient(),
      actions.uploadMany,
    ).mutate({
      photos: three,
      signal: new AbortController().signal,
      onStart: () => {},
      onSaved: () => {},
    });
    expect(sent).toEqual({ saved: 3, failed: 0, error: undefined });
    expect(called("insert")).toHaveLength(3);
    expect(called("insert")[0][2]).toMatchObject({ baby_id: "b1" });
    expect(called("upload")[0][2]).toBe("f1/b1/u1.jpg");
    expect(queryClient.invalidateQueries.mock.calls).toEqual([
      [{ queryKey: ["photos", "b1"] }],
      [{ queryKey: ["photos-usage", "f1"] }],
    ]);
  });
});

// Spec 2026-12-31 R7–R9: the covers a family chose.
describe("usePhotoCovers", () => {
  const options = () =>
    usePhotoCovers("b1") as unknown as {
      queryKey: unknown;
      staleTime: number;
      queryFn: () => Promise<unknown>;
    };

  it("A/C32: reads the photo and the moment of each choice of the baby", async () => {
    const rows = [{ photo_id: "p1", chosen_at: "2026-12-31T07:00:00+00:00" }];
    db.results = [{ data: rows, error: null }];
    expect(options().queryKey).toEqual(["photo-covers", "b1"]);
    expect(options().staleTime).toBe(60_000);
    await expect(options().queryFn()).resolves.toEqual(rows);
    expect(db.calls).toEqual([
      ["photo_covers", "select", "photo_id, chosen_at"],
      ["photo_covers", "eq", "baby_id", "b1"],
    ]);
  });

  it("A/C33: a server without the table is an error the page can see", async () => {
    const error = { code: "PGRST205", message: "no such table" };
    db.results = [failed(error)];
    await expect(options().queryFn()).rejects.toBe(error);
  });
});

describe("useSetCover", () => {
  const setCover = () =>
    useSetCover("b1") as unknown as {
      mutationFn: (photoId: string) => Promise<void>;
      onError: () => unknown;
      onSettled: () => Promise<void>;
    };

  it("A/C34: chooses the photo, or chooses it again, then refreshes the covers", async () => {
    await expect(setCover().mutationFn("p1")).resolves.toBeUndefined();
    expect(db.calls).toEqual([
      [
        "photo_covers",
        "upsert",
        { photo_id: "p1", baby_id: "b1" },
        { onConflict: "photo_id" },
      ],
    ]);
    expect(queryClient.invalidateQueries).not.toHaveBeenCalled();
    await setCover().onSettled();
    expect(queryClient.invalidateQueries.mock.calls).toEqual([
      [{ queryKey: ["photo-covers", "b1"] }],
    ]);
  });

  it("A/C34: a refusal is thrown as it is", async () => {
    const error = { code: "42501", message: "denied" };
    db.results = [failed(error)];
    await expect(setCover().mutationFn("p1")).rejects.toBe(error);
  });

  // Spec 2026-12-31 R59, R115: the photo may be gone, deleted on another phone.
  it("C/C35: a refusal refreshes the photos too; the covers are refreshed in any case", async () => {
    await setCover().onError();
    expect(queryClient.invalidateQueries.mock.calls).toEqual([
      [{ queryKey: ["photos", "b1"] }],
    ]);
    await setCover().onSettled();
    expect(queryClient.invalidateQueries.mock.calls.slice(1)).toEqual([
      [{ queryKey: ["photo-covers", "b1"] }],
    ]);
  });
});
