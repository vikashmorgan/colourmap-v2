n: 1
short: Vectors
title: Vectors, norms, and linear operations
src: Handout 1, chapter 1 · pages 2 to 13 · file L1
lede: A vector is an ordered list of numbers that describes one thing: an apartment, an image, a sentence. This chapter adds vectors, stretches them, measures how long they are, and separates how big a vector is from where it points.

# notes | Before you start

## intro | Why linear algebra
Modern AI systems, from classical regression models to deep neural networks and Transformers, all speak the same underlying language: **linear algebra**. Every input (an image, a sentence, a customer profile) is encoded as an array of numbers, and every layer of a model transforms those arrays through structured algebraic operations.

By "modern AI systems", think of the everyday technologies built on these tools:

- **Large language models (LLMs)**, such as Gemini, GPT or Claude: they represent words as high-dimensional vectors and combine them through matrix multiplications and attention layers.
- **Computer vision**: image classification, medical imaging, autonomous driving, facial recognition. Every photograph is processed as grids of pixel intensities.
- **Recommendation engines**, behind Amazon, Netflix and Spotify: they match user preferences to millions of products, films or songs by measuring geometric similarity between vectors.

The aim is not abstract completeness but mathematical **fluency**: a clear geometric intuition for high-dimensional spaces, with every tool connected to machine learning and NumPy.

## plan | The five modules, and two questions
1. **Vectors, norms, and linear operations**: data as points and directions in $\R^n$, measuring magnitude, normalising, vectorising in NumPy.
2. **Matrices and linear transformations**: matrices as geometric actions (scaling, rotation, reflection, projection) and as the engine of neural network layers.
3. **Dot products and cosine similarity**: angles, orthogonality, and semantic similarity in vector search and attention.
4. **Rank, inverse, and determinant**: invertibility, linear systems, and least-squares regression via the Moore-Penrose pseudoinverse.
5. **Eigenvalues, eigenvectors, and PCA**: the invariant directions of a linear map, and dimensionality reduction.

Throughout the course, ask two questions: *what does this operation do geometrically, and what does it mean for our data?*

# notes | 1.1 Definitions

## vector | What a vector is
From a data science perspective, a vector is an ordered list of numerical features describing a single observation. An apartment described by its floor area and its distance from the centre is a 2-dimensional vector. A greyscale $28 \times 28$ image flattened into pixel intensities is a 784-dimensional vector.

Geometrically, the same numbers specify a point, or equivalently an arrow starting from the origin.

**Definition 1.1 (Vector in $\R^n$).** A vector in $\R^n$ is an ordered $n$-tuple of real numbers, written by convention as a column:

$$v = \m{v_1 \\ v_2 \\ \vdots \\ v_n}, \qquad v_1, v_2, \dots, v_n \in \R$$

Each scalar $v_i$ is the $i$-th **component** (or entry) of $v$, and $n$ is the **dimension** of the vector.

> **Column or row? (Remark 1.2)** In theory, vectors are written vertically, as columns. In data tables (spreadsheets, NumPy), each observation is usually stored horizontally, as a row $[v_1, v_2, \dots, v_n]$, one below the other. Both are the same list of numbers. Chapter 2 introduces the operation that switches between them.

+++ Historical note: from coordinates to $\R^n$
The bridge between geometry and tuples of numbers began with René Descartes (*La Géométrie*, 1637). The word *vector* (from the Latin *vehere*, "to carry") was coined in 1843 by William Rowan Hamilton, alongside *scalar*. In 1844, Hermann Grassmann published his *Ausdehnungslehre*, laying the foundations for $n$-dimensional spaces long before data science existed.
+++

## vector-2d | A vector in the plane
**Example 1.4.** Consider the two-dimensional vector

$$v = \m{3 \\ 2} \in \R^2$$

Read it either as the point $(3, 2)$, or as the arrow from the origin $O = (0, 0)$ to $(3, 2)$.

[[vector2d]]

## vector-3d | Vectors in space
**Example 1.5.** Now two vectors in $\R^3$:

$$v = \m{2 \\ 3 \\ 0} \qquad\text{and}\qquad w = \m{2 \\ 3 \\ 2}$$

They share the same $x$ and $y$ and differ only in $z$: $v$ lies flat on the $xy$-plane, while $w$ sits directly above it, at height $z = 2$.

[[vector3d]]

By the same definition, a vector can have any number $n$ of coordinates, even when $n > 3$. We cannot draw a 100-dimensional space, but the intuition carries over: each component is a coordinate along one of the $n$ axes. All these vectors together form a set called a **vector space**:

$$\R^n = \left\{ \m{v_1 \\ \vdots \\ v_n} : v_1, \dots, v_n \in \R \right\}$$

## vector-data | Vectors as data points
**Example 1.6.** In machine learning, every vector represents a single observation (a **data point**) inside a dataset. Suppose we predict apartment prices in Milan. Each apartment is a vector in $\R^4$:

$$x = \m{85 \\ 3 \\ 2.4 \\ 2} \begin{array}{l} \leftarrow \text{floor area (m}^2\text{)} \\ \leftarrow \text{number of rooms} \\ \leftarrow \text{km from the centre} \\ \leftarrow \text{floor level} \end{array}$$

A dataset of 1,000 apartments is simply a collection of 1,000 such vectors in $\R^4$.

# notes | 1.2 Linear combinations and scalar multiplication

## operations | Two operations: stretch and add
**Definition 1.7.** Given two vectors $v, w \in \R^n$ and a real scalar $\lambda \in \R$:

