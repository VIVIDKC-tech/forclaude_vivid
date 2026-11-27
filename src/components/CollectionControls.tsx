"use client";

import { useState, useTransition } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { createCollectionAction, deleteCollectionAction, renameCollectionAction } from "@/app/(app)/actions";

export function NewCollection() {
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        start(async () => {
          await createCollectionAction(name);
          setName("");
        });
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection name" className="input h-10 max-w-xs rounded-full text-[14px]" maxLength={60} />
      <button className="btn-primary btn-sm h-10" disabled={pending || !name.trim()}>
        <Plus size={15} /> Create
      </button>
    </form>
  );
}

export function CollectionHeader({ id, name, count }: { id: string; name: string; count: number }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {editing ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              await renameCollectionAction(id, value);
              setEditing(false);
            });
          }}
        >
          <input value={value} onChange={(e) => setValue(e.target.value)} className="input h-9 rounded-full text-[14px]" autoFocus maxLength={60} />
          <button className="btn-primary btn-sm" disabled={pending}>
            Save
          </button>
        </form>
      ) : (
        <h3 className="text-[18px] font-medium">
          {name} <span className="text-[14px] font-normal text-muted">· {count}</span>
        </h3>
      )}
      <div className="flex gap-1">
        <button type="button" onClick={() => setEditing((e) => !e)} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink" aria-label="Rename collection">
          <Pencil size={14} />
        </button>
        <button
          type="button"
          onClick={() => {
            if (confirm(`Delete the collection “${name}”? Machines stay in your favorites.`)) start(() => deleteCollectionAction(id));
          }}
          className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-danger"
          aria-label="Delete collection"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
