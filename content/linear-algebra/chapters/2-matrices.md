n: 2
short: Matrices
title: Matrices and linear transformations
src: Handout 1, chapter 2 · pages 13 to 22 · files L1 and L2
lede: A matrix is a grid of numbers, and also a machine: a vector goes in, a transformed vector comes out. Every layer of a neural network is one of these machines. This chapter multiplies matrices, names the special ones, and shows what they do to a shape.

# notes | 2.1 Definitions

## matrix | What a matrix is
In chapter 1, vectors were coordinates on a grid, and adding two vectors looked much like adding two numbers. The real leap is **multiplication**. Multiplying two real numbers is straightforward; in higher dimensions there is no single multiplication that does everything. We already have scalar multiplication. Here is the second, far richer one: **matrices and matrix multiplication**.

**Definition 2.1 (Matrix).** A matrix $A$ of size $m \times n$ is a rectangular array of real numbers, in $m$ rows and $n$ columns:

$$A = \m{a_{11} & a_{12} & \cdots & a_{1n} \\ a_{21} & a_{22} & \cdots & a_{2n} \\ \vdots & \vdots & \ddots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn}}$$

Each entry $a_{ij}$ is indexed first by its **row** $i$, then by its **column** $j$. The space of all real $m \times n$ matrices is written $\M{m}{n}$, or $\R^{m \times n}$.

You can read a matrix as a column of $m$ row vectors, or as a row of $n$ column vectors.

+++ Historical note: the birth of matrices
Rectangular tables of coefficients solved linear systems in ancient China (*The Nine Chapters on the Mathematical Art*, c. 200 BCE). The term *matrix* (Latin for "womb", as the array that generates determinants) was coined in 1850 by James Joseph Sylvester. Arthur Cayley then developed the algebra of matrices in his 1858 memoir.
+++

!!! Example: read the entries
$$A = \m{4 & -1 & 7 \\ 0 & 5 & 2}$$

2 rows and 3 columns, so $A$ is $2 \times 3$. The first index is the row, the second the column:

- $a_{12} = -1$: row 1, column 2.
- $a_{21} = 0$: row 2, column 1.
- $a_{23} = 2$: row 2, column 3.

As columns, it is three vectors of 2 numbers. As rows, it is two vectors of 3 numbers.
!!!

## square | Square and rectangular
**Example 2.3.** A matrix with as many rows as columns ($m = n$) is a **square matrix**:

$$A = \m{2 & -1 \\ 0 & 3} \in \M{2}{2} \quad \text{(square)}$$

$$B = \m{1 & 4 & -2 \\ 0 & 5 & 1} \in \M{2}{3} \quad \text{(rectangular)}$$

## add-scale | Adding and scaling matrices
At first glance, matrices of the same size behave like vectors reshaped into a grid.

**Proposition 2.4.** Given $A, B \in \M{m}{n}$ and a scalar $\lambda$, the sum and the scalar multiple are defined entry by entry:

$$(A + B)_{ij} = a_{ij} + b_{ij} \qquad (\lambda A)_{ij} = \lambda a_{ij}$$

!!! Example: add and scale
$$A = \m{1 & 2 \\ 3 & 0} \qquad B = \m{4 & -1 \\ 2 & 5}$$

$$A + B = \m{1 + 4 & 2 - 1 \\ 3 + 2 & 0 + 5} = \m{5 & 1 \\ 5 & 5}$$

$$3A = \m{3 \times 1 & 3 \times 2 \\ 3 \times 3 & 3 \times 0} = \m{3 & 6 \\ 9 & 0}$$
!!!

## matmul | Multiplying two matrices
What makes matrices richer than vectors: we can multiply them together whenever their **inner dimensions match**.

**Definition 2.5.** Let $A \in \M{m}{n}$ and $B \in \M{n}{p}$. Their product $C = AB$ is the $m \times p$ matrix whose entry $(i, j)$ multiplies the $i$-th **row** of $A$ with the $j$-th **column** of $B$, entry by entry, and adds up:

$$c_{ij} = a_{i1} b_{1j} + a_{i2} b_{2j} + \cdots + a_{in} b_{nj} = \sum_{k=1}^{n} a_{ik} b_{kj}$$

[[rowcol]]

**Example 2.6.** With

