n: 4
short: Rank, inverse
title: Rank, inverse, and determinant
src: Handout 1, chapter 4 · pages 31 to 44 · files L3 and L4
lede: Does a matrix keep all the information, or crush some of it? Can its action be undone? And when it cannot, what is the best possible answer? That last question gives linear regression.

# notes | 4.1 Forward action: rank and determinant

## rank | Rank: how many dimensions survive
In this chapter we want **global** information about a matrix: whether it preserves all information or collapses dimensions, how it scales volumes, and whether it can be reversed. We start with the forward action, the map $v \mapsto Av$ from $\R^n$ to $\R^m$. The set of all possible outputs is the **image** (or column space) of $A$, written $\im(A)$.

**Definition 4.1 (Rank).** The rank of $A \in \M{m}{n}$, written $\rk(A)$, is the number of linearly independent columns of $A$.

**Theorem 4.2.** Any $\rk(A)$ linearly independent columns of $A$ form a basis of $\im(A)$. So the rank is the **dimension of the image**.

The number of independent columns always equals the number of independent rows, therefore

$$\rk(A) \le \min(m, n)$$

If the columns are linearly dependent, then $\rk(A) < n$: the transformation collapses at least one dimension.

!!! Example: count the independent columns
$$A = \m{1 & 0 & 1 \\ 0 & 1 & 1 \\ 1 & 1 & 2}$$

- Column 1, $\m{1 \\ 0 \\ 1}$, counts.
- Column 2, $\m{0 \\ 1 \\ 1}$, is not a multiple of column 1: it counts.
- Column 3, $\m{1 \\ 1 \\ 2}$, is column 1 plus column 2: nothing new.

Two independent columns, so $\rk(A) = 2$. Three dimensions go in, and only a plane comes out.
!!!

## rank-nullity | What is crushed: the kernel
The **kernel** (or null space) of $A$ is everything that is sent to zero:

$$\ker(A) = \{ v \in \R^n : Av = 0 \}$$

**Theorem 4.3 (Rank-Nullity).** For any matrix $A \in \M{m}{n}$:

$$\underbrace{\rk(A)}_{\text{survive}} + \underbrace{\dim \ker(A)}_{\text{crushed}} = n$$

The $n$ input dimensions split cleanly in two. For example, a $3 \times 3$ matrix with $\rk(A) = 2$ squashes 3D space onto a 2D plane, and must collapse a 1D line of inputs to the origin ($3 - 2 = 1$).

!!! Example: find what is crushed
The same matrix, of rank 2. Column 1 plus column 2 minus column 3 is zero, so take the amounts $1, 1, -1$:

$$\m{1 & 0 & 1 \\ 0 & 1 & 1 \\ 1 & 1 & 2}\m{1 \\ 1 \\ -1} = \m{1 + 0 - 1 \\ 0 + 1 - 1 \\ 1 + 1 - 2} = \m{0 \\ 0 \\ 0}$$

This vector is crushed to zero, and so is every multiple of it: the kernel is one line. Count: $2$ survive, $1$ is crushed, and $2 + 1 = 3$.
!!!

## determinant | The determinant: how areas change
For a **square** matrix, one number summarises the geometry. $|\det(A)|$ is the **volume scaling factor** of $v \mapsto Av$ (area in 2D, volume in 3D). The sign says whether orientation is kept ($+$) or reversed ($-$).

**In practice (Remark 4.4).** Take the unit square, of area 1. After applying a $2 \times 2$ matrix $A$, it becomes the parallelogram spanned by the two columns of $A$, and its area is exactly $|\det(A)|$. Any shape of area $S$ becomes a shape of area $|\det(A)| \cdot S$.

[[determinant]]

- $D = \m{3 & 0 \\ 0 & 2}$ has $\det(D) = 6$: the unit square becomes a $3 \times 2$ rectangle.
- The reflection $O = \m{-1 & 0 \\ 0 & 1}$ has $\det(O) = -1$: areas are kept, and the minus sign says the square has been flipped like a mirror image.
- The singular matrix $A = \m{1 & 2 \\ 2 & 4}$ has $\det(A) = 0$: the whole square is flattened onto a line, which has area 0.

## det-2x2 | Computing it: 2 × 2, and the general definition
For a $2 \times 2$ matrix:

$$\det \m{a & b \\ c & d} = \begin{vmatrix} a & b \\ c & d \end{vmatrix} = ad - bc$$

For example $\begin{vmatrix} 5 & 2 \\ 3 & 7 \end{vmatrix} = 35 - 6 = 29$. Vertical bars mean "determinant".

+++ Where it comes from: the Leibniz formula (definition 4.5)
Given a square matrix $A \in \M{n}{n}$:

$$\det(A) = \sum_{\sigma \in S_n} \text{sgn}(\sigma) \prod_{i=1}^{n} a_{i, \sigma(i)}$$

$S_n$ is the set of all $n!$ permutations of $\{1, \dots, n\}$, and $\text{sgn}(\sigma)$ is $+1$ for an even number of swaps, $-1$ for an odd number.

For $n = 2$ there are $2! = 2$ permutations:

- the identity ($1 \mapsto 1$, $2 \mapsto 2$): 0 swaps, sign $+1$, product $a_{11} a_{22}$;
- the swap ($1 \mapsto 2$, $2 \mapsto 1$): 1 swap, sign $-1$, product $a_{12} a_{21}$.

