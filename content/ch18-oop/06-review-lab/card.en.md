## What this lesson does

In the five lessons before this, the compiler and the program's output knew the answer. Here you look at **code that compiles, has no warnings, and prints what the test expects.** Whether its structure fits the requirements is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Among implementations that print the same output, pick the one that fits the requirements and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are graded against a rubric. A right pick whose reasons do not connect to the requirements gets partial credit.

## The view of this chapter: which side has to stay open

The tools of this chapter are all about "what is open and what is closed". The three ways to express the same value each open a different side.

| Form | What is open | What is closed | What the compiler checks |
|---|---|---|---|
| enum and `match` | the operations. A new `match` can be written anywhere | the list of kinds | does every `match` handle every variant |
| trait object | the list of kinds. Another crate adds a type | the operations. Only the methods written in the trait | does a new type implement every required method |
| a type per state | nothing | the kinds, and the methods callable on each | does this value have that method now. Has it already been moved |

The question to ask when reading requirements is "what will be added later?" If kinds are added, a trait object; if operations are added, an enum; if an order has to be kept, types.

## What the compiler guarantees and what it does not

If the code compiled, these can be trusted.

| What the compiler guarantees | What keeps it |
|---|---|
| a private field is not read or written outside its module | `E0616`, `E0451` |
| a type that implements a trait has every required method | `E0046` |
| a `match` with no `_` handles every variant | `E0004` |
| a moved value is not used again | `E0382` |
| a trait used as `dyn` is dyn compatible | `E0038` |

rustc does not check these.

| Not checked | Example | Symptom |
|---|---|---|
| whether a `_` arm or a default method is the right answer for a new case | `_ => true`, `fn content(&self) -> &str { "" }` | a new state silently gets the old answer |
| whether the side receiving a trait object checks the kind again | `match rule.name()` | a type added from outside is ignored |
| the relation between fields opened as `pub` | a list and its precomputed sum, both `pub` | one side changes and the value goes out of step |
| how an inside handed out through `&mut` is used | `fn items_mut(&mut self) -> &mut Vec<T>` | private, with no protection |
| whether every path after a `take()` puts the state back | a `return` or `?` between the `take()` and the assignment | the state stays `None` and the next call panics |
| whether a silently ignored call fits the requirements | `approve()` on a draft | nothing happens, with no error |
| whether the `match` from text to enum produces every variant | `"open" => Status::Open` | a new variant is never read from storage |
| whether the machinery is needed | an `Option<Box<dyn State>>` for two states | it behaves correctly. There is more room for bugs |

## Reading order

**1. Find "what gets added" and "what has to hold" in the requirements.**

| What the requirements say | What it means |
|---|---|
| "another team, another crate adds one" | the list of kinds has to stay open. A trait object |
| "when one is added, every place to change must be known" | the list has to be closed. An enum |
| "read from storage", "handled as one list" | the state is a run-time value. Types alone will not do |
| "such code must not compile" | block it with types |
| "must always match" | close the ways in that can break the relation |

**2. On seeing `dyn`, read the methods of the trait.** Do the methods do the work, or only report a name or a kind? If the receiving side has a `match` on a string or an `if` that asks the kind, there is one more dispatch, and that one is closed.

**3. Look for `_` in every `match` on a state enum.** `matches!` and `if let` are the same. Work out by hand what a new variant does on that line.

**4. On seeing `take()` or `std::mem::replace`, count every way out below it.** For each `return`, each `?` and each call that can panic, see whether the state was put back.

**5. Mark `pub` fields and methods that return a `&mut`.** If the struct has a precomputed value or a relation between fields, those ways in can break the relation.

**6. Look for calls that are silently ignored.** "Stays as it is", returns `None`, returns `false`. Hold each against the requirements: is it a failure the caller needs to know about?

## Three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens for which input or change. "It is not extensible" alone is weak. "When another team puts in a rule named `"bulk"`, the `match` on line 98 does not know it, and the `_ => 0` on line 101 makes the discount 0" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | under some use a value goes wrong, there is a panic, or an extension the requirements ask for silently does not work |
| minor | it behaves correctly but uses machinery that is not needed, or leaves room for a bug |
| nit | style |

## Do not write claims you have not checked

These are not problems in the code of this chapter.

- **`dyn` is not slow in itself.** It is one indirect call per call. Unless the place runs millions of times in an inner loop, that is no reason to change a design. A comment that says to switch to generics where kinds have to be mixed recommends code that does not compile.
- **A `Box<dyn Trait>` does not leak.** The vtable holds the drop of the type, and it runs when the `Box` goes away.
- **Taking `self: Box<Self>` and returning `self` is not a double free.** Ownership comes in and goes out, nothing more.
- **The `Option` of an `Option<Box<dyn State>>` is not clutter.** It is needed to move the `Box` out behind `&mut self`. Getting rid of it means changing how the state is expressed.
- **Getters are not un-Rust-like.** In a struct with a relation to keep, closing the fields and reading them through methods is the way the Book shows. For a plain bundle of data with no relation, `pub` fields are right.
- **An enum is not always better than a trait object, nor the other way round.** What will be added decides.

Write a claim when you can point at a situation where a value really goes wrong or the code does not compile. When unsure, write it as a question. The grading of this lesson counts wrong claims separately too.

## Checklist for this chapter

- **Openness.** Is it kinds or operations that will be added? Is the form open on that side?
- **Dispatch.** Does the side that receives a trait object check a name or a kind again?
- **`_`.** Is there a wildcard in a `match` on a state enum? Is a default method the right answer for a new type?
- **Ways in.** Does a struct with a precomputed value have a `pub` field or a method that hands out a `&mut`?
- **Empty state.** Does every path after a `take()` put the state back?
- **Silent failure.** Can the caller tell that a call was ignored?
- **Consuming.** Does a transition method take `self` by value? Does a failed transition hand the value back?
- **Need.** Is this really a place for `Box<dyn Trait>`, `Option` or the state pattern? Would an enum or types do?
