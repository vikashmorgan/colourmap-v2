n: 5
short: Eigen, PCA
title: Eigenvalues, eigenvectors, and PCA
src: Handout 1, chapter 5 · pages 44 to 60 · file DEF
lede: Most vectors change direction when a matrix acts on them. A few special ones only stretch. Those directions explain what the matrix really does, and on a dataset they show where the information is. That is PCA.

# notes | 5.1 Definitions and the characteristic polynomial

## eigen | Eigenvalues and eigenvectors
Rank, determinant and inverse are global: they say how a matrix acts on the whole space. It is often more illuminating to look for **directions** along which its action is particularly simple.

**Definition 5.1.** Let $A \in \M{n}{n}$ be square. A **non-zero** vector $v \in \R^n$ and a scalar $\lambda \in \R$ are an eigenvector and its eigenvalue if

$$Av = \lambda v$$

Geometrically, $v$ is a direction that is **invariant** under $A$: multiplying by $A$ does not turn it off its line. It only stretches, contracts or flips it, by the factor $\lambda$.

!!! Example: which vectors keep their line?
$$A = \m{3 & 1 \\ 0 & 2}$$

$$A\m{1 \\ 0} = \m{3 \\ 0} = 3\m{1 \\ 0}$$

Same line, 3 times longer: an eigenvector, with eigenvalue $3$.

$$A\m{1 \\ -1} = \m{3 - 1 \\ 0 - 2} = \m{2 \\ -2} = 2\m{1 \\ -1}$$

Another one, with eigenvalue $2$.

$$A\m{0 \\ 1} = \m{1 \\ 2}$$

This is not a multiple of $\m{0 \\ 1}$: the vector turned, so it is **not** an eigenvector.
!!!

## characteristic | How to find them: the characteristic equation
Move everything to the left of $Av = \lambda v$. We cannot write $(A - \lambda)v$, because a number cannot be subtracted from a matrix. Since $I_n v = v$, write $\lambda v = (\lambda I_n)v$:

$$Av - \lambda I_n v = 0 \iff (A - \lambda I_n)\,v = 0$$

We need a solution $v \neq 0$. If $A - \lambda I_n$ were invertible, the only solution would be $v = 0$. So it must be **singular**, which by theorem 4.14 means

$$\det(A - \lambda I_n) = 0$$

The expression $p(\lambda) = \det(A - \lambda I_n)$ is a polynomial of degree $n$, the **characteristic polynomial**. So there are always two steps:

1. **Find the eigenvalues**: solve $\det(A - \lambda I_n) = 0$ for $\lambda_1, \dots, \lambda_n$.
2. **Find the eigenvectors**: for each $\lambda_k$, solve $(A - \lambda_k I_n)\, v^{(k)} = 0$.

!!! Example: the two steps
$$A = \m{4 & 1 \\ 2 & 3}$$

**Step 1, the eigenvalues.** Subtract $\lambda$ on the diagonal, and set the determinant to zero:

$$\begin{vmatrix} 4 - \lambda & 1 \\ 2 & 3 - \lambda \end{vmatrix} = (4 - \lambda)(3 - \lambda) - 2 = 0$$

$$\lambda^2 - 7\lambda + 10 = (\lambda - 5)(\lambda - 2) = 0$$

So $\lambda_1 = 5$ and $\lambda_2 = 2$.

**Step 2, the eigenvectors.** For $\lambda_1 = 5$:

$$\m{-1 & 1 \\ 2 & -2}\m{v_1 \\ v_2} = \m{0 \\ 0} \implies v_2 = v_1$$

For $\lambda_2 = 2$:

$$\m{2 & 1 \\ 2 & 1}\m{v_1 \\ v_2} = \m{0 \\ 0} \implies v_2 = -2v_1$$

Choose the simplest of each:

$$v^{(1)} = \m{1 \\ 1} \qquad v^{(2)} = \m{1 \\ -2}$$

**Check:** $Av^{(1)} = \m{5 \\ 5} = 5v^{(1)}$ and $Av^{(2)} = \m{2 \\ -4} = 2v^{(2)}$.
!!!

## eigen-2x2 | A full example in two dimensions
**Example 5.2.** For a general $2 \times 2$ matrix:

$$\begin{vmatrix} a - \lambda & b \\ c & d - \lambda \end{vmatrix} = \lambda^2 - \underbrace{(a + d)}_{\text{trace}} \lambda + \underbrace{(ad - bc)}_{\det} = 0$$

$$\lambda_{1,2} = \frac{(a + d) \pm \sqrt{(a + d)^2 - 4(ad - bc)}}{2}$$

Apply it to

$$A = \m{1 & 2 \\ 2 & 1}$$

**Step 1, the eigenvalues:**

$$\begin{aligned} (1 - \lambda)^2 - 4 &= \lambda^2 - 2\lambda - 3 \\ &= (\lambda - 3)(\lambda + 1) = 0 \end{aligned}$$

So $\lambda_1 = 3$ and $\lambda_2 = -1$.

**Step 2, the eigenvectors.** For $\lambda_1 = 3$:

$$\m{-2 & 2 \\ 2 & -2} \m{v_1 \\ v_2} = \m{0 \\ 0} \implies v_2 = v_1, \quad v^{(1)} = \m{1 \\ 1}$$

For $\lambda_2 = -1$:

$$\m{2 & 2 \\ 2 & 2} \m{v_1 \\ v_2} = \m{0 \\ 0} \implies v_2 = -v_1, \quad v^{(2)} = \m{1 \\ -1}$$

**Check:** $Av^{(1)} = \m{3 \\ 3} = 3v^{(1)}$ and $Av^{(2)} = \m{-1 \\ 1} = -v^{(2)}$.

## eigen-picture | What the picture shows
Take a vector that is **not** an eigenvector, such as $e^{(1)} = \m{1 \\ 0}$. Then $Ae^{(1)} = \m{1 \\ 2}$: the matrix pushes it off the $x$-axis. Along the two dashed lines there is no rotation at all: $v^{(1)}$ is purely stretched by 3, and $v^{(2)}$ is purely flipped through the origin.

[[eigen]]

## eigen-3x3 | Three dimensions, and two shortcuts
**Example 5.3.** For any $3 \times 3$ matrix, the characteristic equation is a cubic:

$$\lambda^3 - \tr(A)\, \lambda^2 + (M_{11} + M_{22} + M_{33})\, \lambda - \det(A) = 0$$

$\tr(A) = a_{11} + a_{22} + a_{33}$ is the **trace**, and $M_{ii}$ is the $2 \times 2$ minor left after deleting row $i$ and column $i$. By hand, use two shortcuts:

- **Exploit zeros.** If a row or column has several zeros, expanding along it factors out $(a_{ii} - \lambda)$ at once, and leaves a quadratic.
- **Rational Root Theorem (Ruffini's rule).** For an integer matrix, any integer eigenvalue must divide $\det(A)$. Test the divisors ($\pm1, \pm2, \dots$) to find a first root $\lambda_1$, then divide the polynomial by $(\lambda - \lambda_1)$.

For large matrices ($n \ge 4$), NumPy uses fast iterative algorithms. For example:

$$B = \m{5 & 0 & 0 \\ 0 & 3 & 1 \\ 0 & 1 & 3}$$

Expanding along the first row:

$$\begin{aligned} \det(B - \lambda I_3) &= (5 - \lambda) \begin{vmatrix} 3 - \lambda & 1 \\ 1 & 3 - \lambda \end{vmatrix} \\ &= (5 - \lambda)(\lambda^2 - 6\lambda + 8) \\ &= (5 - \lambda)(\lambda - 4)(\lambda - 2) = 0 \end{aligned}$$

Three distinct eigenvalues: $\lambda_1 = 5$, $\lambda_2 = 4$, $\lambda_3 = 2$.

+++ Historical note: Cardano's cubic formula (remark 5.4)
Cubic equations have an exact formula, discovered in Renaissance Italy by Scipione del Ferro and Niccolò Tartaglia, and published by Gerolamo Cardano in his *Ars Magna* (1545). For a $3 \times 3$ matrix, write $S_2 = M_{11} + M_{22} + M_{33}$. Setting $\lambda = t + \frac13 \tr(A)$ removes the quadratic term and gives the *depressed cubic* $t^3 + pt + q = 0$, with

$$p = S_2 - \tfrac13 \tr(A)^2$$

$$q = -\det(A) + \tfrac13 \tr(A)\, S_2 - \tfrac{2}{27} \tr(A)^3$$

Define

$$u, v = \sqrt[3]{-\frac q2 \pm \sqrt{\frac{q^2}{4} + \frac{p^3}{27}}}$$

with branches chosen so that $uv = -p/3$. The three roots are

$$t_1 = u + v, \quad t_2 = \omega u + \omega^2 v, \quad t_3 = \omega^2 u + \omega v$$

where $\omega = -\frac12 + i\frac{\sqrt3}{2}$, and $\lambda_k = t_k + \frac13 \tr(A)$.

When a symmetric $3 \times 3$ matrix has three distinct real eigenvalues, the inside of the square root is negative (the famous *casus irreducibilis*): the formula passes through complex numbers to give real answers. For $n \ge 5$, the Abel-Ruffini theorem (1824) proves that no general formula by radicals exists. That is why libraries use iterative methods such as the QR algorithm.
+++

+++ Going further: the formula for any size (remark 5.5)
The pattern generalises to any $n \times n$ matrix:

$$\det(A - \lambda I_n) = (-1)^n \big( \lambda^n - E_1 \lambda^{n-1} + E_2 \lambda^{n-2} - \cdots + (-1)^n E_n \big)$$

$E_k$ is the sum of all **principal $k \times k$ minors** of $A$ (keep the same $k$ rows and $k$ columns):

- $E_1 = \tr(A)$
- $E_2$ is the sum of all principal $2 \times 2$ minors
- $E_n = \det(A)$

By Newton's identities, every $E_k$ can be computed from traces of powers alone, with $E_0 = 1$:

$$k E_k = \sum_{j=1}^{k} (-1)^{j-1} E_{k-j} \tr(A^j)$$

$$E_2 = \tfrac12 \left[ (\tr A)^2 - \tr(A^2) \right]$$

$$E_3 = \tfrac16 \left[ (\tr A)^3 - 3 \tr(A) \tr(A^2) + 2 \tr(A^3) \right]$$

So traces, principal minors and the determinant belong to one single family of matrix invariants.
+++

# notes | 5.2 Spectrum and spectral decomposition

## diagonalisation | Diagonalisation: A = PDP⁻¹
**Definition 5.6.** The set of all eigenvalues of $A$ is called its **spectrum**.

**Theorem 5.7 (Eigendecomposition).** If $A \in \M{n}{n}$ has $n$ linearly independent eigenvectors $v^{(1)}, \dots, v^{(n)}$, with eigenvalues $\lambda_1, \dots, \lambda_n$, then

$$A = P D P^{-1}$$

- $P = \left[ v^{(1)} \cdots v^{(n)} \right]$ has the eigenvectors as its **columns**;
- $D = \text{diag}(\lambda_1, \dots, \lambda_n)$ has the eigenvalues on its diagonal, in the same order.

!!! Example: build P and D, multiply back
$A = \m{4 & 1 \\ 2 & 3}$ has eigenvalues 5 and 2, with eigenvectors $\m{1 \\ 1}$ and $\m{1 \\ -2}$. Put them in the columns, in the same order:

$$P = \m{1 & 1 \\ 1 & -2} \qquad D = \m{5 & 0 \\ 0 & 2}$$

$\det(P) = -2 - 1 = -3$, so

$$P^{-1} = \frac13 \m{2 & 1 \\ 1 & -1}$$

**Multiply back:**

$$PD = \m{5 & 2 \\ 5 & -4}$$

$$PDP^{-1} = \frac13 \m{10 + 2 & 5 - 2 \\ 10 - 4 & 5 + 4} = \m{4 & 1 \\ 2 & 3} = A$$
!!!

## why-diagonalise | Why it matters: three reasons
**Remark 5.8.**

**1. It separates the coordinates.** In the standard basis, multiplying by $A$ mixes everything. In the basis of eigenvectors, nothing mixes. Read $Ax = PDP^{-1}x$ from right to left:

- $c = P^{-1}x$ translates $x$ into eigenbasis coordinates;
- $Dc = [\lambda_1 c_1, \dots, \lambda_n c_n]^T$ scales each coordinate on its own;
- $P(Dc) = \lambda_1 c_1 v^{(1)} + \cdots + \lambda_n c_n v^{(n)}$ translates back.

**2. Powers become instant.** Every inner $P^{-1}P$ cancels:

$$A^k = (PDP^{-1})(PDP^{-1}) \cdots (PDP^{-1}) = P D^k P^{-1}$$

and $D^k = \text{diag}(\lambda_1^k, \dots, \lambda_n^k)$ needs only $n$ powers of numbers. This is essential for dynamical systems and Markov chains, and it explains why repeated layers make gradients **explode** ($|\lambda_i| > 1$) or **vanish** ($|\lambda_i| < 1$) in deep networks (Handout 3).

**3. It gives uncorrelated features.** For symmetric matrices it becomes an orthogonal rotation, $A = Q\Lambda Q^T$, which powers PCA (section 5.5).

!!! Example: the third power of a matrix
With the same $A = \m{4 & 1 \\ 2 & 3}$, only the two eigenvalues are raised to the power 3:

$$D^3 = \m{5^3 & 0 \\ 0 & 2^3} = \m{125 & 0 \\ 0 & 8}$$

$$PD^3 = \m{125 & 8 \\ 125 & -16}$$

$$A^3 = PD^3P^{-1} = \frac13 \m{258 & 117 \\ 234 & 141} = \m{86 & 39 \\ 78 & 47}$$

You get the same by computing $A \cdot A \cdot A$. For $A^{100}$ this way is no longer, while the other needs 99 products.
!!!

## distinct | When can we diagonalise?
**Proposition 5.9.** Eigenvectors with **distinct** eigenvalues are linearly independent. So if an $n \times n$ matrix has $n$ distinct real eigenvalues, it is guaranteed to be diagonalisable.

+++ Quick intuition, with two eigenvectors
Suppose $c_1 v^{(1)} + c_2 v^{(2)} = 0$ with $\lambda_1 \neq \lambda_2$. Apply $A$ to both sides, and separately multiply by $\lambda_2$:

$$\begin{aligned} c_1 \lambda_1 v^{(1)} + c_2 \lambda_2 v^{(2)} &= 0 \\ c_1 \lambda_2 v^{(1)} + c_2 \lambda_2 v^{(2)} &= 0 \end{aligned}$$

Subtract: $c_1 (\lambda_1 - \lambda_2) v^{(1)} = 0$. Since $\lambda_1 \neq \lambda_2$ and $v^{(1)} \neq 0$, we need $c_1 = 0$, and then $c_2 = 0$.
+++

When an eigenvalue is **repeated**, a general matrix may not have $n$ independent eigenvectors. For symmetric matrices, the next theorem guarantees that it always works.

!!! Example: a matrix that cannot be diagonalised
$$A = \m{2 & 1 \\ 0 & 2}$$

$(2 - \lambda)^2 = 0$, so $\lambda = 2$ appears twice. Its eigenvectors solve

$$\m{0 & 1 \\ 0 & 0}\m{v_1 \\ v_2} = \m{0 \\ 0} \implies v_2 = 0$$

Only the multiples of $\m{1 \\ 0}$ are left: one direction, and we would need two. There is no matrix $P$ for this $A$.
!!!

## spectral | The Spectral Theorem: symmetric matrices are the best case
**Theorem 5.10.** If $A$ is symmetric ($A^T = A$), then:

1. all its eigenvalues are **real**;
2. eigenvectors of distinct eigenvalues are **orthogonal**;
3. there is an orthonormal basis of eigenvectors, which gives

$$A = Q \Lambda Q^T$$

$Q$ is an orthogonal matrix ($Q^TQ = I_n$) of unit eigenvectors, and $\Lambda = \text{diag}(\lambda_1, \dots, \lambda_n)$. This is the mathematical backbone of PCA, because every covariance matrix is symmetric.

+++ Historical note: where the word "eigenvalue" comes from
Cauchy first proved the theorem in 1829, while studying quadratic surfaces. *Eigenvalue* is a half-translation of the German *Eigenwert* ("proper" or "characteristic" value), coined in 1904 by David Hilbert, who also introduced *spectrum*, by analogy with the spectral lines of light emitted by atoms.
+++

!!! Example: a symmetric matrix
$$A = \m{2 & 1 \\ 1 & 2}$$

**Real eigenvalues:** $(2 - \lambda)^2 - 1 = 0$ gives $\lambda_1 = 3$ and $\lambda_2 = 1$.

**Perpendicular eigenvectors:** $\m{1 \\ 1}$ and $\m{1 \\ -1}$, with dot product $1 - 1 = 0$.

**Normalise them.** Both have length $\sqrt2$:

$$Q = \frac{1}{\sqrt2} \m{1 & 1 \\ 1 & -1} \qquad \Lambda = \m{3 & 0 \\ 0 & 1}$$

$$Q\Lambda Q^T = \frac12 \m{3 + 1 & 3 - 1 \\ 3 - 1 & 3 + 1} = \m{2 & 1 \\ 1 & 2} = A$$
!!!

## trace-det | A quick check: trace and determinant
**Theorem 5.11.** If $\lambda_1, \dots, \lambda_n$ are the eigenvalues of $A$, counted with multiplicity:

$$\det(A) = \prod_{k=1}^{n} \lambda_k \qquad\qquad \tr(A) = \sum_{k=1}^{n} \lambda_k$$

Multiply them and you get the determinant; add them and you get the trace. Use it to check your eigenvalues in ten seconds.

> **Counted with multiplicity?** A root may appear more than once. The number of times $\lambda_k$ appears is its **algebraic multiplicity**. For $I_3$, $p(\lambda) = (1 - \lambda)^3$, so $\lambda = 1$ counts three times: $1 \cdot 1 \cdot 1 = \det(I_3)$ and $1 + 1 + 1 = \tr(I_3)$.

!!! Example: check two eigenvalues
$$A = \m{4 & 1 \\ 2 & 3} \qquad \lambda_1 = 5, \; \lambda_2 = 2$$

- **Trace:** $4 + 3 = 7$, and $5 + 2 = 7$.
- **Determinant:** $12 - 2 = 10$, and $5 \times 2 = 10$.

Both agree, so the eigenvalues are right.
!!!

# notes | 5.4 Solved exercises

## s1 | Solved 1 · Eigenvalues and eigenvectors
Find both for

$$A = \m{5 & 1 \\ 2 & 4}$$

+++ Solution, try first
$$(5 - \lambda)(4 - \lambda) - 2 = \lambda^2 - 9\lambda + 18 = (\lambda - 6)(\lambda - 3) = 0$$

So $\lambda_1 = 6$, $\lambda_2 = 3$. (Check: $6 + 3 = 9 = \tr(A)$, $6 \cdot 3 = 18 = \det(A)$.)

$$\lambda_1 = 6: \; \m{-1 & 1 \\ 2 & -2} v = 0 \implies v_2 = v_1, \quad v^{(1)} = \m{1 \\ 1}$$

$$\lambda_2 = 3: \; \m{2 & 1 \\ 2 & 1} v = 0 \implies v_2 = -2v_1, \quad v^{(2)} = \m{1 \\ -2}$$
+++

## s2 | Solved 2 · Build P and D
For the same $A$, build $P$ and $D$ such that $A = PDP^{-1}$, and verify.

+++ Solution, try first
Eigenvectors in the columns, matching eigenvalues on the diagonal:

$$P = \m{1 & 1 \\ 1 & -2}, \qquad D = \m{6 & 0 \\ 0 & 3}$$

$\det(P) = -3$, so $P^{-1} = \frac13 \m{2 & 1 \\ 1 & -1}$. Then

$$PDP^{-1} = \m{6 & 3 \\ 6 & -6} \cdot \frac13 \m{2 & 1 \\ 1 & -1} = \frac13 \m{15 & 3 \\ 6 & 12} = \m{5 & 1 \\ 2 & 4} = A$$
+++

## s3 | Solved 3 · The Rayleigh quotient
$A$ is symmetric, with $\lambda_1 = 5$ ($v^{(1)} = [1, 1]^T$) and $\lambda_2 = 3$ ($v^{(2)} = [1, -1]^T$). The **Rayleigh quotient** of a non-zero $x$ is

$$A = \m{4 & 1 \\ 1 & 4}, \qquad R(x) = \frac{x^T A x}{\norm{x}_2^2}$$

Evaluate it at $x^{(1)} = [1, 0]^T$ and $x^{(2)} = [1, 1]^T$. Why does it matter in machine learning?

+++ Solution, try first
$Ax^{(1)} = \m{4 \\ 1}$, so $R(x^{(1)}) = \dfrac{4}{1} = 4$.

$Ax^{(2)} = \m{5 \\ 5}$, so $R(x^{(2)}) = \dfrac{5 + 5}{2} = 5 = \lambda_{\max}$.

**Why it matters.** For a unit vector $u$, $R = u^T A u$ measures how much $A$ stretches along the direction $u$. On an eigenvector it equals $\lambda$. For any symmetric $A$, the **Rayleigh-Ritz theorem** traps it:

$$\lambda_{\min} \le R(x) \le \lambda_{\max} \qquad \text{for all } x \neq 0$$

The maximum is reached exactly at the top eigenvector. In PCA, $A$ is the covariance matrix $\Sigma$ and $R_\Sigma(x)$ is the variance of the data projected on the line of $x$. So **finding the direction of maximum variance is finding the top eigenvector of $\Sigma$**.
+++

## s4 | Solved 4 · Getting ready for PCA
A centred data matrix (both columns sum to 0):

$$X = \m{2 & 1 \\ -2 & -1 \\ 1 & 2 \\ -1 & -2}$$

(a) Compute the scatter matrix $S = X^TX$. (b) Find its eigenvalues and orthonormal eigenvectors. (c) What fraction of the total variance does the top one capture?

+++ Solution, try first
**(a)**

$$S = X^TX = \m{4+4+1+1 & 2+2+2+2 \\ 2+2+2+2 & 1+1+4+4} = \m{10 & 8 \\ 8 & 10}$$

**(b)** $(10 - \lambda)^2 - 64 = 0$, so $10 - \lambda = \pm 8$: $\lambda_1 = 18$ and $\lambda_2 = 2$.

- $\lambda_1 = 18$: $v_2 = v_1$. Dividing $[1, 1]^T$ by its norm $\sqrt2$:
- $\lambda_2 = 2$: $v_2 = -v_1$, the same way.

$$q^{(1)} = \frac{1}{\sqrt2} \m{1 \\ 1}, \qquad q^{(2)} = \frac{1}{\sqrt2} \m{1 \\ -1}$$

They are orthogonal: $q^{(1)} \cdot q^{(2)} = \frac12(1 - 1) = 0$.

**(c)** $\norm{q^{(1)}}_2 = \sqrt{\frac12 + \frac12} = 1$, and

$$\frac{\lambda_1}{\lambda_1 + \lambda_2} = \frac{18}{20} = 90\,\%$$

Projecting this 2D dataset on one single line keeps 90 % of its spread. This is the exact core of PCA.
+++

# notes | 5.5 Principal Component Analysis

## pca-idea | What PCA is for
Real datasets live in high dimensions (hundreds of columns, thousands of pixels, dense embeddings), yet the informative structure usually lies close to a much smaller subspace. **PCA** is the foundational technique of **dimensionality reduction**: it finds a small set of $k < m$ orthogonal directions, the **principal components**, that capture as much of the variance as possible.

## stats-recap | Four quantities from statistics
Take a dataset $X \in \M{n}{m}$: $n$ observations (rows), $m$ features (columns).

**Mean** of feature $j$:

$$\mu_j = \frac1n \sum_{i=1}^{n} x_{ij}$$

**Variance**, how far the values spread around the mean:

$$s_j^2 = \frac{1}{n-1} \sum_{i=1}^{n} (x_{ij} - \mu_j)^2$$

**Standard deviation**: $s_j = \sqrt{s_j^2}$, the spread in the feature's own units.

**Covariance**, whether two features move together:

$$\text{Cov}(x_j, x_l) = \frac{1}{n-1} \sum_{i=1}^{n} (x_{ij} - \mu_j)(x_{il} - \mu_l)$$

Positive when both rise together, negative when one rises as the other falls, zero when they are linearly uncorrelated. With $j = l$ it is just the variance.

> **Why divide by $n - 1$ and not $n$?** We do not know the true mean, we estimate it from the same data. Dividing by $n$ then systematically underestimates the true variance. Dividing by $n - 1$ (**Bessel's correction**) makes the estimator *unbiased*: right on average over repeated samples.

!!! Example: the four numbers on a small dataset
Three students, hours studied and grade:

$$X = \m{1 & 2 \\ 2 & 4 \\ 3 & 9}$$

**Means:** $\mu_1 = \frac{1 + 2 + 3}{3} = 2$ and $\mu_2 = \frac{2 + 4 + 9}{3} = 5$.

**Distances from the mean:** $-1, 0, 1$ for the hours, $-3, -1, 4$ for the grades.

**Variances**, dividing by $n - 1 = 2$:

$$s_1^2 = \frac{1 + 0 + 1}{2} = 1 \qquad s_2^2 = \frac{9 + 1 + 16}{2} = 13$$

**Standard deviations:** $s_1 = 1$ and $s_2 = \sqrt{13} \approx 3.6$.

**Covariance:** multiply the distances pair by pair, add, divide by 2:

$$\frac{(-1)(-3) + (0)(-1) + (1)(4)}{2} = \frac72 = 3.5$$

It is positive: more hours go with higher grades.
!!!

## covariance | Centring, and the covariance matrix
Variance measures spread around the mean, so PCA always starts by **centring** the data at the origin.

**Definition 5.13.** Let $\mu = [\mu_1, \dots, \mu_m]$ be the row of feature means. Subtract it from every row of $X$ to get the centred matrix $\tilde X$, with $\tilde x_{ij} = x_{ij} - \mu_j$. The **sample covariance matrix** is the $m \times m$ matrix

$$\Sigma = \frac{1}{n-1}\, \tilde X^T \tilde X$$

- **On the diagonal**, $\Sigma_{jj} = s_j^2$: the variance of feature $j$.
- **Off the diagonal**, $\Sigma_{jl}$: the covariance between features $j$ and $l$.

> **Scale before PCA (remark 5.14).** PCA looks for maximum variance, so it is sensitive to units. If one column is in kilometres (around 1) and another in euros (around 100,000), the euros dominate only because of their scale. With different units, **standardise** each column first: subtract $\mu_j$, divide by $s_j$.

!!! Example: from the data to the covariance matrix
$$X = \m{1 & 2 \\ 2 & 4 \\ 3 & 9} \qquad \mu = [2, 5]$$

**1. Centre:** subtract 2 from column 1 and 5 from column 2.

$$\tilde X = \m{-1 & -3 \\ 0 & -1 \\ 1 & 4}$$

**2. Multiply** columns with columns:

$$\tilde X^T\tilde X = \m{1 + 0 + 1 & 3 + 0 + 4 \\ 3 + 0 + 4 & 9 + 1 + 16} = \m{2 & 7 \\ 7 & 26}$$

**3. Divide by $n - 1 = 2$:**

$$\Sigma = \m{1 & 3.5 \\ 3.5 & 13}$$

The variances, 1 and 13, are on the diagonal. The covariance, 3.5, is beside it, twice.
!!!

## cov-gram | Covariance matrix or Gram matrix?
**Remark 5.15.** Two products of the same dataset, two different questions:

| | Gram, $XX^T$ | Covariance, $\frac{1}{n-1}\tilde X^T \tilde X$ |
|---|---|---|
| Size | $n \times n$ | $m \times m$ |
| Compares | **observations** (rows) | **features** (columns) |
| Centred | no | yes |

$\Sigma$ is always symmetric, and **positive semi-definite**: $u^T \Sigma u \ge 0$ for every $u$. To see it, set $z = \tilde X u$:

$$u^T \Sigma u = \frac{1}{n-1}\, u^T \tilde X^T \tilde X u = \frac{1}{n-1}\, z^T z = \frac{1}{n-1} \norm{\tilde X u}_2^2 \ge 0$$

By the Spectral Theorem, all its eigenvalues are therefore real and non-negative. We sort them, $\lambda_1 \ge \lambda_2 \ge \cdots \ge \lambda_m \ge 0$, and their unit eigenvectors $q^{(1)}, \dots, q^{(m)}$ form an orthonormal basis of $\R^m$.

!!! Example: both, from the same data
Three students (rows), two features (columns):

$$X = \m{1 & 2 \\ 2 & 4 \\ 3 & 9}$$

**Gram, $3 \times 3$,** student against student:

$$XX^T = \m{5 & 10 & 21 \\ 10 & 20 & 42 \\ 21 & 42 & 90}$$

**Covariance, $2 \times 2$,** feature against feature:

$$\Sigma = \m{1 & 3.5 \\ 3.5 & 13}$$

The size tells you which one you have.
!!!

## why-variance | Why eigenvectors maximise variance
Project every centred point on the line of a unit vector $u$ ($\norm{u}_2 = 1$). By chapter 3, the coordinate of point $i$ is the dot product $z_i = \tilde x^{(i)} u$, so all together

$$z = \tilde X u \in \R^n$$

**1. The projections have mean zero.** Every column of $\tilde X$ sums to zero, so $\bar z = 0$.

**2. Their variance is $u^T \Sigma u$:**

$$\text{Var}(z) = \frac{1}{n-1} \sum_{i=1}^{n} z_i^2 = \frac{1}{n-1}\, u^T \tilde X^T \tilde X u = u^T \Sigma u$$

Since $\norm{u}_2 = 1$, this is the Rayleigh quotient of section 5.4. So we already know the answer:

- **PC1** is the unit eigenvector $q^{(1)}$ of the **largest** eigenvalue, and the variance along it is exactly $\lambda_1$.
- **PC2** is $q^{(2)}$: orthogonal to PC1, with the largest variance ($\lambda_2$) among the directions left.
- And so on, $m$ perpendicular directions in decreasing order of variance.

[[pca]]

!!! Example: try three directions
$$\Sigma = \m{5 & 3 \\ 3 & 5}$$

The variance along a unit vector $u$ is $u^T\Sigma u$.

**Along the first axis,** $u = \m{1 \\ 0}$: the variance is $5$.

**Along the diagonal,** $u = \frac{1}{\sqrt2}\m{1 \\ 1}$:

$$\Sigma \m{1 \\ 1} = \m{8 \\ 8} \implies u^T\Sigma u = \frac12(8 + 8) = 8$$

**Across it,** $u = \frac{1}{\sqrt2}\m{1 \\ -1}$:

$$\Sigma \m{1 \\ -1} = \m{2 \\ -2} \implies u^T\Sigma u = \frac12(2 + 2) = 2$$

The diagonal wins with 8. It is the eigenvector of the largest eigenvalue, 8, so it is PC1.
!!!

## pca-steps | The four steps of PCA
To reduce $X \in \M{n}{m}$ to $k \le m$ dimensions:

1. **Centre** the data: $\tilde X = X - \mu$, row by row.
2. **Covariance matrix**: $\Sigma = \frac{1}{n-1} \tilde X^T \tilde X$.
3. **Eigenpairs, sorted**: $\lambda_1 \ge \cdots \ge \lambda_m \ge 0$, with unit eigenvectors $q^{(1)}, \dots, q^{(m)}$.
4. **Project** on the top $k$: stack them as columns, $W_k = \left[ q^{(1)} \cdots q^{(k)} \right]$, and compute

$$Z = \tilde X\, W_k \in \M{n}{k}$$

**How much did we keep?** The total variance is $\tr(\Sigma) = \sum_i \lambda_i$. The share of component $j$ is its **explained variance ratio**:

$$\text{EVR}_j = \frac{\lambda_j}{\sum_{i=1}^{m} \lambda_i}$$

In practice, choose the smallest $k$ whose ratios add up to a target, such as 90 % or 95 %.

+++ Historical note: Pearson and Hotelling
PCA was invented twice. In 1901, Karl Pearson looked for the "lines and planes of closest fit", minimising the squared orthogonal distances to a cloud of points. In 1933, Harold Hotelling looked for orthogonal combinations of maximal variance, and coined *principal components*. Both criteria lead to exactly the same eigenvectors of $\Sigma$.
+++

## pca-movies | A full PCA by hand: five films
**Example 5.17.** Five films rated from 1 to 7 on **Action** ($x_1$) and **Visual effects** ($x_2$). We want one single index.

$$X = \m{1 & 3 \\ 3 & 1 \\ 4 & 4 \\ 5 & 7 \\ 7 & 5} \begin{array}{l} \leftarrow \text{1. quiet drama} \\ \leftarrow \text{2. mild action} \\ \leftarrow \text{3. balanced thriller} \\ \leftarrow \text{4. sci-fi blockbuster} \\ \leftarrow \text{5. action blockbuster} \end{array}$$

**1. Centre.** Both means are $\frac{20}{5} = 4$:

$$\tilde X = \m{-3 & -1 \\ -1 & -3 \\ 0 & 0 \\ 1 & 3 \\ 3 & 1}$$

**2. Covariance**, with $n - 1 = 4$:

$$\Sigma = \frac14 \m{20 & 12 \\ 12 & 20} = \m{5 & 3 \\ 3 & 5}$$

**3. Eigenpairs:**

$$(5 - \lambda)^2 - 9 = (\lambda - 8)(\lambda - 2) = 0$$

$$\lambda_1 = 8, \; q^{(1)} = \frac{1}{\sqrt2} \m{1 \\ 1} \qquad \lambda_2 = 2, \; q^{(2)} = \frac{1}{\sqrt2} \m{1 \\ -1}$$

The total variance is 10. PC1, a kind of "blockbuster intensity" where both rise together, explains $\frac{8}{10} = 80\,\%$. PC2, the contrast between action and effects, explains the other 20 %.

**4. Project** on PC1:

$$Z = \tilde X q^{(1)} = \frac{1}{\sqrt2} \m{-4 \\ -4 \\ 0 \\ 4 \\ 4} = \m{-2\sqrt2 \\ -2\sqrt2 \\ 0 \\ 2\sqrt2 \\ 2\sqrt2}$$

[[movies]]

## pca-reading | What PCA kept, and what it threw away
**The variance is right.** Each $(\pm 2\sqrt2)^2 = 8$, so the variance of $Z$ is $\frac14 (8 + 8 + 0 + 8 + 8) = 8 = \lambda_1$, exactly as the theory says.

**Kept:** films 1 and 2 (low intensity) get $-2\sqrt2$, film 3 sits at 0, films 4 and 5 (blockbusters) get $+2\sqrt2$.

**Thrown away:** film 1 $(1, 3)$ and film 2 $(3, 1)$ now have **exactly the same score**, and so do films 4 and 5. What made them different lies entirely along PC2, the axis we dropped: whether the film leans towards action or towards effects.

# notes | 5.5 PCA, solved exercises

## s5 | Solved 5 · PCA from a covariance matrix
A centred dataset of film ratings has

$$\Sigma = \m{13 & 4 \\ 4 & 7}$$

(a) Find the eigenvalues and orthonormal eigenvectors. (b) Compute both explained variance ratios. (c) Project the centred film $\tilde x = [3, -1]$ on PC1.

+++ Solution, try first
**(a)**

$$(13 - \lambda)(7 - \lambda) - 16 = \lambda^2 - 20\lambda + 75 = (\lambda - 15)(\lambda - 5) = 0$$

$$\lambda_1 = 15: \; \m{-2 & 4 \\ 4 & -8} v = 0 \implies v_1 = 2v_2, \quad q^{(1)} = \frac{1}{\sqrt5} \m{2 \\ 1}$$

$$\lambda_2 = 5: \; \m{8 & 4 \\ 4 & 2} v = 0 \implies v_2 = -2v_1, \quad q^{(2)} = \frac{1}{\sqrt5} \m{1 \\ -2}$$

**(b)** The total is 20:

$$\text{EVR}_1 = \frac{15}{20} = 75\,\%, \qquad \text{EVR}_2 = \frac{5}{20} = 25\,\%$$

**(c)**

$$z_1 = \tilde x\, q^{(1)} = \frac{3(2) + (-1)(1)}{\sqrt5} = \frac{5}{\sqrt5} = \sqrt5 \approx 2.24$$
+++

## s6 | Solved 6 · Features with different units
A platform tracks **daily watch time** (hours, 0 to 5) and **total lifetime watch time** (minutes, 0 to 100,000). (a) What happens if we run PCA on the raw data? (b) What fixes it?

+++ Solution, try first
**(a)** The second feature is measured in tens of thousands, so its variance is millions of times larger. PC1 aligns almost 100 % with lifetime watch time, and daily watch time is ignored, purely because of the units.

**(b)** **Standardise** each column before computing $\Sigma$: replace $x_{ij}$ by $(x_{ij} - \mu_j) / s_j$. Both features then have mean 0 and variance 1, and count equally.
+++

# ideas | The 5 ideas

## k-eigen | Some directions do not turn
Apply a matrix to every arrow in the plane. Almost all of them turn. A few stay on their own line and only get longer, shorter, or flipped. Those are the **eigenvectors**, and the stretch factor is the **eigenvalue**: $Av = \lambda v$.

Think of a spinning globe: every point moves except those on the axis. The axis is the direction that tells you what the movement is.

→ eigen | Eigenvalues and eigenvectors

## k-find | Two steps to find them, one check
First the numbers: solve $\det(A - \lambda I) = 0$. For a $2 \times 2$ matrix that is $\lambda^2 - (\text{trace})\lambda + \det = 0$. Then the directions: put each $\lambda$ back and solve $(A - \lambda I)v = 0$.

Then check. The eigenvalues must **add up to the trace** and **multiply to the determinant**.

→ characteristic | The characteristic equation

## k-diag | In the right basis, a matrix is just a list of stretches
Measure along the eigenvectors instead of the usual axes, and the matrix becomes diagonal: one stretch per direction, nothing mixed. That is $A = PDP^{-1}$: translate, stretch, translate back.

Do it a hundred times in a row and each stretch is simply raised to the power 100. A factor above 1 explodes, one below 1 disappears. This is exactly the exploding and vanishing gradient problem of deep networks.

→ why-diagonalise | Why it matters

## k-pca | PCA: find the direction where the data spreads the most
Imagine a cloud of points shaped like a cigar. One direction, along the cigar, tells most of the story. PCA finds it: it is the top eigenvector of the covariance matrix, and its eigenvalue *is* the variance along it.

Keep that direction, drop the thin ones, and you describe each point with fewer numbers while losing little.

→ why-variance | Why eigenvectors maximise variance

## k-steps | Four steps, and one trap
**Centre, covariance, eigenvectors, project.** Then say how much you kept: $\lambda_j$ divided by the sum of all of them.

The trap is units. If one column is in minutes and another in hours, PCA only sees the one with big numbers. Standardise first.

→ pca-steps | The four steps of PCA

# code | 5.3 Eigenvalues in NumPy

## c-details | eig or eigh, and where the eigenvectors are
- **Eigenvectors are columns.** `vals, vecs = np.linalg.eig(A)` returns the eigenvalues in `vals`, and the unit eigenvectors as the **columns** `vecs[:, i]`, not the rows.
- **Symmetric matrix? Use `eigh`.** It is faster, and guarantees real eigenvalues sorted in **ascending** order. Covariance matrices are symmetric.
- **To rebuild $A$**: `D = np.diag(vals)` and `np.linalg.inv(P)`.

## c-eig | Worked example: the spectral decomposition
```
import numpy as np

def spectral_decomposition(A):
    """Return P, D, P_inv such that A = P @ D @ P_inv."""
    vals, P = np.linalg.eig(A)    # eigenvectors in the COLUMNS P[:, i]
    D = np.diag(vals)             # eigenvalues on the diagonal
    P_inv = np.linalg.inv(P)
    return P, D, P_inv

# 1. A general 2x2 matrix
A = np.array([[5.0, 1.0], [2.0, 4.0]])
P, D, P_inv = spectral_decomposition(A)
print(np.allclose(A, P @ D @ P_inv))        # True

# 2. A symmetric matrix: eigh instead of eig
S = np.array([[5.0, 3.0], [3.0, 5.0]])
vals_sym, Q = np.linalg.eigh(S)             # ascending: [2.0, 8.0]
print(np.allclose(Q.T @ Q, np.eye(2)))      # True: Q is orthogonal
```

Step by step:

- `np.linalg.eig(A)` returns two objects: a 1D array of eigenvalues and a 2D matrix of eigenvectors. The $i$-th eigenvector is **column** `P[:, i]`.
- `np.diag(vals)` puts the 1D array on the diagonal of a square matrix of zeros.
- `np.linalg.inv(P)` exists whenever the eigenvectors are independent, that is when $A$ is diagonalisable.
- `np.allclose(...)` compares up to rounding. Never use `==` on decimal arrays.
- `np.linalg.eigh(S)`: the `h` stands for Hermitian, that is symmetric. It guarantees an orthogonal `Q`.
- `np.eye(2)` is the identity matrix $I_2$.

## c-lab | Lab tasks
1. For a $2 \times 2$ matrix, compute eigenvalues and eigenvectors and plot each $v^{(i)}$ and $Av^{(i)}$ in 2D.
2. The same for a $3 \times 3$ matrix, in 3D.
3. Return $P$, $D$ and $P^{-1}$. (The worked example.)

+++ One way to write the 2D plot, try first
```
import matplotlib.pyplot as plt

def plot_eigenvectors(A):
    vals, vecs = np.linalg.eig(A)
    fig, ax = plt.subplots()
    for i in range(2):
        v = vecs[:, i]
        Av = A @ v
        ax.quiver(0, 0, *Av, angles="xy", scale_units="xy", scale=1,
                  color="tab:orange", label=f"A v{i + 1}")
        ax.quiver(0, 0, *v, angles="xy", scale_units="xy", scale=1,
                  color="tab:blue", label=f"v{i + 1}")
    lim = 1.2 * max(1, np.abs(vals).max())
    ax.set_xlim(-lim, lim)
    ax.set_ylim(-lim, lim)
    ax.set_aspect("equal")
    ax.legend()
    plt.show()
```
For 3D, use `fig.add_subplot(projection="3d")` and `ax.quiver(0, 0, 0, *v)`. This assumes the eigenvalues are real.
+++

# code | 5.5 PCA in NumPy

## c-pca | PCA from scratch
It combines operations from every chapter.

```
import numpy as np

def pca_from_scratch(X, k=2):
    """Project dataset X (n x m) onto its top-k principal components."""
    n = X.shape[0]
    X_c = X - np.mean(X, axis=0)          # 1. centre the data
    Sigma = (X_c.T @ X_c) / (n - 1)       # 2. covariance matrix
    vals, vecs = np.linalg.eigh(Sigma)    # 3. eigenpairs (symmetric)
    idx = np.argsort(vals)[::-1]          #    sort descending
    vals, vecs = vals[idx], vecs[:, idx]
    W_k = vecs[:, :k]                     # 4. top-k eigenvectors
    Z = X_c @ W_k                         #    projected data (n x k)
    evr = vals[:k] / np.sum(vals)         #    explained variance ratio
    return Z, evr, W_k
```

Step by step:

- `np.mean(X, axis=0)` is the mean of each **column**. Subtracting it from every row is 2D broadcasting.
- `(X_c.T @ X_c) / (n - 1)` is the $m \times m$ covariance matrix.
- `np.linalg.eigh(Sigma)` returns the eigenvalues in **ascending** order, so we must reverse them.
- `np.argsort(vals)[::-1]` gives the order from largest to smallest.
- `vals[idx], vecs[:, idx]` reorders both with the same order. The colon means "keep all rows, reorder only the columns".
- `vecs[:, :k]` keeps the first $k$ columns: the matrix $W_k$.
- `X_c @ W_k` projects, and `vals[:k] / np.sum(vals)` says how much variance each component keeps.

In production, use `PCA` from scikit-learn. Building it yourself is how you master the algebra behind it.

# practice

## p1 | Symmetric, so orthogonal
$$A = \m{3 & 1 \\ 1 & 3}$$

??? Compute the eigenvalues.
$(3 - \lambda)^2 - 1 = 0$, so $3 - \lambda = \pm 1$: $\lambda_1 = 4$ and $\lambda_2 = 2$. Check: $4 + 2 = 6 = \tr(A)$ and $4 \cdot 2 = 8 = \det(A)$.

??? Verify that the eigenvectors are orthogonal.
$$\lambda_1 = 4: \; v_2 = v_1, \; v^{(1)} = \m{1 \\ 1} \qquad \lambda_2 = 2: \; v_2 = -v_1, \; v^{(2)} = \m{1 \\ -1}$$

$v^{(1)} \cdot v^{(2)} = 1 - 1 = 0$: orthogonal, as the Spectral Theorem promises.

## p2 | An orthogonal decomposition
$$A = \m{2 & 1 \\ 1 & 2}$$

??? Find $Q$ and $\Lambda$ such that $A = Q\Lambda Q^T$.
$(2 - \lambda)^2 - 1 = 0$ gives $\lambda_1 = 3$ and $\lambda_2 = 1$, with eigenvectors $[1, 1]^T$ and $[1, -1]^T$. Divide each by its length $\sqrt2$:

$$Q = \frac{1}{\sqrt2} \m{1 & 1 \\ 1 & -1}, \qquad \Lambda = \m{3 & 0 \\ 0 & 1}$$

Check:

$$Q\Lambda Q^T = \frac12 \m{3 & 1 \\ 3 & -1} \m{1 & 1 \\ 1 & -1} = \frac12 \m{4 & 2 \\ 2 & 4} = A$$

## p3 | A power without multiplying three times
$$A = \m{2 & 1 \\ 0 & 3}$$

??? Find $P$, $D$ and $P^{-1}$.
$A$ is triangular, so its eigenvalues are on the diagonal: $\lambda_1 = 2$, $\lambda_2 = 3$.

$$\lambda_1 = 2: \; \m{0 & 1 \\ 0 & 1} v = 0 \implies v^{(1)} = \m{1 \\ 0}$$

$$\lambda_2 = 3: \; \m{-1 & 1 \\ 0 & 0} v = 0 \implies v^{(2)} = \m{1 \\ 1}$$

$$P = \m{1 & 1 \\ 0 & 1}, \quad D = \m{2 & 0 \\ 0 & 3}, \quad P^{-1} = \m{1 & -1 \\ 0 & 1}$$

??? Use it to compute $A^3$.
$$A^3 = PD^3P^{-1} = \m{1 & 1 \\ 0 & 1} \m{8 & 0 \\ 0 & 27} \m{1 & -1 \\ 0 & 1} = \m{8 & 27 \\ 0 & 27} \m{1 & -1 \\ 0 & 1} = \m{8 & 19 \\ 0 & 27}$$

## p4 | Check with the trace and the determinant
$$A = \m{6 & -2 \\ -2 & 3}$$

??? (a) Compute $\lambda_1$ and $\lambda_2$.
$$(6 - \lambda)(3 - \lambda) - 4 = \lambda^2 - 9\lambda + 14 = (\lambda - 7)(\lambda - 2) = 0$$

$\lambda_1 = 7$, $\lambda_2 = 2$.

??? (b) Verify both $\det(A) = \lambda_1 \lambda_2$ and $\tr(A) = \lambda_1 + \lambda_2$.
$\det(A) = 18 - 4 = 14 = 7 \cdot 2$, and $\tr(A) = 6 + 3 = 9 = 7 + 2$.

## p5 | Working in the eigenbasis
$$A = \m{3 & 1 \\ 1 & 3}, \qquad x = \m{2 \\ 4}$$

??? (a) Find the orthonormal eigenbasis.
From exercise 1, $\lambda_1 = 4$ and $\lambda_2 = 2$. Normalised:

$$q^{(1)} = \frac{1}{\sqrt2} \m{1 \\ 1}, \qquad q^{(2)} = \frac{1}{\sqrt2} \m{1 \\ -1}$$

??? (b) Write $x = c_1 q^{(1)} + c_2 q^{(2)}$.
Because the basis is orthonormal, each coordinate is a dot product:

$$c_1 = x \cdot q^{(1)} = \frac{6}{\sqrt2} = 3\sqrt2, \qquad c_2 = x \cdot q^{(2)} = \frac{-2}{\sqrt2} = -\sqrt2$$

Check: $3\m{1 \\ 1} - 1\m{1 \\ -1} = \m{2 \\ 4}$.

??? (c) Compute $Ax = c_1\lambda_1 q^{(1)} + c_2\lambda_2 q^{(2)}$ and compare.
$$Ax = 4 \cdot 3 \m{1 \\ 1} - 2 \cdot 1 \m{1 \\ -1} = \m{12 \\ 12} - \m{2 \\ -2} = \m{10 \\ 14}$$

Directly: $\m{3(2) + 4 \\ 2 + 3(4)} = \m{10 \\ 14}$. The same.

## q1 | PCA from a covariance matrix
$$\Sigma = \m{6 & 2 \\ 2 & 3}$$

??? (a) Eigenvalues and orthonormal eigenvectors?
$$(6 - \lambda)(3 - \lambda) - 4 = (\lambda - 7)(\lambda - 2) = 0 \implies \lambda_1 = 7, \; \lambda_2 = 2$$

$$\lambda_1 = 7: \; \m{-1 & 2 \\ 2 & -4} v = 0 \implies v_1 = 2v_2, \quad q^{(1)} = \frac{1}{\sqrt5} \m{2 \\ 1}$$

$$\lambda_2 = 2: \; \m{4 & 2 \\ 2 & 1} v = 0 \implies v_2 = -2v_1, \quad q^{(2)} = \frac{1}{\sqrt5} \m{1 \\ -2}$$

??? (b) Explained variance ratios?
$$\text{EVR}_1 = \frac79 \approx 77.8\,\%, \qquad \text{EVR}_2 = \frac29 \approx 22.2\,\%$$

??? (c) Project the centred observation $\tilde x = [3, 1]$ on PC1.
$$z_1 = \tilde x\, q^{(1)} = \frac{3(2) + 1(1)}{\sqrt5} = \frac{7}{\sqrt5} \approx 3.13$$

## q2 | A full PCA by hand
Reduce this dataset from two dimensions to one:

$$X = \m{0 & 1 \\ 1 & 0 \\ 3 & 4 \\ 4 & 3}$$

??? 1. The mean and the centred matrix?
Both columns sum to 8, so $\mu = [2, 2]$:

$$\tilde X = \m{-2 & -1 \\ -1 & -2 \\ 1 & 2 \\ 2 & 1}$$

??? 2. The covariance matrix $\Sigma = \frac13 \tilde X^T \tilde X$?
$$\tilde X^T \tilde X = \m{10 & 8 \\ 8 & 10}, \qquad \Sigma = \m{10/3 & 8/3 \\ 8/3 & 10/3}$$

??? 3. Eigenvalues, eigenvectors, and explained variance?
$\left(\frac{10}{3} - \lambda\right)^2 = \left(\frac83\right)^2$, so $\lambda_1 = \frac{18}{3} = 6$ and $\lambda_2 = \frac23$.

$$q^{(1)} = \frac{1}{\sqrt2} \m{1 \\ 1}, \qquad q^{(2)} = \frac{1}{\sqrt2} \m{1 \\ -1}$$

$$\text{EVR}_1 = \frac{6}{20/3} = 90\,\%, \qquad \text{EVR}_2 = \frac{2/3}{20/3} = 10\,\%$$

??? 4. The 1D coordinates $Z = \tilde X q^{(1)}$?
$$Z = \frac{1}{\sqrt2} \m{-3 \\ -3 \\ 3 \\ 3} \approx \m{-2.12 \\ -2.12 \\ 2.12 \\ 2.12}$$

Check: the variance is $\frac13 \cdot 4 \cdot \frac92 = 6 = \lambda_1$.

## q3 | Exam preparation: explain it
Answer briefly, with the mathematical reason.

??? (a) Why must we centre the data before taking the eigenvectors of $\tilde X^T \tilde X$?
Because variance is spread **around the mean**. $\frac{1}{n-1}\norm{\tilde X u}_2^2$ is the variance along $u$ only if every column has mean zero. Without centring, $X^TX = \tilde X^T \tilde X + n\, \mu^T\mu$ (with $\mu$ as a row): the extra term pulls the first eigenvector towards the mean, that is towards where the cloud *is*, instead of the direction in which it *spreads*.

??? (b) What is the difference between the Gram matrix $XX^T$ and the covariance matrix $\Sigma$?
$XX^T$ is $n \times n$ and compares **observations**: entry $(i, j)$ is the dot product of two rows, a similarity between two data points. $\Sigma = \frac{1}{n-1}\tilde X^T \tilde X$ is $m \times m$ and compares **features**, after centring: entry $(j, l)$ is the covariance of two columns. Geometrically, the first holds the lengths and angles of the points; the second describes the shape of the cloud, and its eigenvectors are the axes of that shape.

??? (c) Prove in two lines that every eigenvalue of $\Sigma$ is non-negative.
Let $\Sigma q = \lambda q$ with $\norm{q}_2 = 1$. Then

$$\lambda = \lambda\, q^T q = q^T \Sigma q = \frac{1}{n-1} \norm{\tilde X q}_2^2 \ge 0$$

# recap
- $Av = \lambda v$ with $v \neq 0$: a direction the matrix does not turn, and its stretch factor.
- Eigenvalues solve $\det(A - \lambda I) = 0$. For $2 \times 2$: $\lambda^2 - \tr(A)\lambda + \det(A) = 0$. Then solve $(A - \lambda I)v = 0$.
- Check: the eigenvalues add up to the trace and multiply to the determinant.
- $A = PDP^{-1}$, eigenvectors in the columns of $P$. Then $A^k = PD^kP^{-1}$.
- Symmetric matrices have real eigenvalues and orthogonal eigenvectors: $A = Q\Lambda Q^T$.
- PCA in four steps: centre, covariance $\Sigma = \frac{1}{n-1}\tilde X^T\tilde X$, sorted eigenpairs, project $Z = \tilde X W_k$.
- The variance along PC$j$ is $\lambda_j$, its share $\lambda_j / \sum \lambda_i$. Standardise first when units differ.