Together: $a_{11} a_{22} - a_{12} a_{21}$.
+++

## laplace | Computing it: Laplace expansion
For $n \ge 3$, listing all permutations is impractical. Instead, expand along a row.

**Theorem 4.7 (Laplace expansion).** For any square matrix and any chosen row $i$:

$$\det(A) = \sum_{j=1}^{n} (-1)^{i+j}\, a_{ij}\, M_{ij}$$

where the **minor** $M_{ij}$ is the determinant of what is left when you delete row $i$ and column $j$. You can also expand along a column. Choose the one with the most zeros.

For $3 \times 3$, along the first row, the signs go $+\,-\,+$:

$$\begin{vmatrix} a & b & c \\ d & e & f \\ g & h & i \end{vmatrix} = a \begin{vmatrix} e & f \\ h & i \end{vmatrix} - b \begin{vmatrix} d & f \\ g & i \end{vmatrix} + c \begin{vmatrix} d & e \\ g & h \end{vmatrix}$$

$$= a(ei - fh) - b(di - fg) + c(dh - eg)$$

**Example 4.9.**

$$\begin{vmatrix} 2 & 1 & 3 \\ 0 & 2 & -1 \\ 4 & 1 & 0 \end{vmatrix} = 2 \begin{vmatrix} 2 & -1 \\ 1 & 0 \end{vmatrix} - 1 \begin{vmatrix} 0 & -1 \\ 4 & 0 \end{vmatrix} + 3 \begin{vmatrix} 0 & 2 \\ 4 & 1 \end{vmatrix} = 2(1) - 1(4) + 3(-8) = -26$$

+++ Curiosity: why it explodes for bigger matrices (remark 4.8)
A $4 \times 4$ matrix gives four $3 \times 3$ minors of 6 terms each:

$$\det(A) = a_{11} M_{11} - a_{12} M_{12} + a_{13} M_{13} - a_{14} M_{14}$$

That is $4 \times 6 = 4! = 24$ signed products. A $5 \times 5$ has $5! = 120$. For $n = 20$, $20! \approx 2.4 \times 10^{18}$. So NumPy never uses Laplace for large matrices: it uses Gaussian elimination (LU factorisation), which takes about $n^3$ operations.
+++

## binet | Two transformations multiply their determinants
**Theorem 4.10 (Binet).** For two square matrices of the same size:

$$\det(AB) = \det(A)\, \det(B)$$

Geometrically it is natural: $B$ scales volumes by $\det(B)$, then $A$ by $\det(A)$, so together they scale by the product.

+++ Historical note: Leibniz, Laplace, and Binet
The determinant appeared independently in Japan (Seki Takakazu, 1683) and Europe (Gottfried Wilhelm Leibniz, 1693), to test whether linear systems have unique solutions. Pierre-Simon Laplace formulated the expansion in 1772. Jacques Philippe Marie Binet, together with Cauchy, proved the multiplicative rule in 1812.
+++

!!! Example: check it on two matrices
$$A = \m{2 & 1 \\ 0 & 3} \qquad B = \m{1 & 2 \\ 1 & 4}$$

$\det(A) = 6 - 0 = 6$ and $\det(B) = 4 - 2 = 2$, so the product is $12$.

Now multiply first:

$$AB = \m{3 & 8 \\ 3 & 12} \qquad \det(AB) = 36 - 24 = 12$$
!!!

# notes | 4.2 Backward action: inverse and pseudoinverse

## inverse | The inverse: undoing a matrix
Now the reverse question: given the output $w = Av$, can we recover $v$?

**Definition 4.12 (Inverse).** A square matrix $A$ is **invertible** (or non-singular) if there is a matrix $B$ with $AB = I_n$ (which for square matrices implies $BA = I_n$). It is unique, and written $A^{-1}$. If there is none, $A$ is **singular**.

Invertible matrices preserve all the information: $A^{-1}(Av) = v$. A singular matrix collapses at least one direction to zero and erases information for good. For an orthogonal matrix, $Q^T Q = I_n$ means exactly that $Q^{-1} = Q^T$.

**Proposition 4.13.** For invertible $A, B$ and $r \neq 0$:

- $AA^{-1} = A^{-1}A = I_n$, $\quad (I_n)^{-1} = I_n$, $\quad (A^{-1})^{-1} = A$
- $(rA)^{-1} = \frac1r A^{-1}$, $\quad (A^T)^{-1} = (A^{-1})^T$
- $(AB)^{-1} = B^{-1} A^{-1}$ (socks and shoes again)

!!! Example: go forward, then come back
$$A = \m{2 & 1 \\ 1 & 1} \qquad A^{-1} = \m{1 & -1 \\ -1 & 2}$$

**They undo each other:**

$$AA^{-1} = \m{2 - 1 & -2 + 2 \\ 1 - 1 & -1 + 2} = \m{1 & 0 \\ 0 & 1}$$

**On a vector.** Forward, with $v = \m{3 \\ 1}$:

$$w = Av = \m{6 + 1 \\ 3 + 1} = \m{7 \\ 4}$$

And back:

$$A^{-1}w = \m{7 - 4 \\ -7 + 8} = \m{3 \\ 1} = v$$
!!!