$$\lambda v = \m{\lambda v_1 \\ \lambda v_2 \\ \vdots \\ \lambda v_n} \qquad\qquad v + w = \m{v_1 + w_1 \\ v_2 + w_2 \\ \vdots \\ v_n + w_n}$$

The first is **scalar multiplication**, the second **vector addition**. A **linear combination** of vectors $v^{(1)}, \dots, v^{(k)} \in \R^n$ is any vector obtained by combining the two:

$$\lambda_1 v^{(1)} + \lambda_2 v^{(2)} + \cdots + \lambda_k v^{(k)}$$

> **The notation.** $v^{(2)}$ is "the second vector", not a power. $v_2$ is "the second entry of the vector $v$".

!!! Example: what $v^{(2)}$ and $v_2$ mean
Put three vectors side by side. They become the columns of a small matrix:

$$A = \m{5 & 1 & 7 \\ 2 & 8 & 3}$$

$$v^{(1)} = \m{5 \\ 2} \quad v^{(2)} = \m{1 \\ 8} \quad v^{(3)} = \m{7 \\ 3}$$

**Up, in brackets: which vector.** $v^{(2)}$ is the second column, the whole vector $\m{1 \\ 8}$. Nothing is multiplied.

**Down: which entry.** Take one vector on its own, $v = \m{5 \\ 2}$. Its first entry is $v_1 = 5$, its second entry is $v_2 = 2$. That is one number.

| You see | You read | Here |
|---|---|---|
| $v^{(2)}$ | the second vector | $\m{1 \\ 8}$ |
| $v^{(2)}_1$ | the second vector, its first entry | $1$ |
| $v^{(1)}_2$ | the first vector, its second entry | $2$ |
| $v_2^2$ | a real power: $v_2$ times itself | $2 \times 2 = 4$ |

The brackets decide. **With brackets it is a label, without brackets it is a power.**
!!!

!!! Example: a linear combination, step by step
Take $2$ of the first vector, minus $1$ of the second:

$$2v^{(1)} - v^{(2)} = 2\m{5 \\ 2} - \m{1 \\ 8}$$

Stretch first, entry by entry:

$$2\m{5 \\ 2} = \m{2 \times 5 \\ 2 \times 2} = \m{10 \\ 4}$$

Then subtract, entry by entry:

$$\m{10 \\ 4} - \m{1 \\ 8} = \m{10 - 1 \\ 4 - 8} = \m{9 \\ -4}$$
!!!

## scaling | What multiplying by a number does
The geometric meaning of $\lambda v$ depends on the size and the sign of $\lambda$:

- $|\lambda| > 1$: **dilation**, stretches $v$ along its line.
- $0 < |\lambda| < 1$: **contraction**, shrinks $v$ towards the origin.
- $\lambda < 0$: **reflection** through the origin. The direction is reversed, and the length scaled by $|\lambda|$.
- $\lambda = 0$: collapses $v$ to the zero vector $0 \in \R^n$.

**Example 1.8.** Multiplying $v$ by $2$, by $0.5$ and by $-1$:

$$v = \m{1 \\ 2} \quad 2v = \m{2 \\ 4} \quad 0.5v = \m{0.5 \\ 1} \quad {-v} = \m{-1 \\ -2}$$

[[scaling]]

## addition | What adding two vectors does
**Example 1.9.** Vector addition combines two displacements:

$$v = \m{3 \\ 1}, \qquad w = \m{1 \\ 2}, \qquad v + w = \m{4 \\ 3}$$

There are two equivalent ways to draw it:

- **Head to tail**: place the tail of $w$ at the head (tip) of $v$. The sum is the arrow from the origin to the new head of $w$.
- **Parallelogram rule**: draw the parallelogram spanned by $v$ and $w$. The sum is its main diagonal, starting from the origin.

[[addition]]

+++ Historical note: the parallelogram law
Long before abstract vector spaces, the parallelogram rule combined velocities and forces in mechanics. Early hints appear in the Greek treatise *Mechanica*. Simon Stevin (1586) and Isaac Newton (*Principia*, 1687, Corollary I to the Laws of Motion) established it as a fundamental principle of physics.
+++

# notes | 1.3 Bases

## standard-basis | The standard basis
A central idea of linear algebra: an entire vector space can be generated by a small, non-redundant set of building blocks called a **basis**. Informally, a basis is a minimal set of vectors that can rebuild every vector of the space through linear combinations.

**Definition 1.11 (Standard, or canonical, basis of $\R^n$).** Any vector $v$ can be decomposed as

$$v = v_1 \m{1 \\ 0 \\ \vdots \\ 0} + v_2 \m{0 \\ 1 \\ \vdots \\ 0} + \cdots + v_n \m{0 \\ 0 \\ \vdots \\ 1}$$

$$v = \sum_{i=1}^{n} v_i\, e^{(i)}$$

The set $\{e^{(1)}, e^{(2)}, \dots, e^{(n)}\}$ is the **standard basis** of $\R^n$.

A space does not have a unique basis: $\R^n$ has infinitely many. In $\R^2$, any pair of non-zero, non-parallel vectors is a basis.

!!! Example: rebuild a vector from the basis
$$v = \m{4 \\ -1 \\ 2}$$

Each entry says how much of its own axis to take:

$$v = 4\m{1 \\ 0 \\ 0} - 1\m{0 \\ 1 \\ 0} + 2\m{0 \\ 0 \\ 1}$$

$$= \m{4 \\ 0 \\ 0} + \m{0 \\ -1 \\ 0} + \m{0 \\ 0 \\ 2} = \m{4 \\ -1 \\ 2}$$

The three basis vectors, side by side, are the identity matrix.
!!!

