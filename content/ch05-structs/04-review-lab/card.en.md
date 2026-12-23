## What this lesson does

In the three lessons before this one, the compiler and the program's output knew the answer. From here on you look at **code that compiles and passes its tests**. Whether it is good code is a judgement a person makes against the requirements.

| Kind | What you do |
|---|---|
| Compare | of two implementations that do the same job, pick the one that fits the requirements and say why |
| Review | write review comments on AI-written code |
| Design | choose a type or a signature before implementing |

Answers are assessed against a rubric. A right choice still earns only partial credit when the reason is not tied to the requirements.

## Read a struct before its bodies

Reviewing a single function means following its body. Reviewing a struct and its `impl`, there are two things to look at **before reading any body**.

1. **The list of fields.** Everything this type remembers is here.
2. **The list of method signatures.** Whether each method reads the value, changes it or takes it is in its first parameter.

Several of the majors in this lesson can be found from these two lists alone.

## Three parts of a good review comment

1. **Where.** Point at the line, the field or the signature.
2. **Why.** Say what is wrong in the light of the requirements. "Tuples are hard to read" is not a reason. "Both are `u32`, so price and quantity can be swapped and it still compiles" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or produces a wrong result |
| minor | works, but is fragile |
| nit | style. It can merge without the change |

## Do not write a claim you have not checked

Before writing "this multiplication overflows", work it through with the largest values the requirements allow. One wrong finding costs the right ones their credibility too. When unsure, write it as a question.

The grading in this lesson counts wrong claims separately as well.

## Checklist for structs

- **Stored values.** Is a value that could be computed from other fields stored in a field of its own? If so, look for a method that does not update that field.
- **Flags.** Is there a `bool` field with an `if` checking it in several methods? Is there a method that forgot the check?
- **First parameters.** `&mut self` on a method that only reads? `self` on a value that has to stay usable?
- **Right after `new`.** Is there a method that panics when called on an instance that was just built?
- **Same type side by side.** Does a tuple or a parameter list have the same type several times in a row? Swapping the order compiles.
- **Argument types.** Is a string that will be stored taken as `&str` and copied inside? Is a string that is only read taken as `String`?
- **derive.** Does a type that has to appear in logs have `Debug`? Is code that modifies a `Copy` type modifying a copy?
