export type AssetKind = 'image' | 'audio' | 'binary';

export interface ImageEntry {
  kind: 'image';
  width: number;
  height: number;
  size: number;
  offset?: number;
  blob?: Blob;
}

export interface AudioEntry {
  kind: 'audio';
  size: number;
  offset?: number;
  blob?: Blob;
}

export interface BinaryEntry {
  kind: 'binary';
  size: number;
  offset?: number;
  blob?: Blob;
}

export type AssetEntry = ImageEntry | AudioEntry | BinaryEntry;

export type AssetEntries = Record<string, AssetEntry>;

export interface AssetsCatalog<T extends AssetEntries = AssetEntries> {
  entries: T;
  packPath?: string;
}

export interface ImageAsset {
  readonly kind: 'image';
  readonly width: number;
  readonly height: number;
  blob(): Promise<Blob>;
}

export interface AudioAsset {
  readonly kind: 'audio';
  blob(): Promise<Blob>;
}

export interface BinaryAsset {
  readonly kind: 'binary';
  blob(): Promise<Blob>;
}

export type Asset = ImageAsset | AudioAsset | BinaryAsset;

export type EntryToAsset<T> = T extends ImageEntry
  ? ImageAsset
  : T extends AudioEntry
    ? AudioAsset
    : T extends BinaryEntry
      ? BinaryAsset
      : never;

export interface Assets<T extends AssetEntries> {
  get<K extends keyof T>(path: K): EntryToAsset<T[K]>;
}

export interface BuildAssetsOptions {
  assetsBase: string;
  modulePath: string;
  packPath: string;
}
