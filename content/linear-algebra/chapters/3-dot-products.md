n: 3
short: Dot products
title: Dot products and cosine similarity
src: Handout 1, chapter 3 · pages 22 to 31 · files L2 and L3
lede: How do we compare two vectors and measure the angle between them? One small operation, the dot product, answers it. It runs vector search, recommendations, and the attention inside every LLM.

# notes | 3. The dot product

## dot | The dot product
**Definition 3.1 (Euclidean dot product).** Given two vectors $v, w \in \R^n$, their dot product (or inner product) is the real number

$$v \cdot w = v^T w = \sum_{i=1}^{n} v_i w_i = v_1 w_1 + v_2 w_2 + \cdots + v_n w_n$$

**Proposition 3.2.** For all $u, v, w \in \R^n$ and every scalar $\lambda$:

- **Symmetry**: $v \cdot w = w \cdot v$.
- **Bilinearity**: $(\lambda v + w) \cdot u = \lambda (v \cdot u) + (w \cdot u)$, and the same in the second argument.
- **Link with the norm**: $v \cdot v = \norm{v}_2^2 \ge 0$, that is $\norm{v}_2 = \sqrt{v \cdot v}$.

The third property ties the dot product directly to the Euclidean norm of chapter 1.

+++ Historical note: the origin of the dot product
The notation $v \cdot w$ was introduced in the 1880s by Josiah Willard Gibbs and Oliver Heaviside, who distilled Hamilton's quaternion algebra into the practical vector calculus still used in physics, engineering and machine learning.
+++

!!! Example: a dot product, pair by pair
$$v = \m{1 \\ -2 \\ 3} \qquad w = \m{4 \\ 0 \\ 2}$$

As a row times a column:

$$v^Tw = \m{1 & -2 & 3}\m{4 \\ 0 \\ 2}$$

$$= (1)(4) + (-2)(0) + (3)(2) = 4 + 0 + 6 = 10$$

Two vectors went in, **one number** came out. And a vector with itself gives its squared length:

$$v \cdot v = 1 + 4 + 9 = 14 \implies \norm{v}_2 = \sqrt{14}$$
!!!

## projection | What it measures: a projection
The norm captures length. The dot product captures **projection and angle**. The dot product of $w$ with the unit vector $\hat v = v / \norm{v}_2$ is the signed length of the shadow of $w$ on the direction of $v$:

$$\text{proj}_{\hat v}(w) = \norm{w}_2 \cos\theta = w \cdot \hat v = w \cdot \frac{v}{\norm{v}_2}$$

[[projection]]

It generalises reading ordinary coordinates: projecting $w$ on the axes gives $w_x = w \cdot e^{(1)}$ and $w_y = w \cdot e^{(2)}$. A dot product with $\hat v$ projects $w$ on a new, tilted axis.

!!! Example: the length of a shadow
Project $w$ on the direction of $v$:

$$v = \m{3 \\ 4} \qquad w = \m{5 \\ 0}$$

**1. Normalise $v$.** Its length is $\sqrt{9 + 16} = 5$, so $\hat v = \m{0.6 \\ 0.8}$.

**2. Dot product:**

$$w \cdot \hat v = (5)(0.6) + (0)(0.8) = 3$$

The arrow $w$ has length 5, and its shadow on the line of $v$ has length 3. The shadow itself is the vector

$$3\,\hat v = \m{1.8 \\ 2.4}$$
!!!

## cosine | Angle and cosine similarity
**Definition 3.4.** Given two non-zero vectors, their **cosine similarity** is

$$\cos(\theta) = \frac{v \cdot w}{\norm{v}_2\, \norm{w}_2}$$

and the **angle** $\theta \in [0, \pi]$ between them is

$$\theta = \arccos\left( \frac{v \cdot w}{\norm{v}_2\, \norm{w}_2} \right)$$

Equivalently, the fundamental identity of the dot product:

$$v \cdot w = \underbrace{\norm{v}_2\, \norm{w}_2}_{\text{magnitudes}} \; \underbrace{\cos(\theta)}_{\text{direction}}$$