## independence | Linear independence
**Definition 1.12.** The vectors $v^{(1)}, \dots, v^{(k)} \in \R^n$ are **linearly independent** if the only linear combination that gives the zero vector is the trivial one:

$$\sum_{i=1}^{k} \lambda_i v^{(i)} = 0 \;\implies\; \lambda_1 = \lambda_2 = \cdots = \lambda_k = 0$$

Equivalently, for every other choice of scalars (not all zero), $\sum_i \lambda_i v^{(i)} \neq 0$: no vector of the set can be written as a linear combination of the others.

!!! Example: two dependent vectors, two independent ones
**The question in plain words.** Mix the vectors, a bit of one and a bit of the other, and try to land exactly on zero. Taking none of each always works: $0 + 0 = 0$. That is the **trivial** combination, and it says nothing. Is there *another* way?

**First matrix.** Its columns are the two vectors:

$$A = \m{1 & 3 \\ 2 & 6}$$

Take 3 of the first column and $-1$ of the second:

$$3\m{1 \\ 2} - 1\m{3 \\ 6} = \m{3 - 3 \\ 6 - 6} = \m{0 \\ 0}$$

We reached zero with numbers that are not zero, so the columns are **dependent**. The second is only 3 times the first: it brings nothing new.

**Second matrix.**

$$B = \m{1 & 3 \\ 2 & 1}$$

Look for amounts $\lambda_1$ and $\lambda_2$ that give zero:

$$\lambda_1\m{1 \\ 2} + \lambda_2\m{3 \\ 1} = \m{0 \\ 0}$$

- The first row says $\lambda_1 + 3\lambda_2 = 0$, so $\lambda_1 = -3\lambda_2$.
- Put it in the second row, $2\lambda_1 + \lambda_2 = 0$: it becomes $-6\lambda_2 + \lambda_2 = -5\lambda_2 = 0$.
- So $\lambda_2 = 0$, and then $\lambda_1 = 0$.

Taking none of each is the only way, so the columns are **independent**.
!!!

!!! Example: one vector is a mix of the others
$$A = \m{1 & 0 & 1 \\ 0 & 1 & 1 \\ 1 & 1 & 2}$$

Look at the third column. It is the first plus the second:

$$\m{1 \\ 0 \\ 1} + \m{0 \\ 1 \\ 1} = \m{1 \\ 1 \\ 2}$$

Move it to the other side, and you have a mix that gives zero:

$$1\m{1 \\ 0 \\ 1} + 1\m{0 \\ 1 \\ 1} - 1\m{1 \\ 1 \\ 2} = \m{0 \\ 0 \\ 0}$$

The amounts are $1, 1, -1$, not all zero: the three columns are **dependent**. The two sentences of the definition say the same thing: *a mix gives zero* and *one of them is a mix of the others*.

Now drop the third column. Mixing the two that are left gives

$$\lambda_1\m{1 \\ 0 \\ 1} + \lambda_2\m{0 \\ 1 \\ 1} = \m{\lambda_1 \\ \lambda_2 \\ \lambda_1 + \lambda_2}$$

It is zero only when $\lambda_1 = 0$ and $\lambda_2 = 0$. These two are **independent**.
!!!

## basis | When a set of vectors is a basis
**Theorem 1.13.** The vectors $\{v^{(1)}, \dots, v^{(k)}\} \subset \R^n$ are a basis of $\R^n$ if and only if:

1. they are **linearly independent**;
2. they **span** $\R^n$: for every $v \in \R^n$ there are scalars $\lambda_1, \dots, \lambda_k$ such that $v = \sum_{i=1}^{k} \lambda_i v^{(i)}$.

In $\R^n$, every basis contains exactly $n$ vectors, and the coordinates $(\lambda_1, \dots, \lambda_n)$ of any vector with respect to a given basis are unique.

!!! Example: what "for every $v$ there are scalars" means
**Scalars** are ordinary numbers. Here they are the amounts of each vector in the mix. "They span $\R^2$" means: choose any target, and some amounts will reach it.

Take these two vectors, the columns of $B$:

$$v^{(1)} = \m{1 \\ 1} \quad v^{(2)} = \m{1 \\ -1} \quad B = \m{1 & 1 \\ 1 & -1}$$

**One target**, $v = \m{5 \\ 1}$. We need $\lambda_1 + \lambda_2 = 5$ and $\lambda_1 - \lambda_2 = 1$.

- Add the two lines: $2\lambda_1 = 6$, so $\lambda_1 = 3$.
- Then $\lambda_2 = 5 - 3 = 2$.

$$3\m{1 \\ 1} + 2\m{1 \\ -1} = \m{3 + 2 \\ 3 - 2} = \m{5 \\ 1}$$

**Another target**, $v = \m{0 \\ 4}$, needs other amounts, $\lambda_1 = 2$ and $\lambda_2 = -2$:

$$2\m{1 \\ 1} - 2\m{1 \\ -1} = \m{2 - 2 \\ 2 + 2} = \m{0 \\ 4}$$

**Every target.** For any $\m{a \\ b}$ the same steps give

$$\lambda_1 = \frac{a + b}{2} \qquad \lambda_2 = \frac{a - b}{2}$$

This recipe never fails. That is what "for every $v$" says: the target is free, and the amounts depend on it.

**Two vectors that do not span $\R^2$:** $\m{1 \\ 2}$ and $\m{2 \\ 4}$. Any mix of them is

$$\lambda_1\m{1 \\ 2} + \lambda_2\m{2 \\ 4} = \m{\lambda_1 + 2\lambda_2 \\ 2(\lambda_1 + 2\lambda_2)}$$

The second entry is always twice the first, so the target $\m{5 \\ 1}$ can never be reached.
!!!