$$A = \m{2 & -1 \\ 1 & 3}, \qquad B = \m{1 & 4 \\ 0 & -2}$$

$$A + B = \m{3 & 3 \\ 1 & 1}, \qquad 2A = \m{4 & -2 \\ 2 & 6}$$

$$AB = \m{(2)(1) + (-1)(0) & (2)(4) + (-1)(-2) \\ (1)(1) + (3)(0) & (1)(4) + (3)(-2)} = \m{2 & 10 \\ 1 & -2}$$

!!! Example: a rectangular product, entry by entry
$$A = \m{1 & 2 & 0 \\ 3 & -1 & 2} \qquad B = \m{2 & 1 \\ 0 & 3 \\ 1 & -1}$$

**Sizes first:** $(2 \times 3)(3 \times 2)$. The inner numbers match, and the answer is $2 \times 2$.

Each entry is one row of $A$ against one column of $B$:

- Row 1, column 1: $(1)(2) + (2)(0) + (0)(1) = 2$
- Row 1, column 2: $(1)(1) + (2)(3) + (0)(-1) = 7$
- Row 2, column 1: $(3)(2) + (-1)(0) + (2)(1) = 8$
- Row 2, column 2: $(3)(1) + (-1)(3) + (2)(-1) = -2$

$$AB = \m{2 & 7 \\ 8 & -2}$$
!!!

## matvec | A matrix acts on a vector
The most important role of a matrix in AI is to be a **linear transformation** on vectors.

**Definition 2.7.** Any matrix $A \in \M{m}{n}$ defines a linear function $T_A : \R^n \to \R^m$, given by $v \mapsto Av$, where

$$Av = \m{a_{11} v_1 + \cdots + a_{1n} v_n \\ a_{21} v_1 + \cdots + a_{2n} v_n \\ \vdots \\ a_{m1} v_1 + \cdots + a_{mn} v_n} \in \R^m$$

In summation notation, the $i$-th component is

$$(Av)_i = \sum_{j=1}^{n} a_{ij} v_j$$

!!! Example: a matrix times a vector, two ways
$$A = \m{2 & 0 & 1 \\ 1 & 3 & -1} \qquad v = \m{1 \\ 2 \\ 3}$$

**By rows:** each row against $v$.

$$Av = \m{(2)(1) + (0)(2) + (1)(3) \\ (1)(1) + (3)(2) + (-1)(3)} = \m{5 \\ 4}$$

**By columns:** the entries of $v$ are the amounts of each column.

$$1\m{2 \\ 1} + 2\m{0 \\ 3} + 3\m{1 \\ -1} = \m{5 \\ 4}$$

The same answer. So $Av$ is a linear combination of the columns of $A$. A vector of 3 numbers went in, a vector of 2 came out.
!!!

# notes | 2.2 Special structures

## transpose | The transpose: swap rows and columns
**Definition 2.8.** The transpose $A^T$ swaps rows and columns: $(A^T)_{ij} = a_{ji}$. An $m \times n$ matrix becomes $n \times m$.

$$\m{a & b & c \\ d & e & f}^T = \m{a & d \\ b & e \\ c & f}$$

In particular, transposing a column vector turns it into a row vector: $v^T = [v_1, \dots, v_n]$.

!!! Example: transpose a matrix
$$A = \m{1 & 2 & 3 \\ 4 & 5 & 6} \qquad A^T = \m{1 & 4 \\ 2 & 5 \\ 3 & 6}$$

Row 1 of $A$, $[1, 2, 3]$, became column 1 of $A^T$. The entry 3 was in row 1, column 3, and is now in row 3, column 1. The size went from $2 \times 3$ to $3 \times 2$.
!!!

## symmetric | Symmetric and diagonal matrices
**Definition 2.9.** Let $A$ be a square matrix.

- $A$ is **symmetric** if $A^T = A$, that is $a_{ij} = a_{ji}$ for all $i, j$.
- $A$ is **diagonal** if every entry off the diagonal is zero:

$$D = \m{d_1 & 0 & \cdots & 0 \\ 0 & d_2 & \cdots & 0 \\ \vdots & \vdots & \ddots & \vdots \\ 0 & 0 & \cdots & d_n}$$

Every diagonal matrix is automatically symmetric.

