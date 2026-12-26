## The one-line model

**Write the test first, watch it fail for the reason you expect, then implement just enough to make it pass.** A test nobody has seen fail is a test nobody knows the meaning of.

The Book's order is this.

1. Write a test that fails, and run it to make sure it fails **for the reason you expect**.
2. Write or change just enough code to make that test pass.
3. Tidy the code you just wrote, and make sure the tests still pass.
4. Go back to step 1.

This works because the logic lives in `src/lib.rs`. `search` is a function that takes two strings and returns a value. It can be given arguments and have its result checked without running the program from a command line.

## Failures come in kinds

"For the reason you expect" in step 1 matters. The same red means different things.

| The shape of the failure | What it means |
|---|---|
| A compile error | The test has not run yet. Nothing is known about what it checks |
| A panic with `not implemented` | It reached `unimplemented!()`. The test's `assert` did not run |
| `assertion ... failed` with `left` and `right` | The test compared values and they differed. **This is the failure to look for** |

## The signature of `search`

```rust
pub fn search<'a>(query: &str, contents: &'a str) -> Vec<&'a str> {
    let mut results = Vec::new();

    for line in contents.lines() {
        if line.contains(query) {
            results.push(line);
        }
    }

    results
}
```

`'a` is on `contents` and on the return type only. What the signature says is that **the lines returned point into `contents`**.

| Parameter | Lifetime | Meaning |
|---|---|---|
| `query: &str` | none written | Not used after the function ends. Unrelated to what is returned |
| `contents: &'a str` | `'a` | The return value borrows from it. `contents` has to stay alive while the results are in use |

Without `'a` it does not compile (`E0106`). There are two reference parameters, and the compiler does not guess which one the return value borrows from. The rule is the one from chapter 10.

The result being `Vec<&str>` and not `Vec<String>` can be read too. No line is copied. Each one only points at a place inside `contents`.

## What the body uses

| Expression | What it does |
|---|---|
| `contents.lines()` | An iterator over the lines. Each comes without its line break |
| `line.contains(query)` | `true` when `query` is in `line`. It is case-sensitive |
| `results.push(line)` | `line` is a `&'a str`: a reference into `contents` goes in |

The string in the test is written like this. The `\` right after the opening quote says not to put that line break into the string, so the text starts with `Rust:`.

```rust
let contents = "\
Rust:
safe, fast, productive.
Pick three.";
```

## The reviewer's checkpoints

- **Has anyone seen this test fail?** A test that arrives in one piece with its implementation is checked by breaking the implementation on purpose.
- **Does the lifetime in the signature match the body?** The signature alone should say what the return value borrows.
- **Are the edge inputs tested?** An empty search word, no matching line, several matching lines.
- **Does the test check more than one example?** Many implementations fit a single example. Without a test where two lines match, an implementation that returns only the first line passes.