# notes | 1.4 Vector size and direction

## size-direction | Two pieces of information in one vector
With high-dimensional vectors (such as embeddings with hundreds or thousands of entries), it helps to separate two things: the **magnitude** (how large the vector is) and the **direction** (where it points). Depending on the task, we care about both, or deliberately discard one.

> **What is an embedding? (Remark 1.14)** A dense numerical vector in $\R^n$ learned by a neural network to represent a complex, non-numerical object: a word, a sentence, an image, a user profile. In a good embedding space, objects with similar meaning point in similar directions and lie close together. Word embeddings come in detail in Handout 3 (chapter 5).

## norm | What a norm is
**Definition 1.15 (Norm).** A norm is a function $\norm{\cdot} : \R^n \to [0, +\infty)$ that gives every vector a non-negative length and satisfies three axioms, for all $v, w \in \R^n$ and $\lambda \in \R$:

- **Positive definiteness**: $\norm{v} \ge 0$, and $\norm{v} = 0$ if and only if $v = 0$. Lengths are never negative, and only the zero vector has length zero.
- **Absolute homogeneity**: $\norm{\lambda v} = |\lambda|\, \norm{v}$. Stretching a vector by $\lambda$ multiplies its length by $|\lambda|$; reversing it leaves the length unchanged.
- **Triangle inequality**: $\norm{v + w} \le \norm{v} + \norm{w}$. The direct path along $v + w$ is never longer than walking along $v$ and then along $w$.

[[triangle]]

!!! Example: the three axioms with numbers
Take the usual length $L^2$ and $v = \m{3 \\ -4}$:

$$\norm{v} = \sqrt{3^2 + (-4)^2} = \sqrt{9 + 16} = 5$$

**Positive.** 5 is not negative, even though one entry is.

**Homogeneous.** Multiply by $\lambda = -2$:

$$-2v = \m{-6 \\ 8} \qquad \norm{-2v} = \sqrt{36 + 64} = 10$$

That is $|{-2}| \times 5 = 10$: twice as long, and the minus sign only reverses the arrow.

**Triangle.** Add $w = \m{1 \\ 1}$, whose length is $\sqrt2 \approx 1.41$:

$$v + w = \m{4 \\ -3} \qquad \norm{v + w} = \sqrt{16 + 9} = 5$$

The direct path is 5. Walking $v$, then $w$, is $5 + 1.41 = 6.41$. Indeed $5 \le 6.41$.
!!!

## three-norms | The three norms: L1, L2, L∞
**Definition 1.16.** For any vector $v \in \R^n$:

**Absolute-value norm ($L^1$, or Manhattan)**

$$\norm{v}_1 = |v_1| + |v_2| + \cdots + |v_n|$$

It penalises small components linearly, unlike $L^2$, which squares small entries and makes them even smaller. This makes it central in sparse optimisation and Lasso regularisation (Handout 3, section 4.4).

!!! Example: the absolute-value norm on a small matrix
Each row of $X$ is one vector, one data point. We compute one norm per row.

$$X = \m{3 & -4 & 0 \\ 1 & 2 & -2}$$

The bars $|\;|$ mean "drop the minus sign": $|{-4}| = 4$. Then add.

**Row 1:**

$$|3| + |{-4}| + |0| = 3 + 4 + 0 = 7$$

**Row 2:**

$$|1| + |2| + |{-2}| = 1 + 2 + 2 = 5$$

Think of streets: 3 blocks one way and 4 blocks the other is 7 blocks of walking.

**"It penalises small components linearly".** Compare what one entry costs in $L^1$, and in $L^2$ where it is squared:

| Entry | Cost in $L^1$ | Cost in $L^2$, squared |
|---|---|---|
| $3$ | $3$ | $9$ |
| $1$ | $1$ | $1$ |
| $0.1$ | $0.1$ | $0.01$ |

For $L^2$ the small $0.1$ is almost free, so nothing pushes it down to zero. For $L^1$ it still costs $0.1$. That is why Lasso, which uses $L^1$, turns many small weights into exact zeros. A vector with many zeros is called **sparse**.
!!!

**Euclidean norm ($L^2$)**

$$\norm{v}_2 = \sqrt{v_1^2 + v_2^2 + \cdots + v_n^2}$$

The familiar straight-line distance from the origin to the point $v$. Its square $\norm{v}_2^2$ is the foundation of the Mean Squared Error (MSE) and of Ridge regularisation.

!!! Example: the Euclidean norm on the same matrix
$$X = \m{3 & -4 & 0 \\ 1 & 2 & -2}$$

Square each entry, add, take the square root.

**Row 1:**

$$\sqrt{3^2 + (-4)^2 + 0^2} = \sqrt{9 + 16 + 0} = \sqrt{25} = 5$$

**Row 2:**

$$\sqrt{1^2 + 2^2 + (-2)^2} = \sqrt{1 + 4 + 4} = \sqrt9 = 3$$

The square removes the minus sign: $(-4)^2 = 16$.
!!!

**Maximum norm ($L^\infty$, or Chebyshev)**

$$\norm{v}_\infty = \max\left(|v_1|, |v_2|, \dots, |v_n|\right)$$

It ignores every component except the largest in absolute value: it measures the worst case (the peak).

!!! Example: the maximum norm on the same matrix
$$X = \m{3 & -4 & 0 \\ 1 & 2 & -2}$$

Drop the minus signs, then keep only the biggest number. Nothing is added.

**Row 1:**

$$\max(|3|, |{-4}|, |0|) = \max(3, 4, 0) = 4$$

**Row 2:**

$$\max(|1|, |2|, |{-2}|) = \max(1, 2, 2) = 2$$

