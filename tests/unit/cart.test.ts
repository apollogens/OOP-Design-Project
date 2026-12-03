import assert from "node:assert/strict";
import test from "node:test";
import {
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  createCartStore,
  selectCartUnits,
} from "../../src/components/cart/cart-store.ts";
import { getCartQuantity, summarizeCart } from "../../src/domain/cart.ts";
import { formatPrice } from "../../src/lib/format-price.ts";

function envelope(items: unknown, version: unknown = CART_STORAGE_VERSION) {
  return JSON.stringify({ state: { items }, version });
}

function memoryStorage(initialValue?: string) {
  const contents = new Map([["unrelated", "keep"]]);
  if (initialValue !== undefined) contents.set(CART_STORAGE_KEY, initialValue);

  const reads: string[] = [];
  const writes: string[] = [];
  const storage = {
    getItem(key: string) {
      reads.push(key);
      return contents.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      writes.push(key);
      contents.set(key, value);
    },
    removeItem(key: string) {
      contents.delete(key);
    },
  };
  return { contents, reads, writes, storage };
}

function readyCart(fixture = memoryStorage()) {
  const cart = createCartStore(() => fixture.storage);
  cart.restore();
  return cart;
}

test("derives totals in minor units from the canonical catalog", () => {
  const cart = readyCart();
  const actions = cart.getState();
  const summary = () => summarizeCart(cart.getState().items);
  const expectTotals = (units: number, minorUnits: number) => {
    const { totalUnits, subtotalMinorUnits, totalMinorUnits } = summary();
    assert.deepEqual(
      [totalUnits, subtotalMinorUnits, totalMinorUnits],
      [units, minorUnits, minorUnits],
    );
    assert.equal(selectCartUnits(cart.getState()), units);
  };

  expectTotals(0, 0);
  actions.add("dome-lamp");
  actions.add("arc-candleholder");
  actions.add("fluid-vase");
  expectTotals(3, 927_300);

  assert.equal(actions.setQuantity("dome-lamp", 2), true);
  expectTotals(4, 1_232_900);
  assert.equal(summary().lines[0].lineTotalMinorUnits, 611_200);
  assert.match(
    formatPrice({ minorUnits: 1_232_900, currency: "RUB" }),
    /^12\s329\s₽$/,
  );

  assert.equal(actions.remove("fluid-vase"), true);
  expectTotals(3, 885_300);
  assert.equal(actions.clear(), true);
  expectTotals(0, 0);
  assert.equal(actions.clear(), false);
});

test("combines repeated additions and enforces the inclusive quantity bounds", () => {
  const cart = readyCart();
  const actions = cart.getState();
  assert.equal(actions.add("dome-lamp", 98), true);
  assert.equal(actions.add("dome-lamp"), true);
  const atLimit = cart.getState().items;
  assert.deepEqual(atLimit, [{ productId: "dome-lamp", quantity: 99 }]);
  assert.equal(actions.add("dome-lamp", 2), false);
  assert.equal(actions.increment("dome-lamp"), false);
  assert.equal(cart.getState().items, atLimit);
  assert.equal(actions.decrement("dome-lamp"), true);
  assert.equal(getCartQuantity(cart.getState().items, "dome-lamp"), 98);

  assert.equal(actions.setQuantity("dome-lamp", 1), true);
  assert.equal(actions.decrement("dome-lamp"), false);
  assert.equal(getCartQuantity(cart.getState().items, "dome-lamp"), 1);
  assert.equal(actions.remove("dome-lamp"), true);
  assert.deepEqual(cart.getState().items, []);
});

