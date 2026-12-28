## What this lesson is for

In the six lessons before this one, the compiler and the result of a run knew the answer. Here you look at **code that compiles, has no warnings, and gives the right output in its test.** Whether the smart pointers were chosen well is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | among implementations with the same output, pick the one that fits the requirements and say why |
| Review | write review comments on code an AI wrote |
| Design | choose the types that fit the requirements |

Answers are graded against a rubric. A right choice whose reasons do not connect to the requirements gets partial credit.

## This chapter's viewpoint: what was received for the compiler's guarantee?

In ordinary Rust code you can trust that "if it compiles, ownership and borrowing are right". The types in this chapter turn part of that guarantee into **behavior at run time.**

| Type | What the compiler no longer guarantees | What happens in its place |
|---|---|---|
| `Box<T>` | nothing | |
| `Rc<T>` | when the value is cleaned up | when the last owner goes away. One place in the code does not tell |
| `RefCell<T>` | that there is only one `&mut` | breaking it is a panic at run time |
| `Rc` + `RefCell` | that the value is cleaned up at all | in a cycle it never is. There is no signal |

So a review in this chapter starts from one question. **Is this type really needed here?** If it is not, the guarantee was given away for nothing.

| What you see | What to ask | The simpler answer |
|---|---|---|
| `Box<T>` | is it a recursive type, a trait object, a very large value? | if not, `T` |
| `Rc<T>` | are there really several owners? Is it unknown who will be last? | one owner and `&T` |
| `RefCell<T>` | is there a reason a `&mut` cannot be had (a trait's `&self`, sharing through `Rc`)? | `&mut self`, `&mut T` |
| `Rc<RefCell<T>>` | do several owners have to change it? | if they only read, `Rc<T>`. With one owner, `&mut T` |
| `Rc` on both sides | which side owns? | make the side pointing back up a `Weak` |

rustc does not check the following.

| Not checked | Example | Does it pass? |
|---|---|---|
| whether `borrow_mut()` calls overlap | calling a function that borrows the same `RefCell` while holding a guard | yes. A panic at run time |
| whether two arguments are the same value | `transfer(&a, &a)`, moving something onto itself | yes |
| whether a cycle forms | a parent and a child point at each other with `Rc` | yes. The output is the same too |
| whether a guard lives as long as intended | `let _ = guard();` is cleaned up on that line | yes |
| whether the pointer is needed | `Box<String>`, an `Rc` that is not shared | yes |

Test the code of this chapter under **conditions the test does not touch.**

| What to try | What it shows |
|---|---|
| pass the same value for two arguments | the panic of overlapping `borrow_mut()` calls |
| make `Drop` print, and let the values go | a cycle that is not cleaned up |
| print `Rc::strong_count` | more owners than expected |
| read the state where the guard should be alive | a guard that went away early |

## The three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Say what happens for which input. "It uses a `RefCell`" is weak. "With the guard from line 44 still alive, line 45 calls `borrow_mut()`. If `from` and `to` are the same folder it panics" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | panics for certain inputs. Memory or a resource does not come back. A state that has to hold does not hold |
| minor | behaves correctly, but pays for a pointer that is not needed, or is made harder to read |
| nit | style |

## Do not write a claim you have not checked

The following are not problems in the code of this chapter.

- **`Rc::clone` does not copy the value.** It only raises the count. A comment that "it copies the whole tree and is slow" is wrong.
- **For a value used within one thread, `Rc` is the right choice.** "Change it to `Arc` to be safe" has no grounds. Handing it to a thread does not compile, so the compiler will say so the day it is needed.
- **`borrow()` calls may overlap as often as you like.** A recursive function holding `children.borrow()` for each folder on the way down does not panic. What must not overlap is `borrow_mut()`.
- **Changing a `RefCell` field does not need `let mut`.** That is what interior mutability is. A comment that "the `mut` is missing" is wrong.
- **`Weak::new()` is not an invalid value.** It is a `Weak` that points at nothing, and `upgrade()` on it returns `None`.
- **`RefCell` is not always wrong.** When a trait has fixed `&self`, or the value is shared through an `Rc`, it is the right tool.

Write a comment after checking the input that really panics or the value that is really not cleaned up. If you are not sure, write it as a question. Grading in this lesson counts wrong claims separately too.

## This chapter's checklist

- **Need.** What stops compiling if this `Box`, `Rc` or `RefCell` is removed? If the answer is "nothing", remove it.
- **Owners.** How many owners does this value have? If one, it is a value and `&`, not an `Rc`.
- **Change.** Does the shared value have to change? If it is only read, `Rc<T>` is enough.
- **Guards.** At every place where the result of `borrow()` or `borrow_mut()` is put in a variable: does a function called within that scope borrow the same `RefCell`?
- **The same value.** What happens when the same value is passed to a function taking two or more `RefCell`s or `Rc`s?
- **Cycles.** Are there fields in both directions that hold their own type in an `Rc`? Is the side pointing back up a `Weak`?
- **upgrade.** How is `None` handled? Are the grounds for an `unwrap()` in the structure?
- **Drop.** Is the guard in a named variable (`_guard`)? It is not `let _ =`?
