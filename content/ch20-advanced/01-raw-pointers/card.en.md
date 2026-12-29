## The model in one line

**`unsafe` is not a switch that turns checks off but a signature: "I checked this condition instead of rustc."**

rustc rejects code it cannot prove. Some of that code is actually right: code that works directly with hardware or the OS, or code that borrows two non-overlapping parts at once. `unsafe` is the syntax by which a person takes over responsibility in such a place.

## The five extra things `unsafe` allows

| | What you do | Covered in |
|---|---|---|
| 1 | Follow a raw pointer (`*p`) | this lesson |
| 2 | Call an `unsafe` function or method | this lesson |
| 3 | Read or change a `static mut` | next lesson |
| 4 | Implement an `unsafe` trait | next lesson |
| 5 | Read a field of a `union` | next lesson |

That is all of it. The borrow checker, type checking and index checks run **as usual** inside `unsafe`. Wrap a borrow error in `unsafe` and the same error comes out.

## Undefined behavior

When a condition you vouched for in `unsafe` is false, the result is not a panic but **undefined behavior** (UB). The compiler optimizes in the belief that there is no UB, so a program that has it is left with no promises at all. It may crash, it may produce a wrong value, and **it may produce the right value today**. That is why "I ran it and it works" is no argument for `unsafe` code.

## Raw pointers

```rust
let mut num = 5;
let r = &raw const num;      // *const i32
let w = &raw mut num;        // *mut i32

unsafe { *w += 1 };          // unsafe only when following it
```

| | `&T` / `&mut T` | `*const T` / `*mut T` |
|---|---|---|
| Reading and writing ones together | Not allowed | Allowed |
| Guarantee that the value is alive | Yes | No |
| Can it be null? | No | Yes |
| Is it `Copy`? | Only `&T` | Both |
| Making one | safe | safe |
| Following it | safe | **`unsafe`** |

`p.is_null()` only looks at whether the address is 0. After the value is dropped the pointer still holds the old address, so not being null does not mean being alive.

`p.add(n)` moves by `n` elements, not bytes. It may go only within the same allocation or exactly to its end. Any further is UB **even without reading**.

## `unsafe fn` and `unsafe { }`

The same word means two things that point in opposite directions.

```rust
/// # Safety
/// `p` must point to a live, initialized `i32`.
unsafe fn read(p: *const i32) -> i32 {      // sets a condition for the caller
    // SAFETY: the caller promised that p is valid.
    unsafe { *p }                            // says the condition has been checked
}
```

- `unsafe fn` is the side that **sets a condition**. The condition goes in a `# Safety` doc comment.
- `unsafe { }` is the side that **met it**. The reason goes in a `// SAFETY:` comment.
- The body of an `unsafe fn` is not permitted automatically either. Write a block again where it is needed.

Neither comment is syntax rustc asks for; both are conventions. Without them, though, the code cannot be reviewed.

## Safe abstraction

Using `unsafe` does not mean the whole function has to be an `unsafe fn`. Block things so that **no argument leads to UB**, and it can be offered as an ordinary function.

```rust
fn split_at_mut(values: &mut [i32], mid: usize) -> (&mut [i32], &mut [i32]) {
    let len = values.len();
    let ptr = values.as_mut_ptr();
    assert!(mid <= len);                     // this line makes the rest safe
    unsafe {
        (slice::from_raw_parts_mut(ptr, mid),
         slice::from_raw_parts_mut(ptr.add(mid), len - mid))
    }
}
```

`Vec`, `String`, `Rc` and `Mutex` are all made this way. There is `unsafe` inside, and no need to see it from outside.

## Reviewer's checkpoints

- Is this `unsafe` really needed? An existing safe API often does it: `split_at_mut`, `get_disjoint_mut`, `last()`, an iterator.
- Is there a `// SAFETY:` comment? Does it say **why** it is safe, answering each condition in the documentation, not just "this is safe"?
- Does the check it relies on (an `assert!`, a length comparison) come before the `unsafe`? If it is a `debug_assert!`, it is gone in a release build.
- Is it a plain `fn` that can cause UB for some argument? Then it needs a check, or it has to be an `unsafe fn`.
- Is the block wider than the expression that needs it? If so, the next `unsafe` operation slipped into it passes without a mark.
