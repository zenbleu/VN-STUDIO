import React, { useMemo, useRef, useState } from 'react';
import { Music, Plus, Trash2, Upload, Image as ImageIcon } from 'lucide-react';
import type { AssetCategory, AssetItem, VNProject } from '../../types/project';
import { createId } from '../../utils/id';
import {
  EmptyState,
  FieldLabel,
  LineTabs,
  ModuleHeader,
  PrimaryButton,
  SecondaryButton,
  SelectInput,
  TextArea,
  TextInput,
} from '../ui/Primitives';

const ASSET_TABS: Array<{ id: 'all' | AssetCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'background', label: 'Backgrounds' },
  { id: 'sprite', label: 'Sprites' },
  { id: 'cg', label: 'CG Art' },
  { id: 'bgm', label: 'BGM' },
  { id: 'sfx', label: 'SFX' },
  { id: 'voice', label: 'Voice' },
];

export function AssetsView({
  project,
  onChange,
}: {
  project: VNProject;
  onChange: (updater: (prev: VNProject) => VNProject) => void;
}) {
  const [tab, setTab] = useState<'all' | AssetCategory>('all');
  const [selectedId, setSelectedId] = useState<string | null>(project.assets[0]?.id ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => (tab === 'all' ? project.assets : project.assets.filter((a) => a.category === tab)),
    [project.assets, tab],
  );

  const selected = project.assets.find((a) => a.id === selectedId) ?? null;

  const getUsageCount = (assetId: string) =>
    project.chapters.reduce(
      (sum, ch) =>
        sum +
        ch.scenes.reduce(
          (s2, sc) => s2 + sc.blocks.filter((b) => b.assetId === assetId).length,
          0,
        ),
      0,
    );

  const addAssetPlaceholder = () => {
    const category: AssetCategory = tab === 'all' ? 'background' : tab;
    const item: AssetItem = {
      id: createId('ast'),
      name: `New ${category.toUpperCase()} Asset`,
      category,
      fileName: `${category}_${project.assets.length + 1}.${['bgm', 'sfx', 'voice'].includes(category) ? 'ogg' : 'png'}`,
      mimeType: ['bgm', 'sfx', 'voice'].includes(category) ? 'audio/ogg' : 'image/png',
      tags: [],
      description: '',
      gradientPreset: 'linear-gradient(135deg, #2b1d24 0%, #1a151c 100%)',
    };
    onChange((prev) => ({ ...prev, assets: [item, ...prev.assets] }));
    setSelectedId(item.id);
  };

  const handleFileUpload = (file: File, targetId?: string) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
      if (!dataUrl) return;
      if (targetId) {
        onChange((prev) => ({
          ...prev,
          assets: prev.assets.map((a) =>
            a.id === targetId
              ? { ...a, fileName: file.name, mimeType: file.type, dataUrl }
              : a,
          ),
        }));
      } else {
        const isAudio = file.type.startsWith('audio/');
        const cat: AssetCategory = tab !== 'all' ? tab : isAudio ? 'bgm' : 'background';
        const item: AssetItem = {
          id: createId('ast'),
          name: file.name.replace(/\.[^.]+$/, ''),
          category: cat,
          fileName: file.name,
          mimeType: file.type,
          dataUrl,
          tags: [],
          description: '',
        };
        onChange((prev) => ({ ...prev, assets: [item, ...prev.assets] }));
        setSelectedId(item.id);
      }
    };
    reader.readAsDataURL(file);
  };

  const updateAsset = (id: string, patch: Partial<AssetItem>) => {
    onChange((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader
        title="Asset Manager"
        subtitle="Organize backgrounds, character sprites, CG illustrations, BGM, SFX, and voice files—all stored locally offline."
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(file);
                e.target.value = '';
              }}
            />
            <SecondaryButton type="button" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Local File</span>
            </SecondaryButton>
            <PrimaryButton type="button" onClick={addAssetPlaceholder}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Asset Record</span>
            </PrimaryButton>
          </>
        }
      />

      <LineTabs
        tabs={ASSET_TABS.map((t) => ({
          id: t.id,
          label: t.label,
          count:
            t.id === 'all'
              ? project.assets.length
              : project.assets.filter((a) => a.category === t.id).length,
        }))}
        active={tab}
        onChange={setTab}
      />

      {filtered.length === 0 ? (
        <EmptyState
          title="No assets in this category"
          description="Register an asset placeholder now or upload an image/audio file directly into your offline project."
          action={
            <PrimaryButton type="button" onClick={addAssetPlaceholder}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Asset Record</span>
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_340px]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const isAudio = ['bgm', 'sfx', 'voice'].includes(item.category);
              const active = item.id === selectedId;
              const usage = getUsageCount(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                    active
                      ? 'border-[#f2b6c6]/60 bg-[#231b22]'
                      : 'border-[#f2b6c6]/14 bg-[#171418] hover:border-[#f2b6c6]/35'
                  }`}
                >
                  <div
                    className="flex aspect-video w-full items-center justify-center border-b border-[#f2b6c6]/10"
                    style={
                      !item.dataUrl
                        ? {
                            background:
                              item.gradientPreset ??
                              'linear-gradient(135deg, #251a20 0%, #161318 100%)',
                          }
                        : undefined
                    }
                  >
                    {item.dataUrl && !isAudio ? (
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : isAudio ? (
                      <Music className="h-7 w-7 text-[#f2b6c6]/70" />
                    ) : (
                      <ImageIcon className="h-7 w-7 text-[#f2b6c6]/50" />
                    )}
                  </div>
                  <div className="p-3.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8a7f85]">
                      <span className="capitalize text-[#f2b6c6]">{item.category}</span>
                      <span className="tabular-nums">{usage} used</span>
                    </div>
                    <p className="mt-1 truncate font-display text-sm font-medium text-[#f5eff1]">
                      {item.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[#7e7379]">{item.fileName}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <aside className="flex flex-col gap-4 self-start rounded-lg border border-[#f2b6c6]/14 bg-[#171418] p-5">
            {!selected ? (
              <p className="py-8 text-center text-xs text-[#8a7f85]">Select an asset to inspect.</p>
            ) : (
              <>
                <div className="flex items-center justify-between border-b border-[#f2b6c6]/12 pb-3">
                  <span className="font-mono text-xs text-[#f2b6c6]">{selected.id}</span>
                  <button
                    type="button"
                    aria-label={`Delete asset ${selected.name}`}
                    onClick={() => {
                      onChange((prev) => ({
                        ...prev,
                        assets: prev.assets.filter((a) => a.id !== selected.id),
                      }));
                      setSelectedId(null);
                    }}
                    className="cursor-pointer rounded p-1.5 text-[#8a7f85] hover:bg-[#f28b96]/15 hover:text-[#f28b96]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {selected.dataUrl && ['bgm', 'sfx', 'voice'].includes(selected.category) && (
                  <audio controls src={selected.dataUrl} className="w-full" />
                )}

                <div>
                  <FieldLabel htmlFor="ast-name">Asset name</FieldLabel>
                  <TextInput
                    id="ast-name"
                    value={selected.name}
                    onChange={(e) => updateAsset(selected.id, { name: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <FieldLabel htmlFor="ast-cat">Category</FieldLabel>
                    <SelectInput
                      id="ast-cat"
                      value={selected.category}
                      onChange={(e) =>
                        updateAsset(selected.id, { category: e.target.value as AssetCategory })
                      }
                    >
                      <option value="background">Background</option>
                      <option value="sprite">Sprite</option>
                      <option value="cg">CG Illustration</option>
                      <option value="bgm">BGM</option>
                      <option value="sfx">SFX</option>
                      <option value="voice">Voice</option>
                    </SelectInput>
                  </div>
                  <div>
                    <FieldLabel htmlFor="ast-file">Filename</FieldLabel>
                    <TextInput
                      id="ast-file"
                      value={selected.fileName}
                      onChange={(e) => updateAsset(selected.id, { fileName: e.target.value })}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <FieldLabel htmlFor="ast-desc">Description</FieldLabel>
                  <TextArea
                    id="ast-desc"
                    rows={3}
                    value={selected.description}
                    onChange={(e) => updateAsset(selected.id, { description: e.target.value })}
                  />
                </div>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#f2b6c6]/30 bg-[#141115] px-3 py-2.5 text-xs text-[#d9ced3] hover:border-[#f2b6c6]/60">
                  <Upload className="h-3.5 w-3.5 text-[#f2b6c6]" />
                  <span>{selected.dataUrl ? 'Replace attached file' : 'Attach local image/audio'}</span>
                  <input
                    type="file"
                    accept="image/*,audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f, selected.id);
                      e.target.value = '';
                    }}
                  />
                </label>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