In row 1 the winner is $-4$: its size counts, not its sign.

**"It ignores every component except the largest".** Change the $3$ of row 1 into a $1$, so that the row is $[1, -4, 0]$. The maximum norm is still 4, while the absolute-value norm drops from 7 to 5.

**"The worst case".** Suppose row 1 is the error of a model on three houses. The maximum norm answers one question: how wrong were we on the worst one? By 4.

**All three together:**

| | $L^1$: add | $L^2$: square, add, root | $L^\infty$: biggest |
|---|---|---|---|
| Row 1 | $7$ | $5$ | $4$ |
| Row 2 | $5$ | $3$ | $2$ |
!!!

[[norms]]

## norm-order | How the three norms compare
**Remark 1.17.** For every vector $v \in \R^n$:

$$\norm{v}_\infty \le \norm{v}_2 \le \norm{v}_1$$

and, in the other direction, with the dimension $n$:

$$\norm{v}_2 \le \sqrt{n}\, \norm{v}_\infty \qquad \norm{v}_1 \le \sqrt{n}\, \norm{v}_2 \le n\, \norm{v}_\infty$$

**Quick intuition.** Each entry satisfies $|v_i| \le \norm{v}_\infty$. Summing $n$ squares gives $\norm{v}_2^2 = \sum v_i^2 \le n \norm{v}_\infty^2$, so $\norm{v}_2 \le \sqrt{n}\, \norm{v}_\infty$. In the same way, $\norm{v}_1 = \sum |v_i| \le n \norm{v}_\infty$. And $\norm{v}_2 \le \norm{v}_1$ follows by squaring both sides: $\sum v_i^2 \le \left(\sum |v_i|\right)^2$.

+++ Historical note: Euclid, Manhattan, and Chebyshev
The three norms belong to the family of $L^p$ norms introduced by Hermann Minkowski (1896). $L^2$ extends the geometry of Euclid's *Elements* (c. 300 BCE). $L^1$ is nicknamed the Manhattan or taxicab distance, because it measures how far a cab must drive along a rectangular city grid. $L^\infty$ is named after Pafnuty Chebyshev (1854), who used maximum-error approximation to design mechanical linkages for steam engines.
+++

!!! Example: the order, with numbers
Take $v = \m{3 \\ -4 \\ 0}$, so $n = 3$. Its norms are $\norm{v}_\infty = 4$, $\norm{v}_2 = 5$ and $\norm{v}_1 = 7$.

**The order:** $4 \le 5 \le 7$.

**The other direction**, with $\sqrt3 \approx 1.73$:

- $5 \le \sqrt3 \times 4 \approx 6.93$
- $7 \le \sqrt3 \times 5 \approx 8.66$
- $8.66 \le 3 \times 4 = 12$

So the three norms can differ, but never by more than these factors.
!!!

## unit | Unit vectors and normalisation
To isolate the direction of a vector and discard its magnitude, we rescale it to have length 1.

**Definition 1.19.** Given a non-zero vector $v \in \R^n$ and a chosen norm, its **unit vector** is

$$\hat{v} = \frac{1}{\norm{v}}\, v$$

Dividing a vector by its norm is called **normalisation**. By absolute homogeneity its length is indeed 1:

$$\norm{\hat{v}} = \frac{1}{\norm{v}}\, \norm{v} = 1$$

So $\hat{v}$ points in exactly the same direction as $v$, and every non-zero vector factorises uniquely:

$$v = \underbrace{\norm{v}}_{\text{magnitude}} \cdot \underbrace{\hat{v}}_{\text{direction}}$$

!!! Example: normalise one vector
$$v = \m{3 \\ -4 \\ 0}$$

**1. Its length** (Euclidean norm):

$$\norm{v}_2 = \sqrt{9 + 16 + 0} = 5$$

**2. Divide every entry by 5:**

$$\hat v = \frac15 \m{3 \\ -4 \\ 0} = \m{3/5 \\ -4/5 \\ 0} = \m{0.6 \\ -0.8 \\ 0}$$

**3. Check that the new length is 1:**

$$\sqrt{0.6^2 + 0.8^2} = \sqrt{0.36 + 0.64} = 1$$

**4. Go back:** length times direction gives $v$ again.

$$5 \m{0.6 \\ -0.8 \\ 0} = \m{3 \\ -4 \\ 0}$$
!!!

!!! Example: normalise a matrix, row by row
Each row is one data point, so each row has its own length.

$$X = \m{3 & -4 & 0 \\ 1 & 2 & -2}$$

**1. One length per row:**

$$\norm{\text{row 1}}_2 = \sqrt{9 + 16 + 0} = 5$$

$$\norm{\text{row 2}}_2 = \sqrt{1 + 4 + 4} = 3$$

**2. Divide row 1 by 5 and row 2 by 3:**

$$\hat X = \m{3/5 & -4/5 & 0 \\ 1/3 & 2/3 & -2/3}$$

$$\hat X \approx \m{0.6 & -0.8 & 0 \\ 0.33 & 0.67 & -0.67}$$

**3. Check row 2:**

$$\sqrt{\tfrac19 + \tfrac49 + \tfrac49} = \sqrt{\tfrac99} = 1$$

Both rows now have length 1. Only their directions are left to compare.

**The norm you choose changes the result.** Row 1, $[3, -4, 0]$:

| Norm | Divide by | Result |
|---|---|---|
| $L^1$ | $7$ | $[3/7, -4/7, 0]$ |
| $L^2$ | $5$ | $[3/5, -4/5, 0]$ |
| $L^\infty$ | $4$ | $[3/4, -1, 0]$ |