!!! Example: symmetric or not?
$$A = \m{2 & 5 \\ 5 & 1} \qquad B = \m{2 & 5 \\ 4 & 1} \qquad D = \m{2 & 0 \\ 0 & 1}$$

- $A$ is symmetric: the two numbers across the diagonal are equal, $5$ and $5$.
- $B$ is not: $5$ and $4$ differ.
- $D$ is diagonal, so it is symmetric too: $0$ and $0$.
!!!

## identity | The identity matrix
**Definition 2.10.** The identity $I_n$ is the diagonal matrix with only 1s on the diagonal:

$$I_n = \m{1 & 0 & \cdots & 0 \\ 0 & 1 & \cdots & 0 \\ \vdots & \vdots & \ddots & \vdots \\ 0 & 0 & \cdots & 1}$$

It is the neutral element of matrix multiplication: $I_n v = v$ for every $v \in \R^n$. It is the number 1 of matrices.

!!! Example: multiplying by I changes nothing
$$\m{1 & 0 \\ 0 & 1}\m{7 \\ -3} = \m{(1)(7) + (0)(-3) \\ (0)(7) + (1)(-3)} = \m{7 \\ -3}$$

The same with a matrix:

$$\m{1 & 0 \\ 0 & 1}\m{1 & 2 \\ 3 & 4} = \m{1 & 2 \\ 3 & 4}$$
!!!

## orthogonal-matrix | Orthogonal matrices
**Definition 2.11.** A square matrix $Q$ is **orthogonal** if

$$Q^T Q = I_n$$

For square matrices this automatically implies $Q Q^T = I_n$.

> **Why "orthogonal"? (Remark 2.12)** For now, $Q^T Q = I_n$ is just a clean identity. In chapter 4 it will mean that $Q^T$ undoes the action of $Q$. Chapter 3 (section 3.1) unpacks the geometry: orthogonal matrices preserve all lengths and angles.

!!! Example: check that Q is orthogonal
$$Q = \frac15 \m{3 & -4 \\ 4 & 3} \qquad Q^T = \frac15 \m{3 & 4 \\ -4 & 3}$$

Multiply. The two fifths give $\frac{1}{25}$ in front:

$$Q^TQ = \frac{1}{25} \m{9 + 16 & -12 + 12 \\ -12 + 12 & 16 + 9}$$

$$= \frac{1}{25} \m{25 & 0 \\ 0 & 25} = \m{1 & 0 \\ 0 & 1} = I_2$$

It is the identity, so $Q$ is orthogonal.
!!!

# notes | 2.3 Algebraic properties

## rules | The rules of matrix algebra
**Theorem 2.13.** Let $A, B, C$ have compatible dimensions and let $r, s \in \R$.

| Rule | Name |
|---|---|
| $A + B = B + A$ | addition is commutative |
| $(A + B) + C = A + (B + C)$ | addition is associative |
| $r(A + B) = rA + rB$ | scalar over a sum |
| $(r + s)A = rA + sA$ | sum of scalars |
| $r(sA) = (rs)A$ | scalars associate |
| $A(BC) = (AB)C$ | multiplication is associative |
| $A(B + C) = AB + AC$ | left distributive |
| $(B + C)A = BA + CA$ | right distributive |
| $r(AB) = (rA)B = A(rB)$ | a scalar can move |
| $I_m A = A I_n = A$ | the identity is neutral |

And for the transpose:

| Rule | Name |
|---|---|
| $(A^T)^T = A$ | twice is nothing |
| $(A + B)^T = A^T + B^T$ | additive |
| $(rA)^T = r A^T$ | homogeneous |
| $(AB)^T = B^T A^T$ | **the order reverses** |
| $(I_n)^T = I_n$ | the identity is symmetric |

The rule $(AB)^T = B^T A^T$ is nicknamed **socks and shoes**: to undo two operations done in sequence, you reverse their order.

!!! Example: the transpose reverses the order
$$A = \m{1 & 2 \\ 0 & 1} \qquad B = \m{3 & 0 \\ 1 & 2}$$

$$AB = \m{5 & 4 \\ 1 & 2} \implies (AB)^T = \m{5 & 1 \\ 4 & 2}$$

**Reversed order,** $B^TA^T$, gives the same matrix:

$$\m{3 & 1 \\ 0 & 2}\m{1 & 0 \\ 2 & 1} = \m{5 & 1 \\ 4 & 2}$$