## equivalence | Three ways to say "invertible"
**Theorem 4.14.** For any square matrix $A \in \M{n}{n}$, these three statements are equivalent:

1. $A$ is invertible;
2. $\det(A) \neq 0$;
3. $\rk(A) = n$ (**full rank**).

Check one, and you know all three.

!!! Example: one matrix that is, one that is not
$$A = \m{2 & 1 \\ 1 & 1} \qquad B = \m{2 & 4 \\ 1 & 2}$$

| | $A$ | $B$ |
|---|---|---|
| Determinant | $2 - 1 = 1$ | $4 - 4 = 0$ |
| Rank | $2$ | $1$: column 2 is twice column 1 |
| Invertible | yes | no |

$B$ sends $\m{2 \\ -1}$ to $\m{4 - 4 \\ 2 - 2} = \m{0 \\ 0}$. From zero, nobody can tell where you came from.
!!!

## inverse-2x2 | Inverting a 2 × 2 matrix
**Example 4.16.** Swap the diagonal, negate the other two, divide by the determinant:

$$\m{a & b \\ c & d}^{-1} = \frac{1}{ad - bc} \m{d & -b \\ -c & a}$$

For $A = \m{5 & 2 \\ 3 & 2}$, $\det(A) = 10 - 6 = 4 \neq 0$, so

$$A^{-1} = \frac14 \m{2 & -2 \\ -3 & 5} = \m{1/2 & -1/2 \\ -3/4 & 5/4}$$

## inverse-3x3 | Inverting a 3 × 3 matrix: cofactors
**Theorem 4.15 (Cofactor formula).** If $A$ is invertible,

$$A^{-1} = \frac{1}{\det(A)}\, C^T, \qquad C_{ij} = (-1)^{i+j} M_{ij}$$

$C_{ij}$ is the $(i, j)$ **cofactor**: the minor with its sign. $C^T$ is called the **adjugate**.

**Example 4.17.** Invert

$$A = \m{1 & 2 & 0 \\ 0 & 1 & 1 \\ 2 & 0 & 1}$$

**1. Determinant**, along row 1: $1(1 - 0) - 2(0 - 2) + 0 = 5 \neq 0$. Invertible.

**2. The nine cofactors**, minors with alternating signs:

$$C = \m{1 & 2 & -2 \\ -2 & 1 & 4 \\ 2 & -1 & 1}$$

For instance $C_{12} = -\begin{vmatrix} 0 & 1 \\ 2 & 1 \end{vmatrix} = -(0 - 2) = 2$.

**3. Transpose, and divide by 5:**

$$A^{-1} = \frac15\, C^T = \frac15 \m{1 & -2 & 2 \\ 2 & 1 & -1 \\ -2 & 4 & 1}$$

**Check:** $AA^{-1} = \frac15 \m{5 & 0 & 0 \\ 0 & 5 & 0 \\ 0 & 0 & 5} = I_3$.

## pseudoinverse | The Moore-Penrose pseudoinverse
What if $A$ is rectangular, or singular? Then $A^{-1}$ does not exist, yet in data science we constantly need to "invert" rectangular dataset matrices, for example to fit a regression with many more observations than features.

**Definition 4.18.** For any matrix $A \in \M{m}{n}$, its **pseudoinverse** is the unique matrix $A^+ \in \M{n}{m}$ that satisfies the four Penrose conditions:

- (a) $AA^+A = A$
- (b) $A^+AA^+ = A^+$
- (c) $(AA^+)^T = AA^+$
- (d) $(A^+A)^T = A^+A$

+++ What the four conditions mean (remark 4.19)
(a) and (b) say that $A^+$ undoes $A$ wherever that is possible. Now set $P_1 = AA^+$ and $P_2 = A^+A$. Conditions (c) and (d) say both are symmetric. Condition (a) makes both **idempotent** ($P^2 = P$):

$$P_1^2 = (AA^+A)A^+ = AA^+ = P_1 \qquad P_2^2 = A^+(AA^+A) = A^+A = P_2$$

A symmetric idempotent matrix is an **orthogonal projection**: projecting twice changes nothing. $AA^+$ projects onto the column space of $A$, and $A^+A$ onto its row space. When $A$ is not invertible, $A^+w$ is the best possible approximation of $v$ in the $L^2$ sense.
+++

+++ Historical note: Moore and Penrose
Introduced in 1920 by Eliakim Hastings Moore as the "general reciprocal", in a notation that limited its use. In 1955 Roger Penrose (the Penrose of the 2020 Nobel Prize in Physics, for black holes) rediscovered it and showed that the four conditions determine $A^+$ uniquely.
+++

!!! Example: a matrix that is not square
$$A = \m{1 & 0 \\ 0 & 2 \\ 0 & 0} \qquad A^+ = \m{1 & 0 & 0 \\ 0 & 1/2 & 0}$$

**From the left it undoes $A$:**

$$A^+A = \m{1 & 0 \\ 0 & 1} = I_2$$

**From the right it is a projection,** not the identity:

$$AA^+ = \m{1 & 0 & 0 \\ 0 & 1 & 0 \\ 0 & 0 & 0}$$

It keeps the first two coordinates and drops the third, the one $A$ can never produce.
!!!

## pinv-formulas | Which formula for which shape
**Theorem 4.21, and the summary table.**