In NumPy, for the whole matrix at once:

```
lengths = np.sqrt(np.sum(X ** 2, axis=1, keepdims=True))   # [[5.], [3.]]
X_unit = X / lengths
```
!!!

## when-direction | When direction matters, when magnitude matters
**Example 1.20 (Direction: text).** Documents are often encoded as vectors of word frequencies or semantic embeddings. The norm reflects the *length* of the document, the direction its *topic*. A 200-word summary and a 5,000-word article on the same subject have very different norms, but nearly the same unit vector. To compare meaning, normalise and look at direction alone.

**Example 1.21 (Magnitude: customers).** Each customer is a vector of monthly spending on groceries, dining and electronics. Customer A spends $[50, 30, 20]$ euros, customer B $[500, 300, 200]$. Same direction, same proportions (50 %, 30 %, 20 %), identical unit vectors. Yet B's norm is ten times larger: to find high-value clients, magnitude is essential and cannot be discarded.

!!! Example: the two customers as a matrix
One row per customer: groceries, dining, electronics.

$$X = \m{50 & 30 & 20 \\ 500 & 300 & 200}$$

**Magnitude**, with $L^1$, is the total spent: $50 + 30 + 20 = 100$ euros for A, and $500 + 300 + 200 = 1000$ euros for B. B is ten times larger.

**Direction:** divide each row by its own total.

$$\hat X = \m{0.5 & 0.3 & 0.2 \\ 0.5 & 0.3 & 0.2}$$

The rows are now identical: same habits, 50 %, 30 % and 20 %. Normalising kept the habits and erased who spends more.
!!!

# notes | 1.6 Solved exercises

## s1 | Solved 1 · A linear combination
Given $v$ and $w$ in $\R^3$, compute $u = 2v - 3w$:

$$v = \m{1 \\ -2 \\ 3}, \qquad w = \m{-2 \\ 1 \\ 4}$$

+++ Solution, try first
Scalar multiplication first, entry by entry:

$$2v = \m{2 \\ -4 \\ 6}, \qquad 3w = \m{-6 \\ 3 \\ 12}$$

Then subtract:

$$u = 2v - 3w = \m{2 - (-6) \\ -4 - 3 \\ 6 - 12} = \m{8 \\ -7 \\ -6}$$
+++

## s2 | Solved 2 · Independent or not?
Are these vectors linearly independent, and do they form a basis of $\R^2$?

$$v^{(1)} = \m{2 \\ -1}, \qquad v^{(2)} = \m{-6 \\ 3}$$

+++ Solution, try first
Set $\lambda_1 v^{(1)} + \lambda_2 v^{(2)} = 0$:

$$\begin{cases} 2\lambda_1 - 6\lambda_2 = 0 \\ -\lambda_1 + 3\lambda_2 = 0 \end{cases}$$

The first equation is $-2$ times the second, so both say $\lambda_1 = 3\lambda_2$. With $\lambda_2 = 1$ we get the non-trivial solution $\lambda_1 = 3$:

$$3 \m{2 \\ -1} + 1 \m{-6 \\ 3} = \m{0 \\ 0}$$

Non-zero scalars give zero, so the vectors are **linearly dependent**: $v^{(2)} = -3v^{(1)}$ lies on the same line. A basis needs independent vectors, so this is **not a basis** of $\R^2$.
+++

## s3 | Solved 3 · Three norms of one vector
Compute $\norm{v}_1$, $\norm{v}_2$ and $\norm{v}_\infty$ for

$$v = \m{2 \\ -3 \\ 6}$$

+++ Solution, try first
$$\begin{aligned} \norm{v}_1 &= |2| + |{-3}| + |6| = 11 \\[4pt] \norm{v}_2 &= \sqrt{4 + 9 + 36} = \sqrt{49} = 7 \\[4pt] \norm{v}_\infty &= \max\{2, 3, 6\} = 6 \end{aligned}$$
+++

## s4 | Solved 4 · Normalising under each norm
Compute the unit vector of $v$ under $L^1$, $L^2$ and $L^\infty$, and verify each has unit length under its own norm.

$$v = \m{4 \\ -4 \\ 2}$$

+++ Solution, try first
**$L^1$**: $\norm{v}_1 = 4 + 4 + 2 = 10$.

$$\hat{v}_1 = \frac{1}{10} \m{4 \\ -4 \\ 2} = \m{2/5 \\ -2/5 \\ 1/5}, \qquad \tfrac25 + \tfrac25 + \tfrac15 = 1$$

**$L^2$**: $\norm{v}_2 = \sqrt{16 + 16 + 4} = 6$.

$$\hat{v}_2 = \frac{1}{6} \m{4 \\ -4 \\ 2} = \m{2/3 \\ -2/3 \\ 1/3}, \qquad \sqrt{\tfrac49 + \tfrac49 + \tfrac19} = 1$$

**$L^\infty$**: $\norm{v}_\infty = \max\{4, 4, 2\} = 4$.

$$\hat{v}_\infty = \frac{1}{4} \m{4 \\ -4 \\ 2} = \m{1 \\ -1 \\ 1/2}, \qquad \max\left\{1, 1, \tfrac12\right\} = 1$$
+++

# ideas | The 5 ideas

## k-vector | A vector is one thing, described by numbers
Take anything you want a computer to work with: an apartment, a customer, a word. Describe it with a list of numbers, always in the same order. That list is a vector.

The same list is also a place on a map. With two numbers you can draw it on paper, as an arrow from the origin. With 1,000 numbers you cannot draw it, but everything you know from the drawing still works. That is the trick of the whole course: **think in two dimensions, compute in a thousand**.

