## What this lesson does

In the four lessons before this one, the compiler and the program's output knew the answer. From here on you look at **code that compiles and passes its tests**. Whether it is good code is a judgement a person makes against the requirements.

There are three kinds of problem.

| Kind | What you do |
|---|---|
| Compare | Pick, from two implementations of the same job, the one that fits the requirements, and say why |
| Review | Write review comments on code an AI wrote |
| Design | Choose a type or a signature before implementing |

There is no single fixed answer, so your answer is assessed against a rubric. A right choice whose reasons do not connect to the requirements earns partial credit.

## The three parts of a good review comment

1. **Where.** Point at the line or the expression.
2. **Why.** Say what is wrong in the light of the requirements. "`as` is dangerous" is not a reason. "Files are tens of GB and a `u32` holds only about 4 GB" is a reason.
3. **How.** Give a concrete alternative.

## Severity

| Level | Meaning |
|---|---|
| major | breaks a requirement or produces a wrong result |
| minor | behaves correctly but is fragile |
| nit | style. It can be merged without the change |

A review that lists several nits and misses a major is not a good review.

## Do not write a claim you have not checked

Before writing "this line overflows", trace the code to see whether such a value really reaches that line. One wrong finding costs the credibility of several right ones. When unsure, write it as a question.

The grading in this lesson counts wrong claims separately too.

## A chapter 3 checklist

- **Number types.** How large can the value get? Can it be negative? What about the value in the middle of the calculation?
- **Integer division.** Does it come before a multiplication? Can it divide by zero?
- **`as`.** What guarantees that the value fits the target type?
- **`mut`.** Does the value really have to change? Is it still mutable after it is finished?
- **Names.** Does one name keep changing its meaning or its unit?
- **Loops.** Is the end of the range right? Is a length written as a bare number?
- **Returns.** Does every path return a value that means the right thing?
