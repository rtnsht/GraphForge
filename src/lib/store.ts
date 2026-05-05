/**
 * Pluggable share store.  Default = in-memory with TTL.  Swap with Redis,
 * Cloudflare KV, etc. by implementing the same interface.
 */
import { customAlphabet } from "nanoid";

const nanoid = customAlphabet("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ", 10);

export interface SharedGraph {
  id: string;
  payload: string; // already-validated JSON string of GraphForgeData
  createdAt: number;
  ttlMs: number;
}

export interface ShareStore {
  put(payload: string, ttlMs?: number): Promise<SharedGraph>;
  get(id: string): Promise<SharedGraph | null>;
}

const TTL_DEFAULT = 1000 * 60 * 60 * 24 * 7; // 7 days

class MemoryStore implements ShareStore {
  private map = new Map<string, SharedGraph>();
  async put(payload: string, ttlMs = TTL_DEFAULT): Promise<SharedGraph> {
    const id = nanoid();
    const entry: SharedGraph = { id, payload, createdAt: Date.now(), ttlMs };
    this.map.set(id, entry);
    return entry;
  }
  async get(id: string): Promise<SharedGraph | null> {
    const e = this.map.get(id);
    if (!e) return null;
    if (Date.now() - e.createdAt > e.ttlMs) {
      this.map.delete(id);
      return null;
    }
    return e;
  }
}

let _store: ShareStore | null = null;
export function shareStore(): ShareStore {
  if (!_store) _store = new MemoryStore();
  return _store;
}