The formula separates magnitude from direction: $\cos(\theta) \in [-1, 1]$ depends only on the angle. If both vectors are normalised, the dot product **is** the cosine similarity: $v \cdot w = \cos(\theta)$.

+++ Historical note: the Cauchy-Schwarz inequality
Why is the fraction always between $-1$ and $1$, so that $\arccos$ makes sense? Because of the **Cauchy-Schwarz inequality**, $|v \cdot w| \le \norm{v}_2 \norm{w}_2$, proved for finite sums by Augustin-Louis Cauchy in 1821 and extended to integrals by Hermann Amandus Schwarz in 1885 (and earlier by Viktor Bunyakovsky in 1859).
+++

!!! Example: a cosine, step by step
$$v = \m{1 \\ 2 \\ 2} \qquad w = \m{2 \\ 1 \\ 2}$$

**1. Dot product:** $(1)(2) + (2)(1) + (2)(2) = 8$.

**2. The two lengths:** $\sqrt{1 + 4 + 4} = 3$ and $\sqrt{4 + 1 + 4} = 3$.

**3. Divide:**

$$\cos(\theta) = \frac{8}{3 \times 3} = \frac89 \approx 0.89$$

**4. The angle:** $\theta = \arccos(0.89) \approx 27°$. The two vectors point almost the same way.
!!!

## cosine-text | Reading the cosine on texts
**Example 3.6.** When two documents are embedding vectors, their lengths encode the size of the document and their directions its meaning. $\cos(\theta)$ compares the angle and ignores the norms:

| Value | Meaning |
|---|---|
| $\cos\theta \approx 1$ | nearly identical topics |
| $\cos\theta \approx 0$ | unrelated topics |
| $\cos\theta \approx -1$ | opposite directions |

[[cosines]]

!!! Example: three short texts as a matrix
Count three words, *goal*, *match* and *flour*, in three texts. One row per text:

$$X = \m{2 & 1 & 0 \\ 4 & 2 & 0 \\ 0 & 0 & 3}$$

**Text 1 and text 2**, both about football. The dot product is $8 + 2 + 0 = 10$, the lengths are $\sqrt5$ and $\sqrt{20}$:

$$\cos\theta = \frac{10}{\sqrt5\,\sqrt{20}} = \frac{10}{\sqrt{100}} = 1$$

Same topic, although text 2 is twice as long.

**Text 1 and text 3**, football and a recipe. The dot product is $0 + 0 + 0 = 0$, so $\cos\theta = 0$: unrelated.
!!!

# notes | 3.1 Orthogonality

## orthogonal | Orthogonal vectors
**Definition 3.7.** Two vectors are **orthogonal**, written $v \perp w$, if their dot product is zero:

$$v \cdot w = 0$$

For non-zero vectors this means $\cos(\theta) = 0$, so $\theta = \frac{\pi}{2}$ ($90°$). They are perpendicular: the projection of one on the other has length zero.

!!! Example: are they perpendicular?
$$v = \m{2 \\ -1 \\ 3} \qquad w = \m{1 \\ 5 \\ 1}$$

$$v \cdot w = (2)(1) + (-1)(5) + (3)(1) = 2 - 5 + 3 = 0$$

The dot product is zero, so $v \perp w$.
!!!

## why-orthogonal | Why Q is called an orthogonal matrix
**Remark 3.8.** Write $Q$ by its columns, $Q = \left[ c^{(1)} \; c^{(2)} \cdots c^{(n)} \right]$. Then entry $(i, j)$ of $Q^T Q$ is exactly the dot product $c^{(i)} \cdot c^{(j)}$. So $Q^T Q = I_n$ says two things at once:

- for $i \neq j$: $c^{(i)} \cdot c^{(j)} = 0$, the columns are pairwise **perpendicular**;
- for $i = j$: $\norm{c^{(i)}}_2^2 = 1$, each column has **unit length**.

The columns of an orthogonal matrix form an **orthonormal basis** of $\R^n$. And orthogonal matrices preserve dot products, therefore all lengths and angles:

$$(Qv) \cdot (Qw) = v^T Q^T Q w = v^T I_n w = v \cdot w$$

!!! Example: look at the columns
$$Q = \frac15 \m{3 & -4 \\ 4 & 3} = \m{0.6 & -0.8 \\ 0.8 & 0.6}$$

