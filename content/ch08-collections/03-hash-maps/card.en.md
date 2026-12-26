## The one-line model

**A `HashMap<K, V>` is a table that finds a value by its key.** A lookup gives an `Option`, the map owns what is put into it, and there is no order.

## Creating, inserting, looking up

```rust
use std::collections::HashMap;

let mut scores = HashMap::new();
scores.insert(String::from("blue"), 10);    // the key and the value move into the map
let blue = scores.get("blue");              // Option<&i32>
let red = scores.get("red").copied().unwrap_or(0);
```

Unlike `Vec` and `String`, it is not a name that is brought in automatically, so it needs a `use`.

## Ways to look up

| Code | Type | When the key is missing |
|---|---|---|
| `map.get(&k)` | `Option<&V>` | `None` |
| `map.get_mut(&k)` | `Option<&mut V>` | `None`; does not create the key |
| `map.contains_key(&k)` | `bool` | `false` |
| `map[&k]` | `V` | **panic** |

`map[&k]` is read-only. `map[&k] = v` and `map[&k] += 1` do not compile.

## Inserting the same key again

| Code | Already there | Not there |
|---|---|---|
| `map.insert(k, v)` | **overwrites**; returns the old value as `Some(old)` | inserts; returns `None` |
| `map.entry(k).or_insert(v)` | leaves it alone | inserts |

`entry(k).or_insert(v)` returns a `&mut V` to that slot. That is how "start from 0 if missing, then add 1" fits on one line.

```rust
*counts.entry(word).or_insert(0) += 1;
```

## There is no order

```rust
for (key, value) in &map { ... }
```

The order of the loop is neither the order of insertion nor the order of the keys, and it **can differ from run to run.** When an order is needed, collect the keys into a `Vec` and `sort` it, or use a `BTreeMap`, which loops in key order.

## Types that can be keys

A key must be comparable for equality (`Eq`) and hashable (`Hash`).

| Works | Does not work |
|---|---|
| integers, `bool`, `char`, `String`, `&str`, tuples of these | `f64`, `f32` |
| structs and enums with `#[derive(PartialEq, Eq, Hash)]` | structs and enums without the derive |

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `HashMap<String, u32>` | a map that finds a `u32` by a `String` |
| `map.len()`, `map.is_empty()` | number of keys, whether there are none |
| `map.remove(&k)` | takes it out, as `Option<V>` |
| `x.copied()` | turns an `Option<&i32>` into an `Option<i32>` |
| `for (k, v) in &map` | receives each key and value by reference |

## Reviewer checkpoints

- **`map[&k]` and `.get(&k).unwrap()`.** What guarantees the key is there?
- **Where the result of a loop goes.** If it goes to output, a file, or a comparison in a test, the code leans on the order. So does code that breaks a tie.
- **`insert`.** Is overwriting intended? If the input can contain the same key twice, check whether the returned value is looked at.
- **`entry(k).or_insert(v)` in a place that only reads.** A key that was missing appears in the map.
- **A `get` or `insert` after `contains_key`.** The same key is looked up twice. `entry`, or `if let Some(v) = map.get(&k)`, does it in one.
- **`.unwrap_or(0)`.** As seen in chapter 6, check whether a missing key and a key whose value is 0 need to be told apart later.
