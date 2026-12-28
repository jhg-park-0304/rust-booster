## The one-line model

**A `RefCell<T>` does not remove the borrowing rules. It moves the time they are checked from compile time to run time. Breaking them is a panic in place of a compile error.**

```rust
use std::cell::RefCell;

let log = RefCell::new(Vec::new());   // log is not mut
log.borrow_mut().push("a");           // and the Vec inside can still be changed
```

## Interior mutability

The rule in chapter 4 was "nothing can be changed through a `&T`". But there are cases where **a value that does not change as seen from outside has to record something inside.**

```rust
struct Counter {
    hits: u32,
}

impl Counter {
    fn record(&self) {
        self.hits += 1;    // E0594: `self` is a `&` reference, so it cannot be written to
    }
}
```

If `record` can be changed to `&mut self`, that is the answer. Sometimes it cannot: a trait has fixed it as `&self`, or the value is shared through an `Rc` and only a `&` can be had. Then the field is wrapped in a `RefCell`.

```rust
struct Counter {
    hits: RefCell<u32>,
}

impl Counter {
    fn record(&self) {
        *self.hits.borrow_mut() += 1;
    }
}
```

Changing the value inside through `&self` in this way is called **interior mutability.**

## borrow and borrow_mut

| Method | Returns | Corresponds to | Fails when |
|---|---|---|---|
| `borrow()` | `Ref<T>` | `&T` | a `RefMut` is alive |
| `borrow_mut()` | `RefMut<T>` | `&mut T` | any `Ref` or `RefMut` is alive |

The rule is the one from chapter 4: **many readers, or one writer.** A `RefCell` counts at run time how many borrows are out, and panics when a call comes that breaks the rule.

```text
RefCell already borrowed             when borrow_mut() failed
RefCell already mutably borrowed     when borrow() failed
```

`Ref` and `RefMut` are guards (15.3). **The borrow ends when that value goes away.**

```rust
log.borrow_mut().push("a");       // the RefMut goes away when this statement ends
log.borrow_mut().push("b");       // fine

let w = log.borrow_mut();         // borrowed for as long as w is alive
log.borrow_mut().push("c");       // panic
```

To check without panicking, use `try_borrow()` and `try_borrow_mut()`. They return a `Result`.

## Rc<RefCell<T>>

An `Rc<T>` has several owners but is read-only. A `RefCell<T>` allows changes through a `&`. Put together, **several owners can change the same value.**

```rust
let stock = Rc::new(RefCell::new(5));
let other = Rc::clone(&stock);

*other.borrow_mut() -= 1;
println!("{}", stock.borrow());    // 4
```

The order is `Rc<RefCell<T>>`. The `Rc` outside takes care of the sharing, and the `RefCell` inside takes care of the changing.

## The four types compared

| | Owners | Borrow check | Can it be changed? |
|---|---|---|---|
| `Box<T>` | one | at compile time | if `mut` |
| `Rc<T>` | several | at compile time | no |
| `RefCell<T>` | one | at run time | even when not `mut` |
| `Rc<RefCell<T>>` | several | at run time | by any owner |

## Reviewer's checkpoints

- **A `RefCell` hands the check the compiler was doing over to people.** In code with a `RefCell`, "it compiles" does not mean the borrows are safe. For every `borrow_mut()` you have to work out yourself "could another guard be alive right now?"
- **Code that calls another function while a guard is held in a variable.** If, after `let x = cell.borrow_mut();`, there is a call that can borrow that `cell` again, it is a candidate for a panic. Look at callbacks, other methods, and other `Rc`s pointing at the same value.
- **The panic happens only for certain inputs.** Check whether the tests cover the cases where "two arguments point at the same value", such as a transfer to the same account, or adding a node as its own child.
- **Code that uses a `RefCell` where `&mut self` would do.** A bug that was caught at compile time becomes a panic at run time. The legitimate reasons are "a trait requires `&self`" and "the value is shared through an `Rc`".
- **Code with `Rc<RefCell<T>>` everywhere.** It may be a design that tries to share and change everything, as in Python. See whether it can be restructured so that one owner holds the value and passes it as `&mut`.
- **For a small `Copy` value** (a counter, a flag), `Cell<T>` is simpler. It has only `get` and `set`, and with no guards there is nothing to panic.