| Shape | Rank | Formula for $A^+$ | What holds |
|---|---|---|---|
| Tall, $m > n$ | $n$ | $(A^TA)^{-1}A^T$ | left inverse: $A^+A = I_n$ |
| Wide, $m < n$ | $m$ | $A^T(AA^T)^{-1}$ | right inverse: $AA^+ = I_m$ |
| Square, $m = n$ | $n$ | $A^{-1}$ | the exact inverse |
| Any | less than $\min(m, n)$ | $V\Sigma^+U^T$ (SVD) | `np.linalg.pinv(A)` |

A tall matrix with independent columns has $A^TA$ invertible, and $AA^T$ singular. A wide matrix with independent rows is the opposite. If $A$ is square and invertible, both formulas give back $A^{-1}$.

> **To remember it:** invert the **small** square one. Tall: $A^TA$ is the small one. Wide: $AA^T$ is.

!!! Example: a wide matrix
$$A = \m{1 & 0 & 1 \\ 0 & 1 & 0}$$

2 rows and 3 columns: wide, so use $A^+ = A^T(AA^T)^{-1}$. The small square one is

$$AA^T = \m{2 & 0 \\ 0 & 1} \qquad (AA^T)^{-1} = \m{1/2 & 0 \\ 0 & 1}$$

$$A^+ = \m{1 & 0 \\ 0 & 1 \\ 1 & 0}\m{1/2 & 0 \\ 0 & 1} = \m{1/2 & 0 \\ 0 & 1 \\ 1/2 & 0}$$

**Check:**

$$AA^+ = \m{1/2 + 1/2 & 0 \\ 0 & 1} = I_2$$

For a tall matrix, see solved exercise 4.
!!!

# notes | 4.3 Linear systems and least squares

## system | A system of equations is Ax = b
A system of $m$ linear equations in $n$ unknowns

$$\begin{cases} a_{11} x_1 + a_{12} x_2 + \cdots + a_{1n} x_n = b_1 \\ a_{21} x_1 + a_{22} x_2 + \cdots + a_{2n} x_n = b_2 \\ \quad\vdots \\ a_{m1} x_1 + a_{m2} x_2 + \cdots + a_{mn} x_n = b_m \end{cases}$$

is written compactly as

$$Ax = b, \qquad A \in \M{m}{n}, \; x \in \R^n, \; b \in \R^m$$

!!! Example: from two equations to a matrix
$$\begin{cases} x_1 + 2x_2 = 8 \\ 3x_1 - x_2 = 3 \end{cases}$$

The coefficients go in $A$, the unknowns in $x$, the right-hand sides in $b$:

$$\m{1 & 2 \\ 3 & -1}\m{x_1 \\ x_2} = \m{8 \\ 3}$$

The solution is $x = \m{2 \\ 3}$. Check it by multiplying:

$$\m{1 & 2 \\ 3 & -1}\m{2 \\ 3} = \m{2 + 6 \\ 6 - 3} = \m{8 \\ 3}$$
!!!

## rouche | How many solutions? Rouché-Capelli
$Ax = b$ has a solution exactly when $b$ is a linear combination of the columns of $A$, that is $b \in \im(A)$. Append $b$ as an extra column to get the **augmented matrix** $[A \mid b]$. The rank stays the same precisely when $b$ was already in the column space.

**Theorem 4.22 (Rouché-Capelli).** The system has at least one exact solution if and only if $\rk(A) = \rk([A \mid b])$. Then, with $r = \rk(A)$:

| Situation | Solutions |
|---|---|
| $r = \rk([A \mid b]) = n$ | exactly **one** (if $A$ is square and invertible, $x = A^{-1}b$) |
| $r = \rk([A \mid b]) < n$ | **infinitely many**, with $n - r$ free parameters |
| $\rk(A) < \rk([A \mid b])$ | **none**: the system is inconsistent |

!!! Example: one, infinitely many, none
**One solution.** $A$ has rank 2:

$$\m{1 & 1 \\ 1 & -1}x = \m{4 \\ 2} \implies x = \m{3 \\ 1}$$

**Infinitely many.** The second equation is twice the first, so it says nothing new:

$$\m{1 & 1 \\ 2 & 2}x = \m{3 \\ 6}$$

Both ranks are 1, and there is $2 - 1 = 1$ free parameter: $x = \m{3 - t \\ t}$ for any $t$.

**None.** The same $A$, another $b$:

$$\m{1 & 1 \\ 2 & 2}x = \m{3 \\ 7}$$

If $x_1 + x_2 = 3$, twice that is $6$, never $7$. The rank of $A$ is 1, the rank of $[A \mid b]$ is 2.
!!!

## ols | No exact solution? Least squares
In machine learning we almost always have far more observations than parameters ($m > n$), with noise in the measurements. Then $b \notin \im(A)$, and no exact solution exists. So we look for the best approximate one.

For any candidate $x$, the **residual** is the error vector $r = b - Ax$: what we observed minus what the model predicts. **Ordinary Least Squares (OLS)** picks the $\hat x$ that minimises the sum of squared residuals:

$$\min_{x \in \R^n} \norm{b - Ax}_2^2 = \min_{x \in \R^n} \sum_{i=1}^{m} \left( b_i - (Ax)_i \right)^2$$

Why squares?