**The columns are perpendicular:** $(0.6)(-0.8) + (0.8)(0.6) = 0$.

**Each has length 1:** $\sqrt{0.36 + 0.64} = 1$, for both.

**It keeps lengths.** Take $v = \m{1 \\ 2}$, of length $\sqrt5$:

$$Qv = \frac15 \m{3 - 8 \\ 4 + 6} = \frac15 \m{-5 \\ 10} = \m{-1 \\ 2}$$

The length of $Qv$ is $\sqrt{1 + 4} = \sqrt5$: the same.
!!!

# notes | 3.2 The Gram matrix

## gram | All the dot products of a dataset at once
Organise a whole dataset into a matrix $X \in \M{n}{m}$:

- each **row** $x^{(i)}$ is one data point (an observation);
- each **column** is one feature (measured on every observation).

**Definition 3.9 (Gram matrix).** The Gram matrix of $X$ is the $n \times n$ matrix

$$G_X = X X^T$$

Rows of $X$ meet columns of $X^T$, which are the same data points written vertically. So one multiplication computes every pairwise dot product:

$$(G_X)_{ij} = x^{(i)} \cdot x^{(j)}$$

$G_X$ is always **symmetric**, and its diagonal holds the squared lengths of the data points: $(G_X)_{ii} = \norm{x^{(i)}}_2^2$.

> **$XX^T$ or $X^TX$? (Remark 3.10)** When data points are **rows** (NumPy, pandas), the dot products between data points are $XX^T$. When they are **columns** (many algebra texts), it is $X^TX$. Always check the dimensions: the result must be $n \times n$.

+++ Historical note: Jørgen Pedersen Gram
Named after the Danish actuary and mathematician Jørgen Pedersen Gram (1850-1916), who introduced it in 1883 while studying least-squares approximation. He is the same Gram as in Gram-Schmidt.
+++

## gram-example | Three students, three exams
**Example 3.12.** Scores from 0 to 5:

| | Algebra | Calculus | Programming |
|---|---|---|---|
| Student 1 | 2 | 1 | 0 |
| Student 2 | 4 | 2 | 0 |
| Student 3 | 0 | 0 | 5 |

Each row is a student (a data point), each column an exam (a feature). Student 2 has the same profile as student 1 with double the grades. Student 3 only scored in Programming.

$$G_X = XX^T = \m{2 & 1 & 0 \\ 4 & 2 & 0 \\ 0 & 0 & 5} \m{2 & 4 & 0 \\ 1 & 2 & 0 \\ 0 & 0 & 5} = \m{5 & 10 & 0 \\ 10 & 20 & 0 \\ 0 & 0 & 25}$$

Read it:

- **Diagonal** (5, 20, 25): the squared norms, $2^2 + 1^2 = 5$, $4^2 + 2^2 = 20$, $5^2 = 25$.
- **Students 1 and 2** ($10$): a high positive dot product, they are aligned on the same subjects.
- **Student 3 with the others** ($0$): orthogonal, the exam profiles have no overlap.

# notes | 3.3 Vector search

## search | Ranking a whole catalogue in one product
Dot products and cosine similarity power vector search engines, recommendations, and retrieval-augmented AI.

**Example 3.13.** A streaming platform stores every film as a row of a catalogue matrix $X \in \M{n}{m}$. Let $v \in \R^m$ be the user's favourite film, the **query**. One matrix-vector product scores the whole catalogue:

$$s = Xv = \m{x^{(1)} \cdot v \\ x^{(2)} \cdot v \\ \vdots \\ x^{(n)} \cdot v} \in \R^n$$

Sort $s$ from highest to lowest, and you have the ranking. If you first normalise every row of $X$ and the query to unit $L^2$ norm, then $s = \hat X \hat v$ gives the exact cosine similarity with the entire catalogue, in one vectorised operation.

!!! Example: rank three films
Each film is a row: how much action, how much romance. The query $v$ is the user's taste.

$$X = \m{5 & 1 \\ 1 & 4 \\ 3 & 3} \qquad v = \m{4 \\ 1}$$

