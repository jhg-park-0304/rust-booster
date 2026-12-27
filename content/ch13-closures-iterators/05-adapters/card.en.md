## The one-line model

**An adapter only takes an iterator and returns a new one. Work starts when the consumer at the end of the chain calls `next`, and items go through the whole chain one at a time.**

```rust
let big: Vec<i32> = v
    .iter()                // the start. Gives &i32
    .map(|x| x * 10)       // adapter. Gives i32
    .filter(|x| *x > 10)   // adapter. Gives only the i32s that pass
    .collect();            // consumer. Work starts here
```

An iterator's methods come in two kinds.

| | What it does | Examples |
|---|---|---|
| **Adapter** | returns a new iterator wrapped around the old one. Touches no item | `map`, `filter`, `enumerate`, `zip`, `skip`, `take`, `rev` |
| **Consumer** | calls `next` to take items out and returns one result | `collect`, `sum`, `count`, `max`, `last`, `for_each`, and the `for` loop |

## With no consumer, nothing happens

```rust
v.iter().map(|x| println!("{x}"));   // prints nothing
```

`map` builds an iterator that says "I will apply this closure later" and is done. Nobody calls `next`, so the closure never runs. rustc warns about it.

```text
warning: unused `Map` that must be used
  = note: iterators are lazy and do nothing unless consumed
```

## Items flow one at a time

A `filter` after a `map` does not mean "`map` everything, then `filter` everything". When the consumer asks for one item, that one item goes through `map` and then `filter`. Only then does the second item set off.

Two things follow.

- **There is no collection in between.** However many steps there are, the only `Vec` is the one `collect` builds.
- **Only as much work as needed is done.** Call `next()` twice and the closure runs for two items only. The same goes for `take(2)` and `find`.

## What the closure receives

| Method | The closure's argument | Why |
|---|---|---|
| `map(\|x\| ...)` | the item itself | it takes the item and turns it into another value |
| `filter(\|x\| ...)` | a **reference** to the item | it only looks. An item that passes has to go on to the next step as it is |

The items of `v.iter()` are already `&i32`. So in a `filter` after it, `x` is `&&i32`. To compare with a number, write `**x > 1`, or peel it off with a pattern, `|&&x| x > 1`. Field access and method calls follow references automatically, so `order.total` works as written.

## collect needs a destination type

`collect` can build many collections: `Vec`, `HashMap`, `HashSet`, `String` and more. Which one is decided by whoever writes the code.

```rust
let v2: Vec<i32> = v1.iter().map(|x| x + 1).collect();
let v2 = v1.iter().map(|x| x + 1).collect::<Vec<i32>>();
```

The item type has to match too. A chain that starts from `iter()` gives `&T`, so it becomes a `Vec<&T>`. For a `Vec<T>`, start from `into_iter()`.

## Closures capture the environment

```rust
fn shoes_in_size(shoes: Vec<Shoe>, shoe_size: u32) -> Vec<Shoe> {
    shoes.into_iter().filter(|s| s.size == shoe_size).collect()
}
```

The closure in `filter` uses the function's parameter `shoe_size`. `filter` hands the closure one item and nothing else, so the value to compare against comes in by capture. The three lessons before this one were for this single line.

## The reviewer's checkpoints

- **Is there a consumer at the end of the chain?** A `map` whose result is unused, or a chain received with `let _ =`, never runs.
- **Does the closure in `map` make a value, or change something?** A `map` that pushes or prints should be a `for` loop.
- **Does `.iter()` come right after `collect()`?** A `Vec` in between is built for nothing. Carry the chain on.
- **Is there a `cloned()` or `clone()` after `iter()`?** If the original is not used again, `into_iter()` does the same job with no copy.
