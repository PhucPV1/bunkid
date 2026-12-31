"use client";

import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { compressPhoto } from "@/lib/photoCompress";
import {
  MAX_PHOTO_BYTES,
  photoBatches,
  photoPath,
  photoPaths,
  thumbPath,
} from "@/lib/rules/photos";
import { supabase } from "@/lib/supabase/client";
import type { PhotoCover, PhotoRow } from "@/lib/supabase/rows";
import { PermissionDeniedError } from "./errors";

const BUCKET = "photos";
const URL_SECONDS = 3600;
const URLS_KEY = "photo-urls";
// A link lives 60 minutes. It is signed again after 50, and until 55 it is still
// good enough to draw with.
const RESIGN_MS = 50 * 60_000;
const USABLE_MS = 55 * 60_000;
const PAGE_ROWS = 1000;
const photosKey = (babyId: string) => ["photos", babyId] as const;
const coversKey = (babyId: string) => ["photo-covers", babyId] as const;

export function usePhotos(babyId: string) {
  return useQuery({
    queryKey: photosKey(babyId),
    queryFn: async (): Promise<PhotoRow[]> => {
      // PostgREST returns at most 1000 rows per request, and 1 GB of compressed
      // photos is more than that: read page after page until one comes back short.
      const rows: PhotoRow[] = [];
      for (let from = 0; ; from += PAGE_ROWS) {
        const { data, error } = await supabase()
          .from("photos")
          .select("*")
          .eq("baby_id", babyId)
          // Spec 2026-11-26 §8.2: the photos of a doctor's visit live with
          // the visit, not on the Photos page.
          .is("visit_id", null)
          .order("taken_on", { ascending: false })
          .order("created_at", { ascending: false })
          // id last, so rows with equal sort values cannot shuffle between pages.
          .order("id")
          .range(from, from + PAGE_ROWS - 1);
        if (error) throw error;
        rows.push(...data);
        if (data.length < PAGE_ROWS) return rows;
      }
    },
    staleTime: 60_000,
  });
}