$$s = Xv = \m{(5)(4) + (1)(1) \\ (1)(4) + (4)(1) \\ (3)(4) + (3)(1)} = \m{21 \\ 8 \\ 15}$$

Film 1 comes first (21), then film 3 (15), then film 2 (8). One product scored the whole catalogue.
!!!

# notes | 3.5 Solved exercises

## s1 | Solved 1 · A cosine
Compute $v \cdot w$, both norms, and $\cos(\theta)$ for

$$v = \m{4 \\ -3}, \qquad w = \m{2 \\ 1}$$

+++ Solution, try first
$$\begin{aligned} v \cdot w &= (4)(2) + (-3)(1) = 5 \\ \norm{v}_2 &= \sqrt{16 + 9} = 5 \\ \norm{w}_2 &= \sqrt{4 + 1} = \sqrt5 \end{aligned}$$

$$\cos(\theta) = \frac{5}{5\sqrt5} = \frac{1}{\sqrt5} = \frac{\sqrt5}{5}$$
+++

## s2 | Solved 2 · Make them orthogonal
Find $k$ such that $v \perp w$:

$$v = \m{3 \\ k \\ -2}, \qquad w = \m{2 \\ -3 \\ 6}$$

+++ Solution, try first
$$v \cdot w = 6 - 3k - 12 = 0 \;\implies\; -3k = 6 \;\implies\; k = -2$$

Check: $(3)(2) + (-2)(-3) + (-2)(6) = 6 + 6 - 12 = 0$.
+++

## s3 | Solved 3 · A Gram matrix
Compute $G_X = XX^T$ and verify every dot product.

$$X = \m{2 & 1 \\ -1 & 3 \\ 1 & -2}$$

+++ Solution, try first
$$G_X = \m{2 & 1 \\ -1 & 3 \\ 1 & -2} \m{2 & -1 & 1 \\ 1 & 3 & -2} = \m{5 & 1 & 0 \\ 1 & 10 & -7 \\ 0 & -7 & 5}$$

- $g_{11} = 2^2 + 1^2 = 5$, $\;g_{22} = (-1)^2 + 3^2 = 10$, $\;g_{33} = 1^2 + (-2)^2 = 5$
- $g_{12} = g_{21} = (2)(-1) + (1)(3) = 1$
- $g_{13} = g_{31} = (2)(1) + (1)(-2) = 0$, so $x^{(1)} \perp x^{(3)}$
- $g_{23} = g_{32} = (-1)(1) + (3)(-2) = -7$
+++

## s4 | Solved 4 · A tiny search engine
Three items are the rows of $X$, and $u$ is the user's query. Compute $s = Xu$ and find the top recommendation.

$$X = \m{3 & 1 \\ 1 & 4 \\ 2 & 2}, \qquad u = \m{1 \\ 2}$$

+++ Solution, try first
$$s = Xu = \m{3 + 2 \\ 1 + 8 \\ 2 + 4} = \m{5 \\ 9 \\ 6}$$

**Item 2** wins (9), then item 3 (6), then item 1 (5).
+++

## s5 | Solved 5 · Cosine similarity or distance?
A query $q$ and two document vectors:

$$q = \m{1 \\ 1} \quad d^{(1)} = \m{10 \\ 10} \quad d^{(2)} = \m{1 \\ 0}$$

(a) Which document is closer in $L^2$ distance? (b) Which is more similar in cosine? (c) Why is cosine often preferred for text and attention?

+++ Solution, try first
**(a)**

$$\norm{q - d^{(1)}}_2 = \sqrt{81 + 81} = 9\sqrt2 \approx 12.73 \qquad \norm{q - d^{(2)}}_2 = 1$$

By distance, $d^{(2)}$ is much closer.

**(b)** With $\norm{q}_2 = \sqrt2$, $\norm{d^{(1)}}_2 = 10\sqrt2$, $\norm{d^{(2)}}_2 = 1$:

$$\cos(\theta_1) = \frac{20}{\sqrt2 \cdot 10\sqrt2} = 1 \qquad \cos(\theta_2) = \frac{1}{\sqrt2} \approx 0.7071$$

By cosine, $d^{(1)}$ is a **perfect match** ($0°$), and $d^{(2)}$ is tilted by $45°$.

