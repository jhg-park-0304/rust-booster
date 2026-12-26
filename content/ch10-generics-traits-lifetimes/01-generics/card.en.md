## The one-line model

**A generic is code with the type left blank.** Whoever uses it fills the blank, and the body has to be right for any type that goes in.

```rust
fn largest_i32(list: &[i32]) -> &i32 { ... }
fn largest_char(list: &[char]) -> &char { ... }
```

Two functions with the same body and different types become one function with the type blank written as `T`.

```rust
fn largest<T>(list: &[T]) -> &T { ... }
```

The `<T>` after the name is a **declaration**: "this function has a type blank called `T`". Every `T` after that **uses** the blank.

## Where `<T>` is written

| Code | How to read it |
|---|---|
| `fn first<T>(list: &[T]) -> &T` | for any `T`, takes a slice of `T` and returns a reference to a `T` |
| `struct Point<T> { x: T, y: T }` | a point whose `x` and `y` have **the same** type |
| `struct Pair<A, B> { left: A, right: B }` | a pair whose two fields may have different types |
| `enum Option<T> { Some(T), None }` | a `T` is there or it is not |
| `enum Result<T, E> { Ok(T), Err(E) }` | the type of the success value and the type of the error are separate |
| `impl<T> Point<T> { ... }` | methods every `Point<T>` has |
| `impl Point<f64> { ... }` | methods only `Point<f64>` has |
| `fn with_right<C>(self, right: C) -> Pair<A, C>` | a type blank `C` declared by the method itself |

In `impl<T> Point<T>` the first `<T>` is the declaration and the second is a use. `impl Point<f64>` has no declaration, because `f64` is a type that already exists.

## Who fills the blank

The user of the code. Most of the time rustc infers it from the values.

| Code | The type filled in |
|---|---|
| `largest(&[3, 9, 4])` | `T = i32` |
| `Point { x: 1.5, y: 4.0 }` | `T = f64` |
| `"42".parse::<u32>()` | written out. The `::<...>` is called a turbofish |
| `let v: Vec<String> = Vec::new();` | written on the variable |

In one use, one `T` takes one type. `Point { x: 5, y: 4.0 }` needs `T` to be an integer and a float at once, so it does not compile.

## What the body may do

The body does not know what `T` is. It may do only **what every type can do.**

| Allowed | Not allowed |
|---|---|
| pass the value on and return it (a move) | compare with `>` or `==` |
| make a reference (`&list[0]`) | print with `{}` |
| put it in a struct or a `Vec` | copy it (`let a = list[0];`) |
| | add, call a method |

rustc checks a generic body **once, for every `T`**, regardless of the calls. A function that is only ever called with `i32` still fails to compile if its body is wrong for `String`. To do what the right-hand column lists, the signature has to say that `T` can do it. That is the trait of the next lesson.

## The cost

At compile time rustc makes a separate function for each type used. Call `largest` with `i32` and with `char`, and the executable holds two functions, the equivalents of `largest_i32` and `largest_char`. This is called monomorphization.

| | Generics |
|---|---|
| Run-time speed | the same as code written by hand for each type |
| The price | compile time and executable size grow with the number of types used |

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `fn f<T>(x: T)` | a function with one type blank, `T` |
| `fn f<T, U>(x: T, y: U)` | two type blanks. `T` and `U` may be the same or different |
| `f::<i64>(5)` | call it with `T` set to `i64` |
| `Point<i32>` | a `Point` with `i32` in the `T` blank |
| `&[T]` | a slice of `T`. It can borrow from an array or a `Vec` |

By convention a type blank is named with one capital letter: `T` for type, `K` and `V` for key and value, `E` for error.

## The reviewer's checkpoints

- **The same letter is the same type.** The `x` and `y` of `Point<T>`, or the `a` and `b` of `fn f<T>(a: T, b: T)`, must have one type. If they may differ, there have to be two letters.
- **Is the generic needed?** A `<T>` that is only ever used with one type just makes the code harder to read. Look at how many types it is really used with.
- **`impl<T>` or `impl Point<f64>`.** Whether a method exists on every type or on one is written on the `impl` line.
- **Is the error in the body or at the call?** An error in the body means "this is not right for every `T`", and no change to the calling code removes it.
- **Does it return a value or a reference?** `-> T` has to hand a value out, which takes a copy or a move. `-> &T` works for any `T`.