1. Every error becomes non-negative, so positive and negative mistakes cannot cancel.
2. The squared norm is smooth and differentiable everywhere, unlike $|r_i|$.
3. Large outliers are penalised more heavily.

The solution has a closed form:

$$\hat x = A^+ b = (A^TA)^{-1}A^T b$$

!!! Example: the best line through three points
The points are $(1, 1)$, $(2, 2)$ and $(3, 2)$. The line is $y = x_1 + x_2 t$. One row per point:

$$A = \m{1 & 1 \\ 1 & 2 \\ 1 & 3} \qquad b = \m{1 \\ 2 \\ 2}$$

**1. The two small products:**

$$A^TA = \m{3 & 6 \\ 6 & 14} \qquad A^Tb = \m{5 \\ 11}$$

**2. Invert.** The determinant is $42 - 36 = 6$:

$$\hat x = \frac16 \m{14 & -6 \\ -6 & 3}\m{5 \\ 11} = \frac16 \m{4 \\ 3} = \m{2/3 \\ 1/2}$$

The best line is $y = \frac23 + \frac12 t$.

**3. The errors:**

$$r = b - A\hat x = \m{1 \\ 2 \\ 2} - \m{7/6 \\ 10/6 \\ 13/6} = \m{-1/6 \\ 2/6 \\ -1/6}$$

Their squares add up to $\frac{1 + 4 + 1}{36} = \frac16$. The line $y = t$ passes through two of the points, but misses the third by 1: its squared error is 1, much worse.
!!!

## lightbulb | The lightbulb and the floor
**Remark 4.23.** Why is the residual $r = b - A\hat x$ always perpendicular to every column of $A$? Picture it in 3D, with a $3 \times 2$ matrix $A$:

- Every prediction $Ax = x_1 c^{(1)} + x_2 c^{(2)}$ is a mix of the two columns. All possible predictions form a flat **floor**, the plane $\im(A)$.
- The real data $b$ is a **lightbulb** hanging above the floor (no exact solution, so it is not on the floor).
- The residual $r$ is the **wire** from the point $A\hat x$ on the floor to the bulb.

[[floor]]

Minimising the error means making the wire as short as possible. The shortest path from a point to a plane is the **perpendicular**. So $r$ is orthogonal to the whole floor, therefore to every column of $A$:

$$A^T r = A^T(b - A\hat x) = 0 \iff A^TA\,\hat x = A^T b$$

This is the celebrated **Normal Equation**. Calculus gives the same condition (Handout 2): setting the gradient of $L(x) = \norm{b - Ax}_2^2$ to zero gives $-2A^T(b - A\hat x) = 0$.

+++ Historical note: Gauss, Legendre, and the lost asteroid
Least squares was first published in 1805 by Adrien-Marie Legendre, though Carl Friedrich Gauss had used it since 1795. In 1801 Gauss used it to predict where the newly discovered dwarf planet **Ceres** would reappear, from a handful of noisy observations.
+++

!!! Example: check that the wire is perpendicular
From the best line of the previous card:

$$A = \m{1 & 1 \\ 1 & 2 \\ 1 & 3} \qquad r = \frac16 \m{-1 \\ 2 \\ -1}$$

Each column of $A$ against $r$:

- Column 1: $\frac16(-1 + 2 - 1) = 0$
- Column 2: $\frac16(-1 + 4 - 3) = 0$

So $A^Tr = 0$: the wire is perpendicular to the floor.
!!!

# notes | 4.5 Solved exercises

## s1 | Solved 1 · A 3 × 3 determinant, and the rank
Compute $\det(A)$ along the first row, and determine $\rk(A)$.

$$A = \m{2 & 1 & 0 \\ 0 & 2 & 3 \\ 1 & 1 & 2}$$

+++ Solution, try first
$$\det(A) = 2 \begin{vmatrix} 2 & 3 \\ 1 & 2 \end{vmatrix} - 1 \begin{vmatrix} 0 & 3 \\ 1 & 2 \end{vmatrix} + 0 = 2(1) - 1(-3) = 5$$

$\det(A) \neq 0$, so $A$ is invertible and has full rank: $\rk(A) = 3$.
+++

## s2 | Solved 2 · Binet, and an inverse
Verify $\det(AB) = \det(A)\det(B)$, and compute $A^{-1}$ by cofactors.

$$A = \m{4 & 1 \\ 2 & 1}, \qquad B = \m{2 & 3 \\ 0 & 3}$$

+++ Solution, try first
$\det(A) = 4 - 2 = 2$ and $\det(B) = 6 - 0 = 6$, so the product is 12. And

$$AB = \m{8 & 15 \\ 4 & 9}, \qquad \det(AB) = 72 - 60 = 12$$

For the inverse, the cofactors are $C_{11} = 1$, $C_{12} = -2$, $C_{21} = -1$, $C_{22} = 4$:

$$A^{-1} = \frac12\, C^T = \frac12 \m{1 & -1 \\ -2 & 4} = \m{1/2 & -1/2 \\ -1 & 2}$$
+++

## s3 | Solved 3 · A system with one solution
Write the system as $Ax = b$, check invertibility, and solve.

$$\begin{cases} 3x_1 + 2x_2 = 7 \\ x_1 + 2x_2 = 5 \end{cases}$$