**(c)** $d^{(1)} = 10q$ points in exactly the same direction: a longer document on the same topic. Distance mixes magnitude and angle, so it punishes $d^{(1)}$ just for being longer. Cosine divides by the norms and compares the topic alone.
+++

## s6 | Solved 6 · Do the two rankings agree?
$$X = \m{1 & 3 \\ 3 & 0 \\ 0 & 4}, \qquad u = \m{2 \\ 1}$$

(a) Rank by dot product. (b) Rank by cosine. (c) Same order? Why?

+++ Solution, try first
**(a)** $s = Xu = \m{5 \\ 6 \\ 4}$: item 2, item 1, item 3.

**(b)** Norms: $\norm{u}_2 = \sqrt5$, and $\sqrt{10}$, $3$, $4$ for the rows.

$$\begin{aligned} \cos(\theta_1) &= \tfrac{5}{\sqrt{10}\sqrt5} = \tfrac{1}{\sqrt2} \approx 0.7071 \\ \cos(\theta_2) &= \tfrac{6}{3\sqrt5} = \tfrac{2}{\sqrt5} \approx 0.8944 \\ \cos(\theta_3) &= \tfrac{4}{4\sqrt5} = \tfrac{1}{\sqrt5} \approx 0.4472 \end{aligned}$$

Item 2, item 1, item 3.

**(c)** Here the order is the same, but look how close item 3 (4) was to item 1 (5), purely because it has the largest norm. Rescale item 3 to $[0, 8]$ and its dot product jumps to 8, overtaking item 2, while its cosine stays 0.4472. The dot product rewards **magnitude and alignment**, cosine only alignment.
+++

# ideas | The 5 ideas

## k-dot | Multiply pair by pair, then add
The dot product takes two vectors and returns **one number**. $[1, 2] \cdot [3, 4] = 3 + 8 = 11$.

That number says how much the two vectors agree. Large and positive: they pull the same way. Zero: they have nothing to do with each other. Negative: they pull in opposite ways.

→ dot | The dot product

## k-shadow | It is a shadow
Shine a light straight down onto the line of $v$. The shadow that $w$ leaves on it has length $w \cdot \hat v$. If $w$ is perpendicular, there is no shadow, and the dot product is 0.

→ projection | A projection

## k-cos | Cosine similarity: same direction, whatever the size
Take the dot product and divide by both lengths. What is left is the cosine of the angle, a score between $-1$ and $1$: **1** same direction, **0** unrelated, **−1** opposite.

This is how a machine knows that two texts are about the same thing. A tweet and a book on the same topic get a cosine near 1, even though one vector is much longer.

→ cosine | Angle and cosine similarity

## k-gram | One multiplication compares everyone with everyone
Put your data points in the rows of $X$. Then $XX^T$ is a table of all the dot products: row $i$, column $j$ says how much point $i$ agrees with point $j$. The diagonal is each point with itself, its squared length.

Attention in a Transformer is built on the same kind of table: every word compared with every other word.

→ gram | The Gram matrix

## k-search | Search is one matrix times one vector
You have a million items as rows, and one question as a vector. $Xv$ gives a million scores in one go. Sort them, keep the top few: that is a search engine, a recommendation, and the "retrieval" in RAG.

Decide first whether size should count. Normalise if only the topic matters; keep the raw dot product if a stronger item should win.

→ search | Vector search

# code | 3.4 Dot products in NumPy

## c-tools | The three calls
| Maths | NumPy |
|---|---|
| $v \cdot w$ | `np.dot(v, w)` or `v @ w` |
| $G_X = XX^T$ | `X @ X.T` |
| the best $k$ | `np.argsort(scores)[::-1][:k]` |

## c-float | Why you never test v @ w == 0
**Remark 3.14.** A computer cannot store infinitely many decimals. NumPy uses `float64`: 64 bits, about 15 to 17 significant digits. The rounding error is of order $10^{-16}$, called **machine epsilon**.

Even simple decimals suffer, because computers count in **base 2**. As $\frac13 = 0.333\dots$ repeats forever in base 10, the decimals $0.1$, $0.2$ and $0.3$ repeat forever in base 2: their denominators contain the prime factor 5. To convert, multiply the fractional part by 2 again and again, and keep the integer part:

