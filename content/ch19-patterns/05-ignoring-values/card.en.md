## One-line model

**`_` does not touch the value, `_x` receives the value and then does not use it, and `..` skips everything that is not written.**

```rust
if let Some(_) = note { ... }           // only checks there is one. note is untouched
if let Some(_text) = note { ... }       // moves the String into _text. note cannot be used again
let Point { x, .. } = point;            // takes x out. The other fields are not looked at
```

## How the three differ

| | `_` | `_x` | `..` |
|---|---|---|---|
| Creates a name? | no | yes. It only silences the "unused variable" warning | no |
| Moves the value? | no | yes | no |
| How many it skips | one | one | all that remain. Possibly none |
| How long the value lives | nothing is bound, so not its concern | to the end of that scope | not its concern |

`_x` is an ordinary variable. A name that starts with `_` merely stops rustc from giving the `unused_variables` warning. Ownership and the time of drop are the same as for `x`.

## Where `_` is used

```rust
fn on_event(&self, _: Event, count: u32) { ... }     // a parameter the trait demands and this impl ignores
(Some(_), Some(_)) => ...                            // only checks that both hold a value
let (_, email, _) = entry;                           // takes out the middle one
```

A tuple, and a tuple-like variant, need the right number of positions, so each position you do not use gets its own `_`.

## `let _ =` throws the value away on the spot

```rust
let _guard = begin("load");     // has a name. Alive to the end of the scope
let _ = begin("parse");         // has no name. Dropped when this statement ends
```

A `_` binds nothing, so the value made on the right is a temporary with no owner and is gone when the statement ends. For values whose `Drop` means something (a lock guard, a file, a guard that measures time), this one character changes behaviour. For the guard of a `Mutex`, rustc stops it with an error.

```text
error: non-binding let on a synchronization lock
  |
6 |     let _ = counter.lock().unwrap();
  |         ^ this lock is not assigned to a binding and is immediately dropped
```

## `..`

```rust
let (first, .., last) = lap_times;            // tuple: skips the middle
let Settings { volume, .. } = settings;       // struct: skips the other fields
```

- In a tuple pattern `..` can be used **only once**. With two, there is no telling how many each should skip.
- In a struct pattern `..` goes at the very end.
- A struct pattern without `..` has to name every field. A missing one is `E0027`.

`..` also skips **fields that are added later**. It has the same nature as the `_` arm of an enum.

| Struct pattern | When a field is added |
|---|---|
| `Settings { volume, muted, theme }` | `E0027`. Someone has to look at this line again |
| `Settings { volume, muted, theme, .. }` | compiles as before. The new field is silently ignored |

In code that has to deal with every field (comparing, copying, saving, merging), write it without `..`. In code that only takes out the few fields it needs, `..` is right.

## Reviewer checkpoints

- **Does a `_x` take the value?** `Some(_x)` and `Err(_e)` move a value that is not `Copy`. To only check, write `_`.
- **Is the right side of a `let _ =` a guard?** Check that dropping it at once is intended. To keep it alive, give it a name such as `_guard`.
- **Is there a `..` in code that "has to deal with all of it"?** The compiler cannot tell you when a field is added.
- **Is a value thrown away with `_` an error?** `let _ = file.write_all(..)` throws a failure away. There has to be a reason that is acceptable.
