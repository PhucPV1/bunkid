"use client";

import { useId } from "react";
import { ART_ICON_MARKUP, type ArtIconName } from "@/lib/art/iconMarkup";
import { useArtFamily } from "@/lib/hooks/useArtFamily";
import type { ArtFamily } from "@/lib/rules/art";

// Spec 2026-12-24 R5: one art icon. Ban đêm has its own amber drawing; Tối
// keeps the colours of the light themes.
export function ArtIconView({
  name,
  size,
  family,
  id,
  className,
}: {
  name: ArtIconName;
  size: number;
  family: ArtFamily;
  // Prefix of this instance's gradient ids: letters and digits only.
  id: string;
  className?: string;
}) {
  const markup = ART_ICON_MARKUP[name][family === "night" ? "night" : "light"];
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: markup.replaceAll("__ID__", id) }}
    />
  );
}

export function ArtIcon({
  name,
  size,
  className,
}: {
  name: ArtIconName;
  size: number;
  className?: string;
}) {
  // useId's punctuation differs between React versions; an id starts with a letter.
  const id = `ai${useId().replace(/[^A-Za-z0-9]/g, "")}`;
  return (
    <ArtIconView
      name={name}
      size={size}
      family={useArtFamily()}
      id={id}
      className={className}
    />
  );
}