| Step | Bit | Remainder |
|---|---|---|
| $0.1 \times 2 = 0.2$ | 0 | 0.2 |
| $0.2 \times 2 = 0.4$ | 0 | 0.4 |
| $0.4 \times 2 = 0.8$ | 0 | 0.8 |
| $0.8 \times 2 = 1.6$ | 1 | 0.6 |
| $0.6 \times 2 = 1.2$ | 1 | 0.2 (the cycle repeats) |

$$0.1_{10} = 0.0\overline{0011}_2 = 0.0001100110011\dots_2$$

Cutting this off at 64 bits leaves tiny errors:

$$0.1 + 0.2 - 0.3 \approx 5.55 \times 10^{-17} \neq 0$$

So two orthogonal vectors, such as $[0.1, 0.2, -0.3]$ and $[1, 1, 1]$, can give `5.55e-17` instead of `0`. Always test `abs(v @ w) <= tol`, for instance with `tol = 1e-9`.

## c-search | Worked example: Gram matrix and top-k search
```
import numpy as np

# 3 rows = data points, 2 columns = features
X = np.array([[1.0, 3.0],
              [3.0, 0.0],
              [0.0, 4.0]])

# Task 3: all pairwise dot products between rows
G_X = X @ X.T

# Task 4: top-k cosine similarity search
def top_k_cosine(X, query, k=2):
    """Return indices and cosine similarities of the top-k rows of X."""
    row_norms = np.linalg.norm(X, axis=1, keepdims=True)  # shape (n, 1)
    X_norm = X / row_norms                    # each row to length 1
    q_norm = query / np.linalg.norm(query)    # unit query
    scores = X_norm @ q_norm                  # cosine similarities
    top_idx = np.argsort(scores)[::-1][:k]    # best k, descending
    return top_idx, scores[top_idx]

idx, top_scores = top_k_cosine(X, np.array([2.0, 1.0]), k=2)
```

Line by line:

- `X @ X.T` is the Gram matrix in one operation.
- `np.linalg.norm(X, axis=1, keepdims=True)` is the $L^2$ norm of each row. `keepdims=True` keeps a column of shape `(n, 1)`, so that `X / row_norms` divides each row by its own length.
- `X_norm @ q_norm`: every vector has length 1, so the dot products are the cosines.
- `np.argsort(scores)` gives the indices in ascending order, `[::-1]` reverses them, `[:k]` keeps the first $k$.

## c-lab | Lab tasks
1. Return the dot product of two vectors.
2. Return `True` if two vectors are orthogonal, within `1e-9`.
3. Return the Gram matrix of a dataset with rows as data points.
4. Return the indices and scores of the 5 vectors of $X$ most similar to a query, with raw dot product **or** cosine similarity.

+++ One way to write them, try first
```
def dot(v, w):
    return np.sum(v * w)

def are_orthogonal(v, w, tol=1e-9):
    return bool(abs(v @ w) <= tol)

def gram(X):
    return X @ X.T

def top_5(X, query, metric="cosine"):
    if metric == "cosine":
        X = X / np.linalg.norm(X, axis=1, keepdims=True)
        query = query / np.linalg.norm(query)
    scores = X @ query
    idx = np.argsort(scores)[::-1][:5]
    return idx, scores[idx]
```
+++

# practice

## p1 | Dot product and cosine in space
$$v = \m{2 \\ -1 \\ 2}, \qquad w = \m{1 \\ 2 \\ -2}$$

??? Compute $v \cdot w$, both norms, and $\cos(\theta)$.
$$v \cdot w = 2 - 2 - 4 = -4 \qquad \norm{v}_2 = \sqrt9 = 3 \qquad \norm{w}_2 = \sqrt9 = 3$$

$$\cos(\theta) = \frac{-4}{9} \approx -0.444$$

Negative: the angle is more than $90°$ (about $116°$).

## p2 | An exact angle
$$v = \m{3 \\ 0}, \qquad w = \m{2 \\ 2}$$

