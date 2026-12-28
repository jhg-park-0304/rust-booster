## The one-line model

**A `Box<T>` is an owner that keeps one value on the heap and holds its address. Its size is always one pointer, and when the `Box` goes away, the value on the heap goes with it.**

```rust
let b = Box::new(5);   // 5 is on the heap, b (the address) on the stack
println!("{b}");       // used like the value
```

It looks like a reference, but it plays a different part.

| | `&T` | `Box<T>` |
|---|---|---|
| Owns the value? | no. It borrows | yes |
| `let b = a;` | copied. `a` stays usable | moved. `a` cannot be used |
| Size | one pointer | one pointer |
| At the end of its scope | nothing happens | the value on the heap is freed |

## Smart pointers

A type that acts like a pointer and carries more data or abilities than one is called a smart pointer. A reference only borrows a value, while a smart pointer usually **owns** the value it points at. `String` and `Vec<T>`, which you have used all along, are smart pointers too: they own data on the heap and keep information such as a length and a capacity with it.

A smart pointer is usually a struct, and it implements two traits.

| Trait | What it does | Section |
|---|---|---|
| `Deref` | lets `*` and `.` reach the value inside | 15.2 |
| `Drop` | sets the code that runs when the value goes out of scope | 15.3 |

This chapter covers four.

| Type | In one sentence | Section |
|---|---|---|
| `Box<T>` | one owner of a value on the heap | 15.1 |
| `Rc<T>` | several owners of one value | 15.4 |
| `RefCell<T>` | checks the borrowing rules while the program runs | 15.5 |
| `Weak<T>` | a reference that does not own | 15.6 |

## When to use a Box

A `Box` does nothing beyond putting the value on the heap. There are three cases for it.

| Case | Why a `Box` |
|---|---|
| a type whose size is not known at compile time is used where a size is required | the size of a `Box` is one pointer whatever the type inside |
| ownership of a large value is moved and copying should be avoided | only the pointer moves |
| you want to own any value that implements a particular trait | a trait object, covered in chapter 18 |

## Recursive types

The size of a type that holds itself cannot be computed.

```rust
enum List {
    Cons(i32, List),   // E0072: recursive type `List` has infinite size
    Nil,
}
```

The size of `List` is an `i32` plus the size of a `List`, and the size of that `List` is again an `i32` plus the size of a `List`. It never ends. rustc suggests "insert some indirection": hold **the address of where the value is**, not the value itself.

```rust
enum List {
    Cons(i32, Box<List>),   // one i32 and one pointer
    Nil,
}
```

| | What `Cons` holds | Size |
|---|---|---|
| `Cons(i32, List)` | a number and the whole rest of the list | cannot be computed |
| `Cons(i32, Box<List>)` | a number and the address of the rest of the list | fixed |

A tree is the same. Holding a child directly is `E0072`, and it is held as `Option<Box<Node>>`.

A `Vec<T>` keeps its elements on the heap, so it is indirection too. `children: Vec<Node>` compiles without a `Box`.

## Reviewer's checkpoints

- **A `Box` that is not needed.** A `Box` around a value whose size is already fixed, as in `Box<i32>`, `Box<String>` or `Vec<Box<T>>`, only adds one more heap allocation. Check whether one of the three cases above applies.
- **A `Box` is an owner.** Assigning it or passing it to a function moves it. It cannot be held in several places at once the way `&T` can. When that is needed, the tool is `Rc<T>` (15.4).
- **Code that fixed `E0072` with `&`.** A reference is indirection as well, but lifetimes then spread through the whole type and the data structure does not own its data. When the structure has to own its values, use a `Box`.
- **`Box<Option<T>>` and `Option<Box<T>>`.** The first allocates on the heap even for `None`. The second allocates nothing for `None`.
