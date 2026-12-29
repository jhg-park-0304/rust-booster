## What this unit is for

In the eight units before this one, the compiler and the program's output knew the answer. Here you look at code that **compiles, has no warnings, and prints what its test expects**. Whether an advanced feature is really needed there, and whether its conditions are kept, is for a person to judge.

| Kind | What you do |
|---|---|
| Compare | Pick, from implementations that print the same thing, the one that fits the requirements, and say why |
| Review | Write review comments on code an AI wrote |
| Design | Pick the structure that fits the requirements |

Answers are assessed against a rubric. A right pick whose reasons are not tied to the requirements gets partial credit.

## The view of this chapter: what the compiler cannot see, a person has to

The features of this chapter hand part of the compiler's job to a person. Knowing which part was handed over tells you where to look in review.

| Feature | The job handed to a person |
|---|---|
| `unsafe` block | Whether the condition of the operation holds **for every input** |
| `unsafe impl Send/Sync` | Whether every field and method is safe with several threads |
| Macro | How often, and where, the code passed in is run |
| A newtype that implements `Deref` | Whether the mixing it was meant to stop has been let back in |
| Type alias | Whether the two names may really be the same thing |

So the first question comes before "is it used correctly". It is **"can it be done without this?"** If a safe function of the standard library, a generic function or a closure does it, there is no job to take over.

## What the compiler guaranteed and what it did not

If the code compiled, these can be trusted.

| The compiler guaranteed | What enforces it |
|---|---|
| Reading and writing through raw pointers is only inside `unsafe` | `E0133` |
| The rules of references hold inside an `unsafe` block too | `E0499`, `E0502`, `E0597` |
| A type has one answer for an associated type | `E0119` |
| Different newtypes do not mix | `E0308` |
| A closure that captures does not become an `fn` | `E0308` |
| Code expanded from a macro is type checked as well | Ordinary errors |

rustc does not check these.

| Not checked | Example | Symptom |
|---|---|---|
| The condition of an `unsafe` | A read after `index > len` | A strange value, now and then a crash |
| Whether a `SAFETY` comment is enough | It says "in range" and not a word on overlap | Two `&mut` to one place |
| The promise of an `unsafe impl` | `Sync` for a type with a `Cell` | The count is too low |
| Where a `?` or `return` passed to a macro leaves to | `retry!(3, { a()?; b() })` | It ends after one try |
| Whether a test ran into undefined behavior | A test that passed | Breaks in another version. Miri finds it |

## Reading order

**1. Find and count every `unsafe`.** That is `unsafe {`, `unsafe fn`, `unsafe impl` and `unsafe extern`. Fill in one row for each: the condition needed, and the line that keeps it.

**2. Make up inputs that break the condition.** An index equal to the length, 0, the same number twice, calls at the same time. For a safe function, assume that such inputs can come.

**3. On an `unsafe impl Sync`, go through the fields one by one.** Stop at a `Cell`, `RefCell`, `Rc` or raw pointer.

**4. See whether the `unsafe` can be removed.** `get`, `get_disjoint_mut`, `split_at_mut`, iterators and atomics are the usual answers.

**5. At every macro call, look at the code passed in.** Is it an expression that must not run more than once? Does it have a `?` or `return`?

**6. Hold the shape of newtypes and traits against the requirements.** For "must not be mixed", suspect `Deref` and aliases. For "exactly one", suspect a generic parameter.

## Three parts of a good review comment

1. **Where.** Point at the line.
2. **Why.** Write which condition breaks on which input. "Do not use `unsafe`" alone is weak. "Calling `pair_mut(1, 1)` makes two `&mut` to the same value" is a reason.
3. **How.** Write a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | Safe code can cause undefined behavior, a value goes wrong, or a requirement is broken |
| minor | Correct today, but a needless `unsafe` or macro leaves a cost of maintenance |
| nit | Style |

## Do not write claims you have not checked

These are not problems in the code of this chapter.

- **Making a raw pointer is safe.** `as_ptr()` and `&raw const x` need no `unsafe`. Reading and writing are what is dangerous.
- **A safe function with `unsafe` inside is normal.** If it keeps its own conditions, that is a safe abstraction. `unsafe fn` is for when the caller has a condition to keep.
- **Reading memory as `u8` is not always wrong.** It is fine when the bytes are initialized and the length and lifetime are right. The other direction (`u8` as another type) is the hard one.
- **A newtype costs nothing at run time.** A struct with one field has the size of that field.
- **A type alias needs no conversion.** It is not a new type.
- **A macro is not always bad.** When the number of arguments varies, when names are handled, or when the same `impl` is repeated, a function cannot do it.

Write a comment when you can point at an input that really breaks a condition. When unsure, write it as a question. The assessment in this unit counts wrong claims separately too.

## Checklist for this chapter

- **Needed?** Is there a standard library function that does the same without `unsafe` or a macro?
- **Conditions.** Does every `unsafe` have its conditions written, all of them? Which line keeps them?
- **Boundary and overlap.** What happens with an index equal to the length, or the same index twice?
- **`unsafe impl`.** Is there a field that is not `Sync`?
- **"For performance".** Was it measured?
- **Macro.** Is the code passed in run several times? Where do `?` and `return` leave to?
- **Newtype.** Does a `Deref` undo the separation? Does the `Output` of an operation keep the unit?
- **Shape of a trait.** An associated type when there is one answer, a generic parameter when there are several?
- **Callback.** If the parameter is an `fn`, is it all right that closures with captures are refused?
