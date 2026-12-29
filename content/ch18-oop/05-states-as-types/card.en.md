## One-line model

**Make the state an enum and the compiler checks "is every state handled?"; make each state a type and it checks "is this allowed in the state we are in?"**

```rust
// enum: the state is a value that changes at run time
enum State { Draft, PendingReview, Published }
struct Post { state: State, content: String }

// types: when the state changes, the type changes
struct DraftPost { content: String }
struct PendingReviewPost { content: String }
struct Post { content: String }            // only a published post is a Post
```

Together with the `Box<dyn State>` of the previous lesson, that makes three ways to express the same blog post. The Book builds it with trait objects, asks "why not an enum?", and at the end builds it again with types.

## Three ways to express a state

| | `Box<dyn State>` | enum and `match` | a type per state |
|---|---|---|---|
| When the state is known | at run time | at run time | at compile time |
| A call in the wrong order | silently ignored | whatever the `match` arm says | a compile error (`E0599`) |
| Adding a state | add one struct and one `impl` | `E0004` at every `match` that misses it | add a type and transition methods |
| Another crate adding a state | possible | not possible | not possible |
| Several states in one `Vec` | possible | possible | not possible (`E0308`). Needs a wrapping enum |
| Building the state from stored data | possible | possible | needs a wrapping enum |
| Where the rules gather | an `impl` per state | a `match` per operation | an `impl` per type |

## As an enum

A `match` compiles only when it handles every variant. Add a state and every `match` that does not handle it shows up as `E0004`. This is the other side of what the Book names as the disadvantage, "every place that checks the value needs a `match`".

```rust
match self.state {
    State::Published => false,
    _ => true,                 // a state added later lands here too
}
```

**A `_` turns that check off.** The code above still compiles after `Archived` is added, and an archived post becomes "editable".

When variants carry data, changing the state behind `&mut self` runs into the same problem as with `Box<dyn State>` (`E0507`). There is no `Option` here, so the value is taken out with `std::mem::replace` or `std::mem::take`.

## As types

```rust
impl DraftPost {
    fn request_review(self) -> PendingReviewPost {      // self, not &self
        PendingReviewPost { content: self.content }
    }
}
```

- **A method that does not exist cannot be called.** `DraftPost` has no `content`, `Post` has no `add_text`. `E0599`.
- **The old state is gone.** A transition method takes `self` by value, so using the draft variable after requesting a review is `E0382`.
- **A transition that can fail returns `Result<NextState, Self>`.** On failure it has to hand the post back. Otherwise the value is consumed and the post is lost.
- **The caller knows about the states.** The returned value has to be received again, as in `let post = post.request_review();`. As the Book says, this is no longer the object-oriented state pattern.

## Which one to pick

| Requirement | Fitting form |
|---|---|
| The list of states is open. Other crates or plugins add to it | `Box<dyn State>` |
| The state comes from storage or input, and values in different states are handled together | enum |
| A wrong order must be stopped before the program runs. The flow is written in the code | a type per state |
| Both are needed | make the types and wrap them in an enum |

## Reviewer's checkpoints

- **Is there a `_` in a `match` on the state enum?** `matches!` and `if let` are the same. Work out by hand what a new state does on that line.
- **Is it acceptable for a call to be silently ignored?** If not, return a `Result` or block it with types.
- **Does the transition method take `self` by value?** With `&self` the value of the old state stays around and keeps being used.
- **Does a failed transition hand the value back?** A `Result<Post, ()>` or an `Option<Post>` throws the post away together with the failure.
- **Is the state decided at run time?** Types alone cannot express "a post read from the database". See where an enum is needed.