**Same order,** $A^TB^T$, does not:

$$\m{1 & 0 \\ 2 & 1}\m{3 & 1 \\ 0 & 2} = \m{3 & 1 \\ 6 & 4}$$
!!!

## not-commutative | AB is not BA
One familiar rule is missing: matrix multiplication is **not commutative**. In general $AB \neq BA$, and for rectangular matrices $BA$ may not even exist when $AB$ does.

**Example 2.14.** With

$$A = \m{1 & 2 \\ 0 & 1}, \qquad B = \m{2 & 0 \\ 1 & 1}$$

$$AB = \m{4 & 2 \\ 1 & 1} \qquad\text{but}\qquad BA = \m{2 & 4 \\ 1 & 3}$$

# notes | 2.4 Geometric interpretation

## diagonal-geo | Diagonal matrices stretch along the axes
A matrix sends every vector $v \in \R^n$ to $Av \in \R^m$. To see what it does, watch how it deforms a shape, such as the unit square.

A $2 \times 2$ **diagonal matrix** acts on each coordinate separately:

$$\m{d_1 & 0 \\ 0 & d_2} \m{x \\ y} = \m{d_1 x \\ d_2 y}$$

It stretches ($|d_i| > 1$) or contracts ($0 < |d_i| < 1$) along the axes, without rotating. A square becomes a rectangle.

[[diagonal]]

!!! Example: stretch one axis, squeeze the other
$$\m{3 & 0 \\ 0 & 0.5}\m{2 \\ 4} = \m{3 \times 2 \\ 0.5 \times 4} = \m{6 \\ 2}$$

The $x$ entry became 3 times longer, the $y$ entry half as long. Neither mixed with the other.
!!!

## orthogonal-geo | Orthogonal matrices move without distorting
An **orthogonal matrix** $O$ preserves lengths and angles: it moves an object rigidly, and a square stays the same square. Every orthogonal matrix has $\det(O) = \pm 1$ (chapter 4):

- $\det(O) = +1$: a pure **rotation** around the origin (orientation kept).
- $\det(O) = -1$: a **reflection** across a line through the origin, possibly combined with a rotation (orientation reversed).

[[rigid]]

## rotation | The rotation matrices
**Remark 2.15.** A counterclockwise rotation of the plane by an angle $\theta$ is

$$R(\theta) = \m{\cos\theta & -\sin\theta \\ \sin\theta & \cos\theta}$$

It satisfies $R(\theta)^T R(\theta) = I_2$, and $\det R(\theta) = \cos^2\theta + \sin^2\theta = +1$.

In three dimensions, the rotations around the $x$, $y$ and $z$ axes are

$$R_x(\theta) = \m{1 & 0 & 0 \\ 0 & \cos\theta & -\sin\theta \\ 0 & \sin\theta & \cos\theta}$$

$$R_y(\theta) = \m{\cos\theta & 0 & \sin\theta \\ 0 & 1 & 0 \\ -\sin\theta & 0 & \cos\theta}$$

$$R_z(\theta) = \m{\cos\theta & -\sin\theta & 0 \\ \sin\theta & \cos\theta & 0 \\ 0 & 0 & 1}$$

Each one leaves the coordinate of its own axis unchanged (the row and column with the 1) and applies a 2D rotation to the other two. Any 3D rotation, in robotics or computer graphics, is a product of these.

!!! Example: turn a vector by 90°
For $\theta = 90°$, $\cos\theta = 0$ and $\sin\theta = 1$:

$$R = \m{0 & -1 \\ 1 & 0}$$

$$R\m{3 \\ 1} = \m{(0)(3) + (-1)(1) \\ (1)(3) + (0)(1)} = \m{-1 \\ 3}$$

The length did not change: $\sqrt{9 + 1} = \sqrt{10}$ before, $\sqrt{1 + 9} = \sqrt{10}$ after.
!!!

## svd | Every matrix is rotate, scale, rotate: the SVD
Can every linear transformation be broken into these elementary actions? Yes, and it is one of the most powerful theorems in data science: the **Singular Value Decomposition (SVD)**. Any matrix $A \in \M{m}{n}$, square or not, invertible or not, factorises as

$$A = U \Sigma V^T$$

