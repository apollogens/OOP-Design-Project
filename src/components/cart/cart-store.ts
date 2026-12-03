import { persist, type PersistStorage } from "zustand/middleware";
import { createStore } from "zustand/vanilla";
import {
  addCartItem,
  countCartUnits,
  EMPTY_CART,
  getCartQuantity,
  isCartQuantity,
  removeCartItem,
  setCartQuantity,
  summarizeCart,
  type CartItem,
  type CartSummary,
} from "../../domain/cart.ts";
import { getProduct } from "../../domain/products.ts";

export const CART_STORAGE_KEY = "oop.cart";
export const CART_STORAGE_VERSION = 1;

type PersistedCart = { items: readonly CartItem[] };
type StorageStatus = "available" | "recovered" | "unavailable";
type CartStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type CartState = PersistedCart & {
  ready: boolean;
  storageStatus: StorageStatus;
  add: (productId: string, quantity?: number) => boolean;
  setQuantity: (productId: string, quantity: number) => boolean;
  increment: (productId: string) => boolean;
  decrement: (productId: string) => boolean;
  remove: (productId: string) => boolean;
  clear: () => boolean;
  confirm: () => CartSummary | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function decodeCart(raw: string): PersistedCart & { recovered: boolean } {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return { items: EMPTY_CART, recovered: true };
  }

  if (
    !isRecord(payload) ||
    payload.version !== CART_STORAGE_VERSION ||
    !isRecord(payload.state) ||
    !Array.isArray(payload.state.items)
  ) {
    return { items: EMPTY_CART, recovered: true };
  }

  const items: CartItem[] = [];
  const seen = new Set<string>();
  const entries: readonly unknown[] = payload.state.items;
  let recovered =
    Object.keys(payload).length !== 2 ||
    Object.keys(payload.state).length !== 1;
  for (const entry of entries) {
    if (
      !isRecord(entry) ||
      typeof entry.productId !== "string" ||
      !isCartQuantity(entry.quantity) ||
      seen.has(entry.productId)
    ) {
      recovered = true;
      continue;
    }

    const product = getProduct(entry.productId);
    if (!product) {
      recovered = true;
      continue;
    }

    recovered ||= Object.keys(entry).length !== 2;
    items.push({ productId: product.id, quantity: entry.quantity });
    seen.add(product.id);
  }

  return { items, recovered };
}

export function selectCartUnits(state: CartState): number {
  return countCartUnits(state.items);
}

export function createCartStore(
  resolveStorage: () => CartStorage | undefined = () =>
    typeof window === "undefined" ? undefined : window.localStorage,
) {
  let restoreStarted = false;
  let storage: CartStorage | undefined;
  let readStatus: StorageStatus = "available";

  const store = createStore<CartState>()<[["zustand/persist", PersistedCart]]>((
    setTransient,
    getState,
    api,
  ) => {
    function updateStorageStatus(storageStatus: StorageStatus) {
      if (getState().storageStatus !== storageStatus) {
        setTransient({ storageStatus });
      }
    }

    const persistence: PersistStorage<PersistedCart> = {
      getItem(name) {
        try {
          storage = resolveStorage();
          if (!storage) {
            readStatus = "unavailable";
            return null;
          }
          const raw = storage.getItem(name);
          if (raw === null) return null;

          const { items, recovered } = decodeCart(raw);
          if (recovered) readStatus = "recovered";
          return { state: { items }, version: CART_STORAGE_VERSION };
        } catch {
          // Avoid overwriting a saved cart that this session could not read.
          storage = undefined;
          readStatus = "unavailable";
          return null;
        }
      },
      setItem(name, payload) {
        if (!storage) return;
        let status: StorageStatus = "available";
        try {
          storage.setItem(name, JSON.stringify(payload));
        } catch {
          status = "unavailable";
        }
        updateStorageStatus(status);
      },
      removeItem(name) {
        storage?.removeItem(name);
      },
    };

    const initialize = persist<CartState, [], [], PersistedCart>(
      (set, get) => {
        function mutate(
          update: (items: readonly CartItem[]) => readonly CartItem[],
        ) {
          const { ready, items } = get();
          if (!ready) return false;
          const nextItems = update(items);
          if (nextItems === items) return false;
          set({ items: nextItems });
          return true;
        }

        function changeQuantity(productId: string, amount: 1 | -1) {
          return mutate((items) =>
            setCartQuantity(
              items,
              productId,
              getCartQuantity(items, productId) + amount,
            ),
          );
        }

        return {
          items: EMPTY_CART,
          ready: false,
          storageStatus: "available",
          add: (productId, quantity = 1) =>
            mutate((items) => addCartItem(items, productId, quantity)),
          setQuantity: (productId, quantity) =>
            mutate((items) => setCartQuantity(items, productId, quantity)),
          increment: (productId) => changeQuantity(productId, 1),
          decrement: (productId) => changeQuantity(productId, -1),
          remove: (productId) =>
            mutate((items) => removeCartItem(items, productId)),
          clear: () => mutate((items) => (items.length ? EMPTY_CART : items)),
          confirm() {
            const { ready, items, clear } = get();
            if (!ready || !items.length) return null;
            const summary = summarizeCart(items);
            if (summary.lines.length !== items.length || !clear()) return null;
            return summary;
          },
        };
      },
      {
        name: CART_STORAGE_KEY,
        version: CART_STORAGE_VERSION,
        storage: persistence,
        partialize: ({ items }) => ({ items }),
        skipHydration: true,
        onRehydrateStorage: () => (_state, error) => {
          setTransient({
            ready: true,
            storageStatus: error ? "unavailable" : readStatus,
          });
        },
      },
    );
    return initialize(setTransient, getState, api);
  });

  return {
    getState: store.getState,
    getInitialState: store.getInitialState,
    subscribe: store.subscribe,
    restore() {
      if (restoreStarted) return;
      restoreStarted = true;
      void store.persist.rehydrate();
    },
  };
}