An LLM does exactly this with words. Each word becomes a long vector, and words with similar meanings end up pointing in similar directions.

→ vector | What a vector is

## k-combine | You can only do two things: stretch and add
Multiply a vector by a number and it gets longer, shorter, or flips around. Add two vectors and you walk along the first, then along the second.

Everything else in linear algebra is built from these two moves. A mix such as $2v - 3w$ is called a **linear combination**: some of this, some of that.

→ operations | Two operations: stretch and add

## k-basis | A basis is a set of ingredients with no duplicates
If you can reach every point of a space by mixing a few vectors, and none of them is useless, those vectors are a **basis**. In a plane you need exactly two, and they must not lie on the same line. In $\R^n$ you need exactly $n$.

"Useless" has a precise meaning: a vector you could already build from the others. When there is none, the vectors are **linearly independent**.

→ basis | When a set of vectors is a basis

## k-norms | Three ways to say how long a vector is
Imagine walking from home to a friend, 3 blocks east and 4 blocks north.

- **$L^1$**: you follow the streets. $3 + 4 = 7$.
- **$L^2$**: you fly in a straight line. $\sqrt{9 + 16} = 5$.
- **$L^\infty$**: you only care about the longest stretch. $4$.

Always in this order: $L^\infty \le L^2 \le L^1$. When nobody says which norm, they mean $L^2$.

→ three-norms | The three norms

## k-unit | Divide by the length, and only the direction is left
Every vector is a length times a direction. Divide a vector by its own norm and its length becomes 1: what remains is pure direction, the **unit vector** $\hat v$.

Do it when size is a distraction: a short and a long text on the same topic should count as similar. Do not do it when size is the message: a customer who spends ten times more is not the same customer.

→ unit | Unit vectors and normalisation

# code | 1.5 Vectors in NumPy

## c-vectorise | No loops: vectorisation and broadcasting
NumPy already has functions for all of this, but writing them yourself builds fluency. One rule: **no Python `for` or `while` loops**. Loops are slow, and they hide the linear algebra. Use **vectorisation**: apply the operation to the whole array at once.

**What is broadcasting? (Remark 1.22)** The set of rules that lets NumPy do element-by-element arithmetic on arrays of *different shapes*. It compares the shapes from right to left, and "stretches" any dimension of size 1 (or a scalar) to match the other array.

It is a core skill for **both the project and the final exam**, and comes back in all three handouts:

- **1D (scalar with vector)**: normalise with `v / l2`, or shift every entry by the mean with `v - np.mean(v)`.
- **2D (vector with matrix)**: subtract column means in PCA (`X - mu`, chapter 5), divide each row by its norm in vector search (`X / row_norms`, chapter 3), add a bias in a neural network (`X @ W + b`, Handout 2), stabilise Softmax in attention (`scores - row_max`, Handout 3).

## c-norms | Worked example: the three norms
```
import numpy as np

def vector_norms(v):
    """Return the L1, L2, and L_inf norms of a 1D NumPy array v."""
    l1 = np.sum(np.abs(v))
    l2 = np.sqrt(np.sum(v ** 2))
    l_inf = np.max(np.abs(v))
    return l1, l2, l_inf

v = np.array([2.0, -3.0, 6.0])
l1, l2, l_inf = vector_norms(v)
print(l1, l2, l_inf)          # 11.0 7.0 6.0

# 1D broadcasting: divide every entry of v by the scalar l2
v_unit = v / l2               # [0.2857, -0.4286, 0.8571]
v_shifted = v - np.mean(v)    # subtract the mean from every entry
```

Line by line:

- `np.abs(v)` and `v ** 2` apply the absolute value and the square to every element at once.
- `np.sum(...)` and `np.max(...)` reduce the array to a single number.
- `v / l2` and `v - np.mean(v)` are 1D broadcasting: the single scalar is stretched to the length of `v`.

## c-lab | Lab tasks
These are the handout's tasks, for the group project and the exam. Task 3 is the worked example above.

1. Return the sum $v + w$ of two vectors.
2. Return $\lambda v$ for a vector and a scalar.
3. Return the three norms.
4. Return the Euclidean unit vector $\hat v = v / \norm{v}_2$ of a non-zero vector.

+++ One way to write them, try first
```
def add(v, w):
    return v + w

def scale(v, lam):
    return lam * v

def unit(v):
    l2 = np.sqrt(np.sum(v ** 2))
    if l2 == 0:
        raise ValueError("the zero vector has no direction")
    return v / l2
```
+++

# practice

## p1 | A linear combination in three dimensions
Compute $u = 3v^{(1)} - 2v^{(2)} + v^{(3)}$ for

$$v^{(1)} = \m{2 \\ 0 \\ -1} \quad v^{(2)} = \m{-1 \\ 3 \\ 1} \quad v^{(3)} = \m{0 \\ -2 \\ 4}$$

??? What is $u$?
$$u = \m{6 \\ 0 \\ -3} - \m{-2 \\ 6 \\ 2} + \m{0 \\ -2 \\ 4} = \m{8 \\ -8 \\ -1}$$

## p2 | Two vectors in the plane
$$v^{(1)} = \m{3 \\ 1}, \qquad v^{(2)} = \m{1 \\ 2}$$

??? Are they linearly independent, and a basis of $\R^2$?
Set $\lambda_1 v^{(1)} + \lambda_2 v^{(2)} = 0$:

$$\begin{cases} 3\lambda_1 + \lambda_2 = 0 \\ \lambda_1 + 2\lambda_2 = 0 \end{cases}$$