??? Compute $v \cdot w$, both norms, and the exact angle.
$v \cdot w = 6$, $\;\norm{v}_2 = 3$, $\;\norm{w}_2 = \sqrt8 = 2\sqrt2$.

$$\cos(\theta) = \frac{6}{3 \cdot 2\sqrt2} = \frac{1}{\sqrt2} \;\implies\; \theta = 45° = \frac{\pi}{4}$$

## p3 | Orthogonal, one unknown
$$v = \m{k \\ 2 \\ -1}, \qquad w = \m{3 \\ -k \\ 4}$$

??? Find every $k$ for which $v \perp w$.
$$v \cdot w = 3k - 2k - 4 = k - 4 = 0 \;\implies\; k = 4$$

## p4 | Orthogonal, a quadratic
$$v = \m{k \\ 1 \\ 2}, \qquad w = \m{k \\ -3 \\ 1}$$

??? Find every $k$ for which $v \perp w$.
$$v \cdot w = k^2 - 3 + 2 = k^2 - 1 = 0 \;\implies\; k = 1 \;\text{ or }\; k = -1$$

## p5 | A Gram matrix
$$X = \m{1 & 0 & 2 \\ 2 & -1 & 0 \\ 0 & 3 & 1}$$

??? Compute $G_X = XX^T$ and check that it is symmetric.
$$G_X = \m{5 & 2 & 2 \\ 2 & 5 & -3 \\ 2 & -3 & 10}$$

Diagonal: $1 + 4 = 5$, $\;4 + 1 = 5$, $\;9 + 1 = 10$. Off the diagonal: $x^{(1)} \cdot x^{(2)} = 2$, $\;x^{(1)} \cdot x^{(3)} = 2$, $\;x^{(2)} \cdot x^{(3)} = -3$. The entries mirror each other, so $G_X^T = G_X$.

## p6 | Rotations keep the angles
Let $Q$ be orthogonal ($Q^T Q = I_n$).

??? Prove that the angle between $Qv$ and $Qw$ is the angle between $v$ and $w$.
The dot product does not change:

$$(Qv) \cdot (Qw) = v^T Q^T Q w = v^T w = v \cdot w$$

Taking $w = v$, the lengths do not change either: $\norm{Qv}_2^2 = v \cdot v = \norm{v}_2^2$. So

$$\frac{(Qv) \cdot (Qw)}{\norm{Qv}_2 \norm{Qw}_2} = \frac{v \cdot w}{\norm{v}_2 \norm{w}_2}$$

Same cosine, and on $[0, \pi]$ the cosine determines the angle.

## p7 | Rotating a whole dataset
$$X = \m{2 & 1 \\ 0 & 3}, \qquad Q = \m{0 & -1 \\ 1 & 0}$$

$Q$ is a $90°$ counterclockwise rotation.

??? (a) Transform each row: $Y = XQ^T$.
$$Y = \m{2 & 1 \\ 0 & 3} \m{0 & 1 \\ -1 & 0} = \m{-1 & 2 \\ -3 & 0}$$

??? (b) Compute $G_X$ and $G_Y$.
$$G_X = XX^T = \m{5 & 3 \\ 3 & 9} \qquad G_Y = YY^T = \m{5 & 3 \\ 3 & 9}$$

??? (c) Prove that they are always equal.
$$G_Y = (XQ^T)(XQ^T)^T = X Q^T Q X^T = X I_2 X^T = G_X$$

The Gram matrix only knows lengths and angles, and a rotation changes neither.

# recap
- $v \cdot w = \sum v_i w_i$: one number. $v \cdot v = \norm{v}_2^2$.
- $v \cdot w = \norm{v}_2 \norm{w}_2 \cos\theta$. Cosine similarity divides by both lengths and keeps only the direction, from $-1$ to $1$.
- Orthogonal means $v \cdot w = 0$, an angle of $90°$. The columns of an orthogonal matrix are perpendicular and have length 1.
- $G_X = XX^T$ holds every dot product between data points (rows). It is symmetric, with squared norms on the diagonal.
- Vector search: $s = Xv$, then sort. Normalise first to rank by cosine.
- In code, compare with a tolerance: `abs(v @ w) <= 1e-9`, never `== 0`.
