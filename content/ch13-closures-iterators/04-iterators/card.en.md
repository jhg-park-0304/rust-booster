## The one-line model

**An iterator is a value that gives the next item, wrapped in `Some`, every time `next()` is called, and gives `None` when there are no more. It remembers inside itself how far it has got.**

```rust
pub trait Iterator {
    type Item;

    fn next(&mut self) -> Option<Self::Item>;

    // every other method is built on next
}
```

`next` is the one method that has to be implemented. Everything else, `sum`, `map`, `filter`, `collect` and the rest, works by calling `next`.

`next` takes `&mut self`, because each call changes the internal state "where is next". So an iterator on which you call `next` yourself has to be held in a `let mut`.

```rust
let v = vec![10, 20, 30];
let mut it = v.iter();

it.next()   // Some(&10)
it.next()   // Some(&20)
it.next()   // Some(&30)
it.next()   // None
```

This is what `for` does. It takes an iterator and calls `next` until `None` comes out. `for` takes ownership of the iterator and treats it as `mut` inside, so an iterator handed to `for` needs no `mut`.

## Creating an iterator does nothing by itself

`v.iter()` only builds a small value that points at the first item of `v`. It reads no item and copies none. Work happens when someone calls `next`. This is called being **lazy.**

## What you get as an item

Three methods make an iterator from a collection, and the type of the items differs.

| Method | Written with `for` | Item type | The collection |
|---|---|---|---|
| `v.iter()` | `for x in &v` | `&T` | is lent. It is still there afterwards |
| `v.iter_mut()` | `for x in &mut v` | `&mut T` | is lent for changing |
| `v.into_iter()` | `for x in v` | `T` | is handed over. It cannot be used afterwards |

Items from `iter()` are references. That is why `it.next()` gives `Some(&10)`, not `Some(10)`.

## Methods that consume the iterator

`sum`, `count`, `collect`, `max` and `last` call `next` until `None` and return one result. Such methods take `self` by value. **They take the iterator and use it up.**

```rust
let it = v.iter();
let total: i32 = it.sum();   // it has moved into sum
let count = it.count();      // E0382: use of moved value
```

An iterator is a value that goes through once, in one direction. To look from the start again, make a new one from the collection. `v.iter()` costs next to nothing.

## The reviewer's checkpoints

- **Are the items `T` or `&T`?** Check that `&` and `*` are right in the comparisons and assignments after `iter()`. Where a value was needed, `iter()` was used and a `clone()` filled the gap, `into_iter()` may be the right call.
- **Is `v` used after `into_iter()` or `for x in v`?** The compiler stops it, and what is left behind as the fix is `v.clone()`.
- **Code that keeps an iterator in a variable and tries to use it twice.** The second use needs a new one.
- **Code that calls `next()` itself.** A `for` or `sum` after it sees only the items that are left. Check that skipping the first item was meant.
