## The one-line model

**A struct holding a reference cannot outlive the original it borrows, and `<'a>` writes that fact into the type.** A signature with no lifetimes written still has lifetimes. Three rules fill them in.

## A struct holding a reference

```rust
struct Excerpt<'a> {
    part: &'a str,
}

impl<'a> Excerpt<'a> {
    fn len(&self) -> usize {
        self.part.len()
    }
}
```

| Code | How to read it |
|---|---|
| `struct Excerpt<'a>` | an `Excerpt` borrows something valid for `'a` |
| `part: &'a str` | that something is the string this field points at |
| `impl<'a> Excerpt<'a>` | declares `'a` and passes it to `Excerpt`. The shape of a generic's `impl<T> Point<T>` |

An `Excerpt` value may be used only until the original behind `part` goes away. Putting a borrow in a struct does not turn it into ownership.

`<'a>` spreads. A struct that holds an `Excerpt` as a field, a function that returns an `Excerpt`, and the `impl` of `Excerpt` all show the lifetime.

## The elision rules

In common shapes the lifetimes need not be written. rustc fills them in by these rules.

| Order | Rule |
|---|---|
| 1 | each reference among the arguments gets a lifetime of its own |
| 2 | if the arguments have exactly one lifetime, every reference in the result gets it |
| 3 | if `&self` or `&mut self` is among the arguments, references in the result get the lifetime **of `self`** |

If the result's lifetime is still not settled after the three rules, the code does not compile and the lifetimes have to be written.

| Signature | Rule applied | What the result is tied to |
|---|---|---|
| `fn first_word(s: &str) -> &str` | 2 | `s` |
| `fn longest(x: &str, y: &str) -> &str` | not settled | an error |
| `fn announce(&self, msg: &str) -> &str` | 3 | `self`. Not `msg` |
| `fn default_name() -> &str` | no reference among the arguments | an error |

The rules do not look at the body. They fill in from the shape of the signature alone.

## The lifetime of `&self` and the struct's `'a`

When a method of `Parser<'a>` returns a reference, two lifetimes are in play.

| Signature | What the result borrows | How long the result may be used |
|---|---|---|
| `fn rest(&self) -> &str` | the `Parser` value | while that `Parser` is alive |
| `fn rest(&self) -> &'a str` | the original the `Parser` borrows | while the original is alive. The `Parser` may be gone |

For a method that hands out what the struct itself borrowed, the second can be used more widely.

## `'_` and `'static`

| Code | How to read it |
|---|---|
| `Line<'_>` | there is a lifetime here. It gets no name and is left to the elision rules |
| `impl Line<'_>` | the declaration shortened, in an `impl` that never needs to say `'a` |
| `&'static str` | a `&str` valid until the program ends |

A string literal is a `&'static str`. It sits inside the executable and never goes away. A `'static` reference fits wherever any `'a` is asked for.

## Syntax you need for reading

| Code | How to read it |
|---|---|
| `Excerpt<'a>` | an `Excerpt` borrowing something valid for `'a` |
| `fn f<'a, T>(x: &'a str, t: T) -> &'a str where T: Display` | a signature with a lifetime, a type blank and a bound together. Read each on its own |
| `text.find(' ')` | returns the position of the first space as an `Option<usize>` |
| `doc.lines().next()` | returns the first line as an `Option<&str>` |

## The reviewer's checkpoints

- **A struct with `<'a>`.** Find what it borrows and who holds that original. A value that must outlive the original cannot borrow it and has to hold a `String`.
- **A reference returned by a method with nothing written is tied to `self`.** It does not come from another argument. If the method hands out the original the struct borrowed, check whether `&'a` is the right thing to write.
- **`'static`.** Tell apart returning a literal or a constant from an annotation added to silence an error. The second narrows what can be passed to the function down to literals.
- **A return type hiding a lifetime.** `-> Line` alone does not show that the result borrows an argument. Check that it is written `-> Line<'_>`.
- **How far the lifetime spread.** Adding `<'a>` to one struct changes every signature the type passes through.