test("rejects unknown IDs, invalid quantities and no-op commands without writes", () => {
  const fixture = memoryStorage();
  const cart = readyCart(fixture);
  const actions = cart.getState();
  actions.add("dome-lamp");
  const initialItems = cart.getState().items;

  for (const quantity of [
    0,
    -1,
    0.5,
    100,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    assert.equal(actions.add("dome-lamp", quantity), false);
    assert.equal(actions.setQuantity("dome-lamp", quantity), false);
  }
  assert.equal(actions.add("legacy-product"), false);
  assert.equal(actions.setQuantity("legacy-product", 2), false);
  assert.equal(actions.setQuantity("fluid-vase", 2), false);
  assert.equal(actions.increment("fluid-vase"), false);
  assert.equal(actions.decrement("fluid-vase"), false);
  assert.equal(actions.remove("legacy-product"), false);
  assert.equal(actions.setQuantity("dome-lamp", 1), false);
  assert.equal(cart.getState().items, initialItems);
  assert.deepEqual(fixture.writes, [CART_STORAGE_KEY]);
});

test("starts neutral, blocks mutation during restoration and reads only once", () => {
  const initialValue = envelope([{ productId: "fluid-vase", quantity: 2 }]);
  const fixture = memoryStorage(initialValue);
  const cart = createCartStore(() => fixture.storage);
  const initial = cart.getInitialState();
  assert.equal(initial.ready, false);
  assert.deepEqual(initial.items, []);
  assert.deepEqual(fixture.reads, []);
  assert.equal(initial.add("dome-lamp"), false);
  assert.equal(initial.clear(), false);
  assert.equal(initial.confirm(), null);

  cart.restore();
  assert.equal(cart.getState().ready, true);
  assert.equal(cart.getState().storageStatus, "available");
  assert.deepEqual(cart.getState().items, [
    { productId: "fluid-vase", quantity: 2 },
  ]);
  assert.deepEqual(fixture.writes, []);
  assert.equal(fixture.contents.get(CART_STORAGE_KEY), initialValue);
  assert.equal(cart.getInitialState(), initial);

  initial.add("dome-lamp");
  fixture.contents.set(CART_STORAGE_KEY, initialValue);
  cart.restore();
  assert.deepEqual(fixture.reads, [CART_STORAGE_KEY]);
  assert.equal(selectCartUnits(cart.getState()), 3);
  assert.equal(cart.getInitialState().ready, false);
});

test("keeps stores isolated and persists only versioned IDs and quantities", () => {
  const fixture = memoryStorage();
  const first = readyCart(fixture);
  const otherSession = readyCart();
  first.getState().add("arc-candleholder", 2);
  assert.deepEqual(otherSession.getState().items, []);
  assert.deepEqual(
    JSON.parse(fixture.contents.get(CART_STORAGE_KEY) ?? "null"),
    {
      version: 1,
      state: { items: [{ productId: "arc-candleholder", quantity: 2 }] },
    },
  );
  assert.equal(fixture.contents.get("unrelated"), "keep");

  const reopened = readyCart(fixture);
  assert.equal(selectCartUnits(reopened.getState()), 2);
  reopened.getState().increment("arc-candleholder");
  assert.equal(selectCartUnits(first.getState()), 2);
  assert.equal(selectCartUnits(reopened.getState()), 3);
});

test("recovers malformed, missing-version and unsupported-version data without erasing it", () => {
  const staleItems = [{ productId: "dome-lamp", quantity: 1 }];
  for (const value of [
    "{truncated",
    "null",
    "[]",
    JSON.stringify({ state: { items: staleItems } }),
    envelope(staleItems, 0),
    envelope(staleItems, 2),
    envelope(staleItems, "1"),
    envelope({ items: staleItems }),
  ]) {
    const fixture = memoryStorage(value);
    const cart = readyCart(fixture);
    assert.equal(cart.getState().ready, true);
    assert.equal(cart.getState().storageStatus, "recovered");
    assert.deepEqual(cart.getState().items, []);
    assert.equal(fixture.contents.get(CART_STORAGE_KEY), value);
    assert.deepEqual(fixture.writes, []);

    assert.equal(cart.getState().add("fluid-vase"), true);
    assert.equal(cart.getState().storageStatus, "available");
    assert.equal(selectCartUnits(readyCart(fixture).getState()), 1);
  }
});

test("restores the first valid known line per ID and ignores tampered prices and metadata", () => {
  const encoded = JSON.stringify({
    version: 1,
    state: {
      items: [
        { productId: "dome-lamp", quantity: "1" },
        { productId: "discontinued-product", quantity: 3 },
        { productId: "arc-candleholder", quantity: 100 },
        { productId: "dome-lamp", quantity: 2, price: 1 },
        { productId: "dome-lamp", quantity: 99 },
        { productId: "arc-candleholder", quantity: 1 },
        { productId: "fluid-vase", quantity: 0.5 },
        null,
      ],
      ready: false,
      totalMinorUnits: 1,
      confirm: "invalid action",
    },
  });
  const fixture = memoryStorage(encoded);
  const cart = readyCart(fixture);
  const state = cart.getState();
  assert.equal(state.ready, true);
  assert.equal(state.storageStatus, "recovered");
  assert.deepEqual(state.items, [
    { productId: "dome-lamp", quantity: 2 },
    { productId: "arc-candleholder", quantity: 1 },
  ]);
  assert.equal(summarizeCart(state.items).totalMinorUnits, 885_300);
  assert.deepEqual(fixture.writes, []);
  assert.equal(typeof state.confirm, "function");
});

test("keeps a usable memory cart when storage resolution or reading fails", () => {
  const fixture = memoryStorage(
    envelope([{ productId: "fluid-vase", quantity: 1 }]),
  );
  const denyRead = () => {
    throw new Error("storage denied");
  };
  for (const resolveStorage of [
    () => undefined,
    denyRead,
    () => ({ ...fixture.storage, getItem: denyRead }),
  ]) {
    const cart = createCartStore(resolveStorage);
    cart.restore();
    assert.equal(cart.getState().ready, true);
    assert.equal(cart.getState().storageStatus, "unavailable");
    assert.equal(cart.getState().add("dome-lamp"), true);
    assert.equal(selectCartUnits(cart.getState()), 1);
    assert.equal(cart.getState().confirm()?.totalMinorUnits, 305_600);
    assert.equal(selectCartUnits(cart.getState()), 0);
  }
  assert.deepEqual(fixture.writes, []);
});

test("keeps a successful memory mutation when writing fails and saves the next change", () => {
  const fixture = memoryStorage();
  let blocked = true;
  const cart = createCartStore(() => ({
    ...fixture.storage,
    setItem(key, value) {
      if (blocked) throw new Error("quota exceeded");
      fixture.storage.setItem(key, value);
    },
  }));
  cart.restore();
  assert.equal(cart.getState().add("dome-lamp"), true);
  assert.equal(cart.getState().storageStatus, "unavailable");
  assert.equal(selectCartUnits(cart.getState()), 1);
  assert.deepEqual(fixture.writes, []);

  blocked = false;
  assert.equal(cart.getState().increment("dome-lamp"), true);
  assert.equal(cart.getState().storageStatus, "available");
  assert.equal(selectCartUnits(readyCart(fixture).getState()), 2);
  assert.deepEqual(fixture.writes, [CART_STORAGE_KEY]);
});

test("captures the current checkout summary and clears persistent state once", () => {
  const fixture = memoryStorage();
  const cart = readyCart(fixture);
  const { add, confirm } = cart.getState();
  assert.equal(confirm(), null);
  add("dome-lamp", 2);
  add("arc-candleholder");
  const summary = confirm();
  assert.equal(confirm(), null);
  assert.equal(selectCartUnits(cart.getState()), 0);
  assert.equal(selectCartUnits(readyCart(fixture).getState()), 0);
  assert.equal(fixture.writes.length, 3);
  assert.equal(summary?.totalUnits, 3);
  assert.equal(summary?.totalMinorUnits, 885_300);
  assert.deepEqual(
    summary?.lines.map(({ product, quantity }) => [product.id, quantity]),
    [
      ["dome-lamp", 2],
      ["arc-candleholder", 1],
    ],
  );
});