where $U \in \M{m}{m}$ and $V \in \M{n}{n}$ are orthogonal, and $\Sigma \in \M{m}{n}$ is diagonal with non-negative entries, the **singular values**. Read it from right to left:

1. **rotate** ($V^T$),
2. **scale** along the axes ($\Sigma$),
3. **rotate** again ($U$).

When $A$ is square and all singular values are strictly positive, the transformation is invertible: no information is lost.

+++ Historical note: the discovery of the SVD
Found independently by Eugenio Beltrami (1873) and Camille Jordan (1874) for square matrices, and generalised to rectangular ones by Carl Eckart and Gale Young (1936). Today it is at the core of PCA (section 5.5), recommender systems, image compression, and low-rank adaptation (**LoRA**) in large language models.
+++

!!! Example: the SVD of a small matrix
$$A = \m{2 & 1 \\ 1 & 2}$$

Its three pieces (chapter 5 shows how to find them):

$$U = V = \frac{1}{\sqrt2} \m{1 & 1 \\ 1 & -1} \qquad \Sigma = \m{3 & 0 \\ 0 & 1}$$

Multiply back, from right to left. First $\Sigma V^T$, which stretches the rows by 3 and by 1:

$$\Sigma V^T = \frac{1}{\sqrt2} \m{3 & 3 \\ 1 & -1}$$

Then $U$:

$$U\Sigma V^T = \frac12 \m{3 + 1 & 3 - 1 \\ 3 - 1 & 3 + 1} = \m{2 & 1 \\ 1 & 2} = A$$

The singular values are 3 and 1: along one direction $A$ stretches by 3, along the other it changes nothing.
!!!

# notes | 2.6 Solved exercises

## s1 | Solved 1 · Matrix times matrix, matrix times vector
Compute $AB$ and $Ax$ for

$$A = \m{2 & -1 \\ 3 & 0} \quad B = \m{1 & 4 \\ -2 & 2} \quad x = \m{3 \\ -2}$$

+++ Solution, try first
Dimensions first: $2 \times 2$ times $2 \times 2$ gives $2 \times 2$.

$$AB = \m{(2)(1) + (-1)(-2) & (2)(4) + (-1)(2) \\ (3)(1) + (0)(-2) & (3)(4) + (0)(2)} = \m{4 & 6 \\ 3 & 12}$$

$2 \times 2$ times $2 \times 1$ gives $2 \times 1$:

$$Ax = \m{(2)(3) + (-1)(-2) \\ (3)(3) + (0)(-2)} = \m{8 \\ 9}$$
+++

## s2 | Solved 2 · Symmetric? Orthogonal?
Is $A$ symmetric? Is $Q$ orthogonal?

$$A = \m{3 & -2 \\ -2 & 5}, \qquad Q = \frac{1}{\sqrt2} \m{1 & -1 \\ 1 & 1}$$

+++ Solution, try first
Swapping rows and columns of $A$ gives $A$ again: $A^T = A$, so $A$ is **symmetric**. For $Q$:

$$Q^T Q = \frac12 \m{1 & 1 \\ -1 & 1} \m{1 & -1 \\ 1 & 1} = \frac12 \m{2 & 0 \\ 0 & 2} = I_2$$

So $Q$ is **orthogonal**. It is a $45°$ counterclockwise rotation.
+++

## s3 | Solved 3 · The order matters
Compute $AB$ and $BA$ for

$$A = \m{1 & 2 \\ 0 & -1}, \qquad B = \m{3 & 1 \\ 2 & 0}$$

+++ Solution, try first
$$AB = \m{7 & 1 \\ -2 & 0}, \qquad BA = \m{3 & 5 \\ 2 & 4}$$

$AB \neq BA$: matrix multiplication is not commutative.
+++

## s4 | Solved 4 · Scale, then rotate
With a scaling $D$, a $90°$ counterclockwise rotation $O$ and a vector $v$, compute $v' = Dv$, then $v'' = Ov'$, then $M = OD$, and verify $Mv = v''$.

$$D = \m{3 & 0 \\ 0 & 2} \quad O = \m{0 & -1 \\ 1 & 0} \quad v = \m{2 \\ 1}$$

+++ Solution, try first
Scaling first, then rotation:

$$v' = Dv = \m{6 \\ 2}, \qquad v'' = Ov' = \m{-2 \\ 6}$$

Now one combined matrix. The **rightmost matrix acts first**:

$$M = OD = \m{0 & -2 \\ 3 & 0}, \qquad Mv = \m{-2 \\ 6} = v''$$

This is associativity at work: $(OD)v = O(Dv)$.
+++

## s5 | Solved 5 · The symmetric part of a matrix
$$A = \m{4 & 5 \\ 1 & -2}, \qquad x = \m{1 \\ -1}$$

(a) Build the symmetric part $S = \frac12(A + A^T)$, and prove that $S^T = S$ for any square $A$. (b) Compute $y = Sx$ and $\norm{y}_2$. (c) Why is it useful?

+++ Solution, try first
**(a)** Average $A$ with its transpose:

$$S = \frac12 \left( \m{4 & 5 \\ 1 & -2} + \m{4 & 1 \\ 5 & -2} \right) = \m{4 & 3 \\ 3 & -2}$$

In general, because the transpose is linear and doing it twice is nothing:

$$S^T = \tfrac12 (A + A^T)^T = \tfrac12 (A^T + A) = S$$

**(b)**

$$y = Sx = \m{4 - 3 \\ 3 + 2} = \m{1 \\ 5}, \qquad \norm{y}_2 = \sqrt{1 + 25} = \sqrt{26}$$

**(c)** Every square matrix splits uniquely as $A = S + K$, with $S$ symmetric and $K = \frac12(A - A^T)$ *skew-symmetric* ($K^T = -K$). In a **quadratic form** $x^T A x$ (a second-order loss approximation, a Rayleigh quotient), the skew part cancels: $x^T K x = 0$, so $x^T A x = x^T S x$. Only $S$ affects the curvature. In numerical code, replacing a nearly symmetric matrix by $\frac12(A + A^T)$ removes tiny rounding errors before calling `np.linalg.eigh`.
+++

# ideas | The 5 ideas

## k-machine | A matrix is a machine for vectors
Put a vector in, get a vector out. A matrix with 2 rows and 3 columns takes vectors of 3 numbers and returns vectors of 2.

The machine is **linear**: straight lines stay straight, and the origin does not move. One layer of a neural network is mostly this: multiply by a big matrix, whose numbers were learned in training.

→ matvec | A matrix acts on a vector

## k-rowcol | Row times column, and the inner sizes must match
To get one entry of $AB$, take a row of $A$ and a column of $B$, multiply them pair by pair, and add.

Before any product, write the sizes next to each other: $(m \times n) \cdot (n \times p)$. The two inner numbers must be equal, and the outer two are the size of the answer. Most errors in deep learning code are this check failing.

→ matmul | Multiplying two matrices

## k-order | The order changes the result
Put on your socks, then your shoes. The other order does not work. Matrices are the same: $AB$ and $BA$ are usually different.

In $ODv$ the matrix **closest to the vector acts first**: first $D$, then $O$. And to undo or transpose, you reverse: $(AB)^T = B^T A^T$.

→ not-commutative | AB is not BA

## k-shapes | Diagonal stretches, orthogonal turns
Two kinds of matrix are easy to picture. A **diagonal** matrix stretches or squeezes along the axes: a square becomes a rectangle. An **orthogonal** matrix turns or mirrors: a square stays the same square, somewhere else.

You recognise an orthogonal matrix by one test: $Q^T Q = I$.

→ orthogonal-geo | Orthogonal matrices move without distorting

## k-svd | Every matrix is turn, stretch, turn
However complicated a matrix looks, it only does three things in a row: rotate, stretch along the axes, rotate again. That is the **SVD**, $A = U\Sigma V^T$.

The stretch factors tell you which directions matter. Drop the tiny ones and you get a smaller matrix that does almost the same job. This is how images are compressed, and how **LoRA** fine-tunes a large language model cheaply.

→ svd | The SVD

# code | 2.5 Matrices in NumPy

## c-shortcuts | The shortcuts, and the check to make first
In everyday practice:

| Maths | NumPy |
|---|---|
| $A + B$ | `A + B` or `np.add(A, B)` |
| $cA$ | `c * A` |
| $A^T$ | `A.T` or `np.transpose(A)` |
| $AB$ | `A @ B` or `np.matmul(A, B)` |

**Always check dimensions (Remark 2.17).** Before multiplying, by hand or in code:

$$A_{m \times n} \cdot B_{n \times p} = C_{m \times p}$$

The number of columns of $A$ must equal the number of rows of $B$, or the product is undefined. In your own function, include the check, and return `None` or raise an error.

> **`*` is not `@`.** `A * B` multiplies corresponding entries one by one (the Hadamard product). `A @ B` is the true matrix product. NumPy will not warn you if you mix them up.

## c-matmul | Worked example: multiplication by hand
```
import numpy as np

def safe_matmul(A, B):
    """Multiply A (m x n) and B (n x p) manually, with a dimension check."""
    if A.shape[1] != B.shape[0]:
        return None
    m, p = A.shape[0], B.shape[1]
    C = np.zeros((m, p))
    for i in range(m):
        for j in range(p):
            C[i, j] = np.sum(A[i, :] * B[:, j])
    return C

A = np.array([[2.0, -1.0], [1.0, 3.0]])
B = np.array([[1.0, 4.0], [0.0, -2.0]])

elem_prod = A * B     # element by element (same shape required)
mat_prod = A @ B      # true matrix product (matches safe_matmul)

# 2D broadcasting: add a 1D row vector b to every row of A
b = np.array([10.0, 100.0])
A_shifted = A + b     # row 0: [12, 99], row 1: [11, 103]
```

Line by line:

- `A.shape` is the pair (rows, columns), so `A.shape[1] != B.shape[0]` checks the inner dimensions.
- `np.zeros((m, p))` prepares an empty $m \times p$ result.
- `A[i, :]` is the whole row $i$ of $A$, `B[:, j]` the whole column $j$ of $B$. Multiply with `*`, add with `np.sum`: that is $c_{ij}$.
- `A + b` is 2D broadcasting: `b` has as many entries as $A$ has columns, so it is added to every row. This is exactly how a bias vector is added in a neural network.

## c-lab | Lab tasks
1. Return $A + B$ for two matrices of the same shape.
2. Return $cA$.
3. Check the dimensions and return both $AB$ and $BA$ whenever defined, without `np.matmul` or `@`. (The worked example.)
4. Return $A^T$ without `A.T` or `np.transpose`.

+++ One way to write them, try first
```
def add(A, B):
    if A.shape != B.shape:
        return None
    return A + B

def scale(A, c):
    return c * A

def both_products(A, B):
    return safe_matmul(A, B), safe_matmul(B, A)   # None where undefined

def transpose(A):
    m, n = A.shape
    T = np.zeros((n, m))
    for i in range(m):
        T[:, i] = A[i, :]      # row i becomes column i
    return T
```
+++

# practice

## p1 | Two products, two sizes
$$A = \m{2 & 0 & -1 \\ 1 & 3 & 2}, \qquad B = \m{1 & -2 \\ 0 & 3 \\ 4 & 1}$$

??? Compute $AB$. What size is it?
$(2 \times 3)(3 \times 2)$ gives $2 \times 2$:

$$AB = \m{2 + 0 - 4 & -4 + 0 - 1 \\ 1 + 0 + 8 & -2 + 9 + 2} = \m{-2 & -5 \\ 9 & 9}$$

??? Compute $BA$. What size is it?
$(3 \times 2)(2 \times 3)$ gives $3 \times 3$:

$$BA = \m{0 & -6 & -5 \\ 3 & 9 & 6 \\ 9 & 3 & -2}$$

Same two matrices, and the two products do not even have the same size.

## p2 | Make it symmetric, check a reflection
$$A = \m{2 & 3k - 2 \\ 7 & -1}, \qquad Q = \m{-1 & 0 \\ 0 & 1}$$

??? Find $k$ such that $A$ is symmetric.
The two off-diagonal entries must be equal: $3k - 2 = 7$, so $k = 3$.

??? Verify that $Q^T Q = I_2$.
$Q$ is diagonal, so $Q^T = Q$, and

$$Q^T Q = \m{(-1)^2 & 0 \\ 0 & 1^2} = I_2$$

It is a reflection across the $y$-axis: $x$ changes sign, $y$ stays.

## p3 | Socks and shoes
$$A = \m{1 & 3 \\ -2 & 2}, \qquad B = \m{2 & -1 \\ 0 & 4}$$