The first gives $\lambda_2 = -3\lambda_1$. In the second: $\lambda_1 - 6\lambda_1 = -5\lambda_1 = 0$, so $\lambda_1 = 0$ and $\lambda_2 = 0$. Only the trivial solution: **independent**. Two independent vectors in $\R^2$ are a **basis**.

## p3 | Three vectors in space
$$v^{(1)} = \m{1 \\ 1 \\ 0} \quad v^{(2)} = \m{0 \\ 1 \\ 2} \quad v^{(3)} = \m{2 \\ 3 \\ 2}$$

??? Are they linearly independent, and a basis of $\R^3$?
Look for a combination: the first entry of $v^{(3)}$ asks for $2v^{(1)}$, the last asks for $1v^{(2)}$. Check:

$$2 \m{1 \\ 1 \\ 0} + \m{0 \\ 1 \\ 2} = \m{2 \\ 3 \\ 2} = v^{(3)}$$

So $2v^{(1)} + v^{(2)} - v^{(3)} = 0$ with non-zero scalars: **dependent**, and **not a basis**. The three vectors lie in one plane.

## p4 | The three norms, in order
$$v = \m{1 \\ -2 \\ 2 \\ -4} \in \R^4$$

??? Compute $\norm{v}_1$, $\norm{v}_2$, $\norm{v}_\infty$ and verify their order.
$$\begin{aligned} \norm{v}_1 &= 1 + 2 + 2 + 4 = 9 \\ \norm{v}_2 &= \sqrt{1 + 4 + 4 + 16} = \sqrt{25} = 5 \\ \norm{v}_\infty &= 4 \end{aligned}$$

$4 \le 5 \le 9$, so $\norm{v}_\infty \le \norm{v}_2 \le \norm{v}_1$ holds.

## p5 | Unit under one norm only
$$v = \m{-3 \\ 4 \\ 0}$$

??? Find the $L^2$ unit vector $\hat v_2$, then its $L^1$ and $L^\infty$ norms.
$\norm{v}_2 = \sqrt{9 + 16} = 5$, so

$$\hat v_2 = \m{-3/5 \\ 4/5 \\ 0}$$

$$\norm{\hat v_2}_1 = \tfrac35 + \tfrac45 = \tfrac75 \qquad \norm{\hat v_2}_\infty = \tfrac45$$

Neither is 1: normalising under one norm does **not** give unit length under another.

## p6 | The triangle inequality
$$v = \m{3 \\ 0}, \qquad w = \m{0 \\ 4}$$

??? Verify that $\norm{v + w}_2 \le \norm{v}_2 + \norm{w}_2$.
$v + w = \m{3 \\ 4}$, so $\norm{v + w}_2 = \sqrt{9 + 16} = 5$, and $\norm{v}_2 + \norm{w}_2 = 3 + 4 = 7$. Indeed $5 \le 7$.

??? When does equality hold?
When the two vectors point in the **same direction**: one is a non-negative multiple of the other ($w = \lambda v$ with $\lambda \ge 0$, or one of them is zero). Then walking along $v$ and then $w$ is already a straight line.

## p7 | Combine, measure, normalise
$$v = \m{2 \\ -1 \\ 1}, \qquad w = \m{-1 \\ 2 \\ 1}$$

??? (a) Compute $u = 2v + w$.
$$u = \m{4 \\ -2 \\ 2} + \m{-1 \\ 2 \\ 1} = \m{3 \\ 0 \\ 3}$$

??? (b) Its three norms?
$$\norm{u}_1 = 6 \qquad \norm{u}_2 = \sqrt{18} = 3\sqrt2 \approx 4.24 \qquad \norm{u}_\infty = 3$$

??? (c) Its Euclidean unit vector?
$$\hat u_2 = \frac{1}{3\sqrt2} \m{3 \\ 0 \\ 3} = \frac{1}{\sqrt2} \m{1 \\ 0 \\ 1} \approx \m{0.707 \\ 0 \\ 0.707}$$

## p8 | Does normalising break a basis?
Let $B = \{v^{(1)}, v^{(2)}\}$ with

$$v^{(1)} = \m{4 \\ 3}, \qquad v^{(2)} = \m{0 \\ 5}$$

??? (a) Prove that $B$ is a basis of $\R^2$.
From $\lambda_1 v^{(1)} + \lambda_2 v^{(2)} = 0$: the first row gives $4\lambda_1 = 0$, so $\lambda_1 = 0$. The second becomes $5\lambda_2 = 0$, so $\lambda_2 = 0$. Two independent vectors in $\R^2$: a basis.

??? (b) Normalise both with $L^2$.
Both have norm 5 ($\sqrt{16 + 9}$ and $\sqrt{25}$):

$$\hat v^{(1)} = \m{4/5 \\ 3/5}, \qquad \hat v^{(2)} = \m{0 \\ 1}$$

??? (c) Is the normalised set still a basis?
**Yes.** Normalising multiplies each vector by a non-zero number: it changes its length, not its line. The two directions are still not parallel, so the vectors stay independent.

# recap
- A vector is an ordered list of numbers: a data point, and an arrow from the origin.
- Two operations, both entry by entry: $\lambda v$ stretches, $v + w$ goes head to tail. Together they make linear combinations.
- Independent: only the all-zero combination gives zero. A basis of $\R^n$ is $n$ independent vectors.
- $\norm{v}_1$ adds the absolute values, $\norm{v}_2$ is the straight-line length, $\norm{v}_\infty$ the largest entry. Always $\norm{v}_\infty \le \norm{v}_2 \le \norm{v}_1$.
- $\hat v = v / \norm{v}$ has length 1 and keeps only the direction. Keep the magnitude when it carries meaning.
- In NumPy: no loops. Broadcasting stretches a scalar or a row to fit.