// Spec §6.14: total bytes of the family's photos, as an aggregate on the server.
export function usePhotosUsage(familyId: string) {
  return useQuery({
    queryKey: ["photos-usage", familyId],
    queryFn: async (): Promise<number> => {
      const { data, error } = await supabase().rpc("photos_total_bytes");
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
}

// Spec §6.14: signed URLs valid for 1 hour, refreshed before they expire.
const photoUrlsQuery = (paths: string[]) => ({
  queryKey: [URLS_KEY, ...paths],
  queryFn: async (): Promise<Record<string, string>> => {
    if (paths.length === 0) return {};
    const { data, error } = await supabase()
      .storage.from(BUCKET)
      .createSignedUrls(paths, URL_SECONDS);
    if (error) throw error;
    const urls: Record<string, string> = {};
    for (const item of data)
      if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;
    return urls;
  },
  staleTime: RESIGN_MS,
  gcTime: USABLE_MS,
  refetchInterval: RESIGN_MS,
  enabled: paths.length > 0,
});

export function usePhotoUrls(paths: string[]) {
  return useQuery({
    ...photoUrlsQuery(paths),
    placeholderData: keepPreviousData,
  });
}

// Spec 2026-12-31 R17, R18: the links of every photo of the page, signed in runs
// of 24. While a run is being signed, the links the cache already has for its
// photos stand in: a new photo shifts every run, and `keepPreviousData` keeps
// nothing for a run whose key changed under `useQueries`.
export function usePhotoLinks(
  photos: readonly { storage_path: string }[],
): Record<string, string> {
  const client = useQueryClient();
  return useQueries({
    queries: photoBatches(photos).map((run) => {
      const paths = photoPaths(run);
      return {
        ...photoUrlsQuery(paths),
        placeholderData: () => knownLinks(client, paths, Date.now()),
      };
    }),
    combine: mergeLinks,
  });
}

// Outside the hook: the merged table then stays the same object from one draw to
// the next until a run changes.
function mergeLinks(
  runs: { data: Record<string, string> | undefined }[],
): Record<string, string> {
  return Object.assign({}, ...runs.map((run) => run.data));
}

// What the cache knows of these files, whichever run they were signed in; of two
// links to one file, the one signed last.
export function knownLinks(
  client: QueryClient,
  paths: readonly string[],
  now: number,
): Record<string, string> {
  const wanted = new Set(paths);
  const runs = client
    .getQueryCache()
    .findAll({ queryKey: [URLS_KEY] })
    .map((query) => query.state)
    .filter((state) => now - state.dataUpdatedAt <= USABLE_MS)
    .sort((a, b) => a.dataUpdatedAt - b.dataUpdatedAt);
  const links: Record<string, string> = {};
  for (const { data } of runs)
    for (const [path, url] of Object.entries(
      (data ?? {}) as Record<string, string>,
    ))
      if (wanted.has(path)) links[path] = url;
  return links;
}

// Spec §9: photos need the network (OnlineOnly in the UI).
export function usePhotoActions(babyId: string, familyId: string) {
  const queryClient = useQueryClient();
  const onSettled = async () => {
    await queryClient.invalidateQueries({ queryKey: photosKey(babyId) });
    await queryClient.invalidateQueries({
      queryKey: ["photos-usage", familyId],
    });
  };
  return {
    // Spec 2026-12-31 R102: one mutation for all the photos, so the list is
    // refreshed once, also when the sheet is gone by then (R103).
    uploadMany: useMutation({
      mutationFn: (input: Omit<SendPhotos, "babyId" | "familyId">) =>
        uploadPhotos({ babyId, familyId, ...input }),
      onSettled,
    }),
    // Spec 2026-12-31 R65: the list is fresh before the caller hears of it.
    edit: useMutation({ mutationFn: updatePhoto, onSettled }),
    remove: useMutation({ mutationFn: deletePhoto, onSettled }),
  };
}

export type NewPhoto = {
  id: string;
  file: File;
  thumb: Blob;
  takenOn: string;
  title: string | null;
  caption: string | null;
};
// `error` is of the last photo that failed.
export type Sent = { saved: number; failed: number; error: unknown };
type SendPhotos = {
  babyId: string;
  familyId: string;
  photos: readonly NewPhoto[];
  signal: AbortSignal;
  onStart: (index: number) => void;
  onSaved: (id: string) => void;
};

// Spec 2026-12-31 R99, R100, R103: one photo after another, as a phone holds one
// decoded camera photo at a time. One that fails does not stop the next; once
// `signal` is given up, the photo on its way is finished and no other starts.
export async function uploadPhotos({
  babyId,
  familyId,
  photos,
  signal,
  onStart,
  onSaved,
}: SendPhotos): Promise<Sent> {
  const sent: Sent = { saved: 0, failed: 0, error: undefined };
  for (const [index, photo] of photos.entries()) {
    if (signal.aborted) break;
    onStart(index);
    try {
      await uploadPhoto({ babyId, familyId, ...photo });
    } catch (error) {
      sent.failed += 1;
      sent.error = error;
      continue;
    }
    sent.saved += 1;
    onSaved(photo.id);
  }
  return sent;
}

// Compress, store the object, then its row; a row that is refused takes the
// object away again. `visitId` is the doctor's visit a prescription belongs
// to (spec 2026-11-26 §8.2); a photo of the Photos page has none. `title` is
// the name of a memory (spec 2026-12-24 R64); a visit's photo has none. The
// column is only sent with a name, so a photo without one is stored the same
// way as before the column existed. `thumb` is the small copy of a memory (spec
// 2026-12-31 R12); a visit's photo has none. `id` is a UUID the caller keeps for
// every time it sends the same photo (R19): sending it again after a dropped
// connection adds no second photo, and takes no file of a saved one away.
export async function uploadPhoto(input: {
  babyId: string;
  familyId: string;
  file: File;
  takenOn: string;
  caption: string | null;
  title?: string | null;
  thumb?: Blob;
  id?: string;
  visitId?: string | null;
}): Promise<void> {
  const blob = await compressPhoto(input.file);
  const id = input.id ?? crypto.randomUUID();
  const path = photoPath(input.familyId, input.babyId, id);
  const storage = supabase().storage.from(BUCKET);
  const options = { contentType: "image/jpeg", upsert: false };
  // Sent before under this id: the file that is there already counts as stored.
  const isThere = (error: { statusCode?: string }) =>
    input.id !== undefined && error.statusCode === "409";
  const sent: string[] = []; // the files this call stored
  const uploaded = await storage.upload(path, blob, options);
  if (!uploaded.error) sent.push(path);
  else if (!isThere(uploaded.error)) throw uploaded.error;
  let bytes = blob.size;
  if (input.thumb) {
    // Spec 2026-12-31 R14: without its small copy a photo shows its file.
    const small = await storage.upload(thumbPath(path), input.thumb, options);
    if (!small.error) sent.push(thumbPath(path));
    if (!small.error || isThere(small.error)) bytes += input.thumb.size;
  }
  const { error } = await supabase()
    .from("photos")
    .insert({
      id,
      baby_id: input.babyId,
      storage_path: path,
      taken_on: input.takenOn,
      caption: input.caption,
      size_bytes: Math.min(bytes, MAX_PHOTO_BYTES),
      visit_id: input.visitId ?? null,
      ...(input.title ? { title: input.title } : {}),
    });
  if (error) {
    if (input.id !== undefined) {
      // The row is there from an earlier send: the photo is saved. Its words may
      // have changed since, and they are saved too before this send is done.
      if (error.code === "23505") {
        await updatePhoto({
          id,
          title: input.title ?? null,
          caption: input.caption,
          taken_on: input.takenOn,
        });
        return;
      }
      // No code, no answer from the server: the row may be there, and a photo
      // that is saved must keep its files.
      if (!error.code) throw error;
    }
    // No row means nobody can see or delete the objects: remove them again. A
    // file from an earlier send stays, as that send may have saved its row.
    if (sent.length > 0) await storage.remove(sent);
    throw error;
  }
}

// Spec 2026-12-31 R65: the name, the note and the day of a photo. A refusal by
// the row-level policy raises no error: it updates no row.
export async function updatePhoto(input: {
  id: string;
  title: string | null;
  caption: string | null;
  taken_on: string;
}): Promise<void> {
  const { data, error } = await supabase()
    .from("photos")
    .update({
      title: input.title,
      caption: input.caption,
      taken_on: input.taken_on,
    })
    .eq("id", input.id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw new PermissionDeniedError();
}

// Spec §5.2: delete the Storage object first, then the row. Its small copy goes
// in the same call; a photo that has none is no error (spec 2026-12-31 R16).
export async function deletePhoto(photo: PhotoRow): Promise<void> {
  const removed = await supabase()
    .storage.from(BUCKET)
    .remove([photo.storage_path, thumbPath(photo.storage_path)]);
  // 0 objects: already removed by an earlier, half-finished delete (or not
  // allowed); the row delete below applies the same rule and decides.
  if (removed.error) throw removed.error;
  const { data, error } = await supabase()
    .from("photos")
    .delete()
    .eq("id", photo.id)
    .select("id");
  if (error) throw error;
  if (data.length === 0) throw new PermissionDeniedError();
}

// Spec 2026-12-31 R7: the photos the family chose as covers, and when. An error,
// also of a server that does not have the table yet, leaves `data` empty: the
// page then takes it that nobody chose (R8).
export function usePhotoCovers(babyId: string) {
  return useQuery({
    queryKey: coversKey(babyId),
    queryFn: async (): Promise<PhotoCover[]> => {
      const { data, error } = await supabase()
        .from("photo_covers")
        .select("photo_id, chosen_at")
        .eq("baby_id", babyId);
      if (error) throw error;
      return data;
    },
    staleTime: 60_000,
  });
}

// Spec 2026-12-31 R9: choose a photo as the cover of its month, or choose it
// again. The server writes who chose and when.
export function useSetCover(babyId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (photoId: string): Promise<void> => {
      const { error } = await supabase()
        .from("photo_covers")
        .upsert(
          { photo_id: photoId, baby_id: babyId },
          { onConflict: "photo_id" },
        );
      if (error) throw error;
    },
    // R115: the photo may be gone, deleted on another phone. Not waited for: the
    // caller says what went wrong first.
    onError: () => {
      void queryClient.invalidateQueries({ queryKey: photosKey(babyId) });
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: coversKey(babyId) }),
  });
}
