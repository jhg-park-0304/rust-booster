## The one-line model

**Code that borrows a collection, reads it by index and calls `clone` can be turned into code that is handed an iterator and moves the values `next()` gives.**

Here are `Config::build` from chapter 12 and `Config::build` from this chapter.

```rust
// Chapter 12. Borrows
fn build(args: &[String]) -> Result<Config, &'static str> {
    if args.len() < 3 {
        return Err("not enough arguments");
    }
    let query = args[1].clone();
    let file_path = args[2].clone();
```

```rust
// Chapter 13. Is handed the iterator
fn build(
    mut args: impl Iterator<Item = String>,
) -> Result<Config, &'static str> {
    args.next();

    let query = match args.next() {
        Some(arg) => arg,
        None => return Err("Didn't get a query string"),
    };
```

## Why clone is gone

`build` in chapter 12 borrowed `args`. A `String` cannot be taken out of a borrowed slice (`E0508`). For `Config` to have its own `String`s there was nothing to do but copy.

`build` in chapter 13 **takes ownership** of the iterator. The iterator of `env::args()` gives `String`s by value, so the `String` from `next()` just moves into a field of `Config`. The `Vec<String>` that `main` built with `collect()` goes away too.

## Reading the signature

```rust
mut args: impl Iterator<Item = String>
```

| Piece | Meaning |
|---|---|
| `impl Iterator<...>` | any type is accepted as long as it is an iterator. The `Args` of `env::args()` works, and so does `vec![...].into_iter()` passed from a test |
| `Item = String` | the items that iterator gives must be `String`. A `v.iter()`, which gives `&String`, is not accepted |
| `mut` | needed for calling `next()`. It is the function's internal business and makes no difference to the caller |

## Position is the number of next() calls

An iterator has no index. `args[1]` cannot be written, and which argument you get is decided by **which `next()` call it is.**

```rust
args.next();                  // the program name. Thrown away
let query = args.next()...    // the first argument
let file_path = args.next()...// the second argument
```

Leave out the first line and every value slips by one place. They are all `String`s, so the compiler says nothing.

## search as a chain too

```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    contents
        .lines()
        .filter(|line| line.contains(query))
        .collect()
}
```

The `let mut results = Vec::new()`, `for`, `if` and `push` of chapter 12 have become `filter` and `collect`. The `results` that sat outside and kept being changed is gone. The closure captures `query`.

## 13.4: the speed of loops and iterators

The Book measured the two `search` functions on a large text, and the results were nearly equal.

```text
test bench_search_for  ... bench:  19,620,300 ns/iter (+/- 915,700)
test bench_search_iter ... bench:  19,234,900 ns/iter (+/- 657,200)
```

In the Book's words, iterators "get compiled down to roughly the same code as if you'd written the lower-level code yourself". Rust calls this a **zero-cost abstraction:** writing at a higher level imposes no extra cost at run time. What was measured was a search for `the` in the full text of Sherlock Holmes.

## The reviewer's checkpoints

- **A function that takes `&[T]` or `&Vec<T>` and calls `clone()` inside.** If the caller does not use the collection afterwards, the function can be handed the values or an iterator and move them.
- **Code that reads positions with `next()`.** Count the calls from the top. Does it skip the items that have to be skipped?
- **A change that turns a loop into a chain.** Read the adapter names exactly. `filter` and `take_while`, `skip` and `take` compile when swapped and behave differently. Check also that the setup code that stood before the loop came along.
- **A change that turns a chain back into a loop "because loops are faster".** Ask for the measured numbers.
