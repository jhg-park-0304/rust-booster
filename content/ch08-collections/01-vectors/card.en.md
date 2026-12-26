## The one-line model

**A `Vec<T>` owns one block of memory on the heap.** Borrowing an element points into that block, and the `Vec` cannot be changed while such a reference is alive.

## Creating and adding

```rust
let mut v: Vec<i32> = Vec::new();   // an empty Vec
let mut v = vec![1, 2, 3];          // start with values
v.push(4);                          // add at the end
let last = v.pop();                 // take from the end: Option<i32>
```

One `Vec` holds **one type only**. To store several kinds of thing, make the element an enum with those kinds as its variants.

## Two ways to read

| Code | Type | Out of range |
|---|---|---|
| `v[i]`, `&v[i]` | `T`, `&T` | **panic** |
| `v.get(i)` | `Option<&T>` | `None` |

`v[i]` is an assumption: "this index always exists". It is the same kind of statement as `unwrap()` from chapter 6.

`let x = v[i];` works only when `T` is `Copy`. An element that is not `Copy`, such as a `String`, **cannot be taken out** by index, because a `Vec` cannot be left with a hole in the middle.

| You want to | Code |
|---|---|
| look only | `&v[i]`, `v.get(i)` |
| have a copy | `v[i].clone()` |
| take it out of the `Vec` | `v.remove(i)`, `v.pop()` |

## No changes while borrowed

```rust
let first = &v[0];
v.push(4);              // error: first is still used
println!("{first}");
```

This is the code from chapter 4. The reason lies in the block of memory. When there is no room left, `push` allocates a larger block and moves every element over. `first` would be left pointing into the old block.

The rule is not only about `push`. It covers **every method that takes `&mut self`**, such as `sort`, `remove` and `clear`. The compiler does not look at whether the block really moves; it looks at the signature of the method.

## Three ways to loop

| Code | Type of each element | Can `v` be used after the loop? |
|---|---|---|
| `for x in &v` | `&T` | yes |
| `for x in &mut v` | `&mut T`; change it with `*x = ...` | yes |
| `for x in v` | `T` | no, `v` is moved |

While the loop runs, `v` is borrowed. That is why `push` or `remove` on the same `v` is not allowed inside the loop.

## Syntax you need to read the code

| Code | How to read it |
|---|---|
| `Vec<String>` | a `Vec` holding `String`s |
| `vec![1, 2, 3]` | make a `Vec` from three values |
| `v.len()`, `v.is_empty()` | number of elements, whether there are none |
| `v.push(x)`, `v.pop()` | add at the end, take from the end |
| `v.remove(i)` | take out element `i` and shift the later ones down by one |
| `v.first()`, `v.last()` | first and last, as `Option<&T>` |
| `*x = 5` | put 5 in the place the reference `x` points to |

## Reviewer checkpoints

- **`v[i]`.** What guarantees `i < v.len()`? Check `v[0]`, `v[v.len() - 1]` and `v[i + 1]` against an empty `Vec` and against the last element.
- **`for i in 0..v.len()`.** Is the index really needed? If `for x in &v` will do, nothing can go out of range.
- **`v.remove(i)` inside a loop.** The later elements shift down and the indexes move with them. Each call does work proportional to the number of elements.
- **A `.clone()` added to get past a borrow error.** Is the copy needed, or would reordering the code remove it?
- **A `&Vec<T>` parameter.** As seen in chapter 4, `&[T]` accepts more arguments.