??? Compute $(AB)^T$ and $B^T A^T$ separately.
$$AB = \m{2 & 11 \\ -4 & 10} \quad\Rightarrow\quad (AB)^T = \m{2 & -4 \\ 11 & 10}$$

$$B^T A^T = \m{2 & 0 \\ -1 & 4} \m{1 & -2 \\ 3 & 2} = \m{2 & -4 \\ 11 & 10}$$

They are equal. The order reverses.

## p4 | Scale, then reflect
$$D = \m{2 & 0 \\ 0 & 0.5} \quad O = \m{1 & 0 \\ 0 & -1} \quad v = \m{3 \\ -2}$$

??? (a) Compute $v' = Dv$ and $v'' = Ov'$.
$$v' = \m{6 \\ -1}, \qquad v'' = \m{6 \\ 1}$$

??? (b) Compute $M = OD$ and verify $Mv = v''$.
$$M = OD = \m{2 & 0 \\ 0 & -0.5}, \qquad Mv = \m{6 \\ 1} = v''$$

## p5 | Scale then rotate, or rotate then scale?
$$D = \m{3 & 0 \\ 0 & 1} \quad O = \m{0 & -1 \\ 1 & 0} \quad v = \m{1 \\ 2}$$

??? Compute $M_1 = OD$ and $M_2 = DO$, and apply both to $v$.
$$M_1 = OD = \m{0 & -1 \\ 3 & 0}, \qquad M_1 v = \m{-2 \\ 3}$$

$$M_2 = DO = \m{0 & -3 \\ 1 & 0}, \qquad M_2 v = \m{-6 \\ 1}$$

??? Why are the results different, geometrically?
$D$ stretches along the **$x$-axis** by 3. In $M_1$ the original $x$-coordinate (1) is stretched, then turned. In $M_2$ the vector is turned first, so what now lies along the $x$-axis is the original $y$-coordinate ($-2$), and *that* gets stretched to $-6$. The stretch hits a different part of the vector.

## p6 | An orthogonal matrix times a scaling
$$Q = \m{0 & -1 \\ 1 & 0}, \qquad D = \m{2 & 0 \\ 0 & 4}$$

??? (a) Compute $A = QD$ and $A^T$.
$$A = \m{0 & -4 \\ 2 & 0}, \qquad A^T = \m{0 & 2 \\ -4 & 0}$$

??? (b) Show that $A^T A = D^2$.
$$A^T A = (QD)^T (QD) = D^T (Q^T Q) D = D^T I D = D^2$$

because $Q^T Q = I_2$ and $D^T = D$. In numbers:

$$A^T A = \m{4 & 0 \\ 0 & 16} = D^2$$

??? (c) Why does $A$ change lengths, although $Q$ is orthogonal?
$A = QD$ first applies $D$, which stretches by 2 and by 4 along the axes, and only then rotates with $Q$. The rotation preserves the lengths it receives, but $D$ has already changed them.

## p7 | Two orthogonal matrices in a row
Suppose $Q_1$ and $Q_2$ are both orthogonal $n \times n$ matrices.

??? Prove that $Q_1 Q_2$ is orthogonal.
$$(Q_1 Q_2)^T (Q_1 Q_2) = Q_2^T \underbrace{Q_1^T Q_1}_{I_n} Q_2 = Q_2^T Q_2 = I_n$$

The first step is socks and shoes: $(Q_1 Q_2)^T = Q_2^T Q_1^T$.

??? What does it mean geometrically?
Two rigid motions, one after the other, are still a rigid motion. Turning or mirroring twice never distorts a shape.

# recap
- An $m \times n$ matrix has $m$ rows and $n$ columns, and sends vectors of $\R^n$ to $\R^m$.
- $c_{ij}$ is row $i$ of $A$ times column $j$ of $B$. Sizes: $(m \times n)(n \times p) = m \times p$.
- $AB \neq BA$ in general. In $ABv$, $B$ acts first. $(AB)^T = B^T A^T$.
- Symmetric: $A^T = A$. Diagonal: zero off the diagonal. Identity: $I v = v$. Orthogonal: $Q^T Q = I$.
- Diagonal matrices stretch along the axes; orthogonal ones rotate ($\det = +1$) or reflect ($\det = -1$).
- SVD: every matrix is $U \Sigma V^T$, rotate, scale, rotate.
- In NumPy, `@` is the matrix product and `*` is entry by entry.