+++ Solution, try first
$$A = \m{3 & 2 \\ 1 & 2}, \quad b = \m{7 \\ 5}, \quad \det(A) = 6 - 2 = 4 \neq 0$$

$$x = A^{-1}b = \frac14 \m{2 & -2 \\ -1 & 3} \m{7 \\ 5} = \frac14 \m{4 \\ 8} = \m{1 \\ 2}$$
+++

## s4 | Solved 4 · A pseudoinverse
For the tall matrix $A$, compute $A^+ = (A^TA)^{-1}A^T$ and verify $A^+A = I_2$.

$$A = \m{1 & 0 \\ 0 & 1 \\ 1 & -1}$$

+++ Solution, try first
$$A^TA = \m{2 & -1 \\ -1 & 2}, \quad \det = 3, \quad (A^TA)^{-1} = \frac13 \m{2 & 1 \\ 1 & 2}$$

$$A^+ = \frac13 \m{2 & 1 \\ 1 & 2} \m{1 & 0 & 1 \\ 0 & 1 & -1} = \frac13 \m{2 & 1 & 1 \\ 1 & 2 & -1}$$

$$A^+A = \frac13 \m{2 & 1 & 1 \\ 1 & 2 & -1} \m{1 & 0 \\ 0 & 1 \\ 1 & -1} = \frac13 \m{3 & 0 \\ 0 & 3} = I_2$$
+++

## s5 | Solved 5 · Least squares, and the residual
$$A = \m{1 & 0 \\ 1 & 1 \\ 1 & 2}, \qquad b = \m{1 \\ 1 \\ 4}$$

(a) Compute $\hat x = A^+b$. (b) Compute $r = b - A\hat x$. (c) Verify that $r$ is orthogonal to each column of $A$.

+++ Solution, try first
**(a)**

$$A^TA = \m{3 & 3 \\ 3 & 5}, \quad A^Tb = \m{6 \\ 9}, \quad \det(A^TA) = 15 - 9 = 6$$

$$\hat x = \frac16 \m{5 & -3 \\ -3 & 3} \m{6 \\ 9} = \frac16 \m{3 \\ 9} = \m{1/2 \\ 3/2}$$

**(b)**

$$A\hat x = \m{1/2 \\ 2 \\ 7/2}, \qquad r = \m{1 \\ 1 \\ 4} - \m{1/2 \\ 2 \\ 7/2} = \m{1/2 \\ -1 \\ 1/2}$$

**(c)**

$$c^{(1)} \cdot r = \tfrac12 - 1 + \tfrac12 = 0 \qquad c^{(2)} \cdot r = 0 - 1 + 1 = 0$$

So $A^Tr = 0$: the wire drops perpendicularly onto the floor.

[[regression]]
+++

# ideas | The 5 ideas

## k-rank | Rank: how much survives
Feed a matrix all of space. What comes out may be thinner: a 3D world squashed onto a plane, or onto a line. The **rank** is the number of dimensions that survive.

What survives plus what is crushed always equals what went in. If nothing is crushed, the matrix has **full rank**.

→ rank | Rank

## k-det | Determinant: how much areas grow
Draw a square of area 1, apply the matrix, measure again. The new area is the **determinant** (without its sign). A minus sign means the shape was flipped, like in a mirror. Zero means it was flattened: the area is gone, and with it some information.

For two by two: $ad - bc$. That is the one to know by heart.

→ determinant | The determinant

## k-inverse | The inverse undoes, if nothing was lost
If a matrix rotates or stretches, you can turn back or squeeze back: the **inverse** $A^{-1}$ exists. If it flattened space, nobody can know where the points came from: no inverse.

Three questions with the same answer: is it invertible? Is the determinant non-zero? Is the rank full?

→ equivalence | Three ways to say "invertible"

## k-pinv | The pseudoinverse: the next best thing
Real data gives tall matrices: a thousand customers, five features. They have no inverse. The **pseudoinverse** $A^+$ always exists, and gives the closest possible answer.

When an ordinary inverse exists, the pseudoinverse is the same thing. That is why, in code, `pinv` never breaks.

→ pseudoinverse | The pseudoinverse

## k-ols | Linear regression is a shadow on a floor
Your model can only predict points on a "floor". The real data hangs above it, like a lightbulb. The best prediction is the point **directly below** the bulb. The error is the wire, and it is perpendicular to the floor.

That single picture *is* linear regression. Written in symbols it is the Normal Equation, $A^TA\hat x = A^Tb$.

→ lightbulb | The lightbulb and the floor

# code | 4.4 Rank, inverse and least squares in NumPy

## c-tips | Three good habits with numpy.linalg
These computations are expensive and delicate on large matrices, so we use the optimised routines: `matrix_rank`, `det`, `inv`, `pinv` and `lstsq`.

**Remark 4.25.**

- **`inv` or `pinv`**: `np.linalg.inv(A)` only works on square, non-singular matrices. First check the shape, and that the determinant is not numerically zero (`np.isclose`). `np.linalg.pinv(A)` uses the SVD and works on **any** matrix.
- **Straight to least squares**: `np.linalg.lstsq` (with `rcond=None`) minimises $\norm{Ax - b}_2^2$ directly, without forming an inverse.
- **Unpack the output**: `lstsq` returns four things (solution, residuals, rank, singular values). Keep the first:

```
sol, _, _, _ = np.linalg.lstsq(A, b, rcond=None)
```

## c-solve | Worked example: inv, pinv and lstsq
```
import numpy as np

def solve_linear_system(A, b):
    """Solve Ax = b using inv if square and non-singular, else pinv."""
    m, n = A.shape                       # m equations, n unknowns
    if m == n and not np.isclose(np.linalg.det(A), 0.0):
        return np.linalg.inv(A) @ b      # the exact solution
    return np.linalg.pinv(A) @ b         # the least-squares solution

# 3 equations, 2 unknowns: inv would fail
A = np.array([[1.0, 0.0],
              [1.0, 1.0],
              [1.0, 2.0]])
b = np.array([1.0, 1.0, 4.0])

x_pinv = solve_linear_system(A, b)
x_lstsq, _, _, _ = np.linalg.lstsq(A, b, rcond=None)
residual = b - A @ x_lstsq

print(np.allclose(x_pinv, x_lstsq))      # True: [0.5, 1.5]
print(np.allclose(A.T @ residual, 0))    # True: the Normal Equation
```

Step by step:

- `m, n = A.shape` unpacks rows (equations) and columns (unknowns).
- `m == n and not np.isclose(np.linalg.det(A), 0.0)` checks two things together: square, and determinant not numerically zero. `np.isclose` instead of `== 0` protects against rounding, and stops `inv` from crashing with a `LinAlgError`.
- `np.linalg.inv(A) @ b` runs only when $A$ is square and invertible.
- `np.linalg.pinv(A) @ b` runs in every other case, and gives $\hat x = [0.5, 1.5]^T$ here.
- In `x_lstsq, _, _, _`, each underscore means "discard this output".
- `np.allclose(...)` confirms, up to rounding, that both methods agree and that the residual is orthogonal to the columns of $A$.

## c-lab | Lab tasks
1. Return the rank of $A$ with `np.linalg.matrix_rank`.
2. Return the determinant of a square $A$.
3. Check that $A$ is square and non-singular, raise a `ValueError` otherwise, and return $A^{-1}$.
4. Return the pseudoinverse of any matrix.
5. Solve $Ax = b$ and compare with `lstsq`. (The worked example.)

+++ One way to write them, try first
```
def rank(A):
    return np.linalg.matrix_rank(A)

def determinant(A):
    return np.linalg.det(A)

def inverse(A):
    m, n = A.shape
    if m != n:
        raise ValueError("A is not square")
    if np.isclose(np.linalg.det(A), 0.0):
        raise ValueError("A is singular")
    return np.linalg.inv(A)

def pseudoinverse(A):
    return np.linalg.pinv(A)
```
+++

# practice

## p1 | A determinant and a rank
$$A = \m{3 & 1 & 0 \\ 1 & 2 & 1 \\ 0 & 1 & 2}$$

??? Compute $\det(A)$ along the first row, and deduce $\rk(A)$.
$$\det(A) = 3 \begin{vmatrix} 2 & 1 \\ 1 & 2 \end{vmatrix} - 1 \begin{vmatrix} 1 & 1 \\ 0 & 2 \end{vmatrix} + 0 = 3(3) - 1(2) = 7$$

Not zero, so $\rk(A) = 3$.

## p2 | A singular matrix
$$A = \m{1 & 3 & 2 \\ 0 & 2 & 1 \\ 2 & 6 & 4}$$

??? Compute $\det(A)$.
Along the first column (it has a zero):

$$\det(A) = 1 \begin{vmatrix} 2 & 1 \\ 6 & 4 \end{vmatrix} + 2 \begin{vmatrix} 3 & 2 \\ 2 & 1 \end{vmatrix} = 1(2) + 2(-1) = 0$$

So $A$ is singular.

??? Why is $\rk(A) < 3$?
Row 3 is exactly $2 \times$ row 1, so the three rows are linearly dependent. Only two are independent (rows 1 and 2 are not parallel), so $\rk(A) = 2$: 3D space is squashed onto a plane.

## p3 | Transpose, then invert, or the reverse
$$A = \m{2 & 5 \\ 1 & 3}$$

??? Compute $A^{-1}$.
$\det(A) = 6 - 5 = 1$, so

$$A^{-1} = \m{3 & -5 \\ -1 & 2}$$

??? Verify that $(A^T)^{-1} = (A^{-1})^T$.
$$A^T = \m{2 & 1 \\ 5 & 3}, \quad \det(A^T) = 1, \quad (A^T)^{-1} = \m{3 & -1 \\ -5 & 2}$$

And transposing $A^{-1}$ gives $\m{3 & -1 \\ -5 & 2}$ too. Equal.

## p4 | A triangular system
**Recall.** A square matrix is **upper-triangular** if everything below the diagonal is zero, and **lower-triangular** if everything above is zero. The determinant of a triangular matrix is the product of its diagonal, and the system is solved from the last row upwards (back-substitution).

$$\m{2 & 1 & -1 \\ 0 & 3 & 2 \\ 0 & 0 & 4} \m{x_1 \\ x_2 \\ x_3} = \m{3 \\ 10 \\ 8}$$

??? Is $A$ invertible?
$\det(A) = 2 \cdot 3 \cdot 4 = 24 \neq 0$. Yes, so the solution is unique.

??? Find $x$.
From the last row upwards:

$$\begin{aligned} 4x_3 = 8 &\implies x_3 = 2 \\ 3x_2 + 2(2) = 10 &\implies x_2 = 2 \\ 2x_1 + 2 - 2 = 3 &\implies x_1 = \tfrac32 \end{aligned}$$

$$x = \m{3/2 \\ 2 \\ 2}$$

## p5 | The pseudoinverse of a tall matrix
$$A = \m{1 & 1 \\ 0 & 1 \\ 1 & 0}$$

??? Compute $A^+ = (A^TA)^{-1}A^T$.
$$A^TA = \m{2 & 1 \\ 1 & 2}, \qquad (A^TA)^{-1} = \frac13 \m{2 & -1 \\ -1 & 2}$$

$$A^+ = \frac13 \m{2 & -1 \\ -1 & 2} \m{1 & 0 & 1 \\ 1 & 1 & 0} = \frac13 \m{1 & -1 & 2 \\ 1 & 2 & -1}$$

??? Verify that $A^+A = I_2$.
$$A^+A = \frac13 \m{1 + 0 + 2 & 1 - 1 + 0 \\ 1 + 0 - 1 & 1 + 2 + 0} = \frac13 \m{3 & 0 \\ 0 & 3} = I_2$$

## p6 | The pseudoinverse of a wide matrix
$$A = \m{1 & 0 & 2 \\ 0 & 1 & 1}$$

??? Compute $A^+ = A^T(AA^T)^{-1}$.
$$AA^T = \m{5 & 2 \\ 2 & 2}, \quad \det = 6, \quad (AA^T)^{-1} = \frac16 \m{2 & -2 \\ -2 & 5}$$

$$A^+ = \m{1 & 0 \\ 0 & 1 \\ 2 & 1} \cdot \frac16 \m{2 & -2 \\ -2 & 5} = \frac16 \m{2 & -2 \\ -2 & 5 \\ 2 & 1}$$

??? Verify that $AA^+ = I_2$.
$$AA^+ = \frac16 \m{2 + 4 & -2 + 2 \\ -2 + 2 & 5 + 1} = \frac16 \m{6 & 0 \\ 0 & 6} = I_2$$

## p7 | Fit a line through three points
Three observations: $(0, 2)$, $(1, 3)$, $(2, 6)$. Fit the line $y = w_1 + w_2 x$, where $w_1$ is the intercept and $w_2$ the slope.

??? (a) Set up the system $Aw = b$.
The first column is all ones, to multiply the intercept. The second holds the $x$ values:

$$A = \m{1 & 0 \\ 1 & 1 \\ 1 & 2}, \qquad b = \m{2 \\ 3 \\ 6}$$

??? (b) Solve $w = (A^TA)^{-1}A^Tb$.
$$A^TA = \m{3 & 3 \\ 3 & 5}, \qquad A^Tb = \m{11 \\ 15}$$

$$w = \frac16 \m{5 & -3 \\ -3 & 3} \m{11 \\ 15} = \frac16 \m{10 \\ 12} = \m{5/3 \\ 2}$$

The line is $y = \frac53 + 2x$.

??? (c) Compute $r = b - Aw$ and verify $A^Tr = 0$.
$$Aw = \m{5/3 \\ 11/3 \\ 17/3}, \qquad r = \m{1/3 \\ -2/3 \\ 1/3}$$

$$A^Tr = \m{\frac13 - \frac23 + \frac13 \\[2pt] 0 - \frac23 + \frac23} = \m{0 \\ 0}$$

## p8 | An exact system, and the size of its solution
$$A = \m{3 & 1 \\ 1 & 3}, \qquad b = \m{7 \\ 5}$$

??? (a) Compute $\det(A)$ and $A^{-1}$.
$$\det(A) = 9 - 1 = 8, \qquad A^{-1} = \frac18 \m{3 & -1 \\ -1 & 3}$$

??? (b) Find $x = A^{-1}b$.
$$x = \frac18 \m{21 - 5 \\ -7 + 15} = \frac18 \m{16 \\ 8} = \m{2 \\ 1}$$

??? (c) Compute $\norm{x}_1$, $\norm{x}_2$ and $\norm{x}_\infty$.
$$\norm{x}_1 = 3 \qquad \norm{x}_2 = \sqrt5 \approx 2.24 \qquad \norm{x}_\infty = 2$$

# recap
- Rank: independent columns, the dimension of the output. $\rk(A) + \dim\ker(A) = n$.
- $|\det(A)|$ is how much areas or volumes are multiplied. $\det\m{a & b \\ c & d} = ad - bc$. $\det(AB) = \det(A)\det(B)$.
- For a square matrix: invertible $\iff \det(A) \neq 0 \iff$ full rank.
- $\m{a & b \\ c & d}^{-1} = \frac{1}{ad - bc}\m{d & -b \\ -c & a}$. And $(AB)^{-1} = B^{-1}A^{-1}$.
- Pseudoinverse, always exists. Tall: $(A^TA)^{-1}A^T$. Wide: $A^T(AA^T)^{-1}$.
- $Ax = b$ has a solution when $\rk(A) = \rk([A \mid b])$: one if the rank is $n$, infinitely many if it is less.
- Least squares: $\hat x = A^+b$, from $A^TA\hat x = A^Tb$. The residual is perpendicular to every column of $A$.
