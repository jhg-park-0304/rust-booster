## The model in one line

**A procedural macro is a Rust function that takes code (a `TokenStream`) and gives back code. Not the program but the compiler runs it, while building the program.**

```rust
#[proc_macro_derive(HelloMacro)]
pub fn hello_macro_derive(input: TokenStream) -> TokenStream {
    let ast: syn::DeriveInput = syn::parse(input).unwrap();   // read tokens into a structure
    let name = &ast.ident;
    quote! {                                                  // and back into tokens
        impl HelloMacro for #name { /* ... */ }
    }
    .into()
}
```

Where `macro_rules!` is a rule, "this shape becomes that code", this is ordinary code. It can count fields, check conditions and choose the wording of an error.

## Three kinds

| | How it is attached | What it takes | The code it gives back |
|---|---|---|---|
| derive | `#[derive(HelloMacro)]` | A struct, enum or union | Is **added beside** the original |
| attribute | `#[route(GET, "/")]` | What is in the parentheses, and the item it is on | **Replaces** the original item |
| function-like | `sql!(SELECT * FROM posts)` | The tokens in the parentheses | Replaces the call |

A derive cannot change the original struct. An attribute can do anything: move the body of a function, or remove it altogether. Of the two, the attribute is the one to review with more care.

## Why the crates are split

For the compiler to run it, it has to be built already. So a macro has a crate of its own.

```toml
# hello_macro_derive/Cargo.toml
[lib]
proc-macro = true
```

- The macro cannot be used inside the crate that defines it. Its tests go in `tests/`.
- A proc-macro crate offers only macros as `pub`. The trait lives in another crate. They come in pairs, like `serde` and `serde_derive`, and the first re-exports the second.

## syn and quote

The standard library gives you tokens only. Two crates are the standard in practice.

| Crate | What it does |
|---|---|
| `syn` | Reads tokens into structures such as `DeriveInput` and `ItemFn` |
| `quote` | Turns the code inside `quote! { ... }` into tokens. `#name` puts in a variable and `#( ... ),*` repeats |

This app has both crates linked already. In a project of your own, list them in `[dependencies]`.

## Four things to know

**1. A macro does not know types.** It runs before names are resolved and types are checked. Where `UserId` is written, it knows only the text `UserId`.

**2. The generated code is resolved at the call.** The name `HelloMacro` is looked up in the calling crate. A macro offered to others writes the full path, as in `::hello_macro::HelloMacro`.

**3. Generics do not come along by themselves.** `impl #name` breaks on `Page<T>`. Use `ast.generics.split_for_impl()`.

**4. Errors are the macro's job too.** `unwrap()` and `panic!` point at the derive line and say `panicked`. `syn::Error::new_spanned(token, "...")` points at the place that is wrong and says the sentence you wrote.

## The cost

- **Compile time.** The macro crate and `syn` are built first, and the macro runs at every place it is attached.
- **Trust.** A macro is a program that runs on the computer doing the build. It can read files and use the network. Look at such a dependency with that in mind.
- **Reading.** The expanded code is not in the repository. See it with `cargo expand`.

## Reviewer's checkpoints

- Would a generic function, a default method of a trait, or `macro_rules!` not do?
- What happens with a shape it does not support (an enum, a tuple struct, generics)?
- If an attribute macro moves the body, do `return`, `?` and `.await` still mean the same?
- Does the generated code write names with their full path?
- Is a type guessed from its text anywhere (such as checking that it starts with `"Option"`)?
