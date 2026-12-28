# Vectors and norms
Vector || An ordered list of numbers: one observation, or an arrow from the origin. || $v = [v_1, \dots, v_n]^T \in \R^n$ || 1 || vector
Linear combination || Stretch some vectors and add them. || $\lambda_1 v^{(1)} + \cdots + \lambda_k v^{(k)}$ || 1 || operations
Linear independence || No vector is a combination of the others: only the zero coefficients give zero. || $\lambda_1 v^{(1)} + \cdots + \lambda_k v^{(k)} = 0 \implies \text{all } \lambda_i = 0$ || 1 || independence
Basis || Independent vectors that reach the whole space. In $\R^n$: exactly $n$ of them. || - || 1 || basis
$L^1$ norm || Add the absolute values. || $\norm{v}_1 = |v_1| + \cdots + |v_n|$ || 1 || three-norms
$L^2$ norm || The straight-line length. || $\norm{v}_2 = \sqrt{v_1^2 + \cdots + v_n^2}$ || 1 || three-norms
$L^\infty$ norm || The largest entry in absolute value. || $\norm{v}_\infty = \max_i |v_i|$ || 1 || three-norms
Order of the norms || Always in this order. || $\norm{v}_\infty \le \norm{v}_2 \le \norm{v}_1$ || 1 || norm-order
Unit vector || Divide by the length: only the direction is left. || $\hat v = v / \norm{v}$ || 1 || unit

# Matrices
Product || Row of $A$ times column of $B$. The inner sizes must match: $(m \times n)(n \times p) = m \times p$. || $c_{ij} = \sum_k a_{ik} b_{kj}$ || 2 || matmul
Order matters || In general $AB$ is not $BA$. || $AB \neq BA$ || 2 || not-commutative
Transpose || Swap rows and columns. The order of a product reverses. || $(AB)^T = B^T A^T$ || 2 || transpose
Symmetric || Equal to its own transpose. || $A^T = A$ || 2 || symmetric
Orthogonal matrix || Its columns are perpendicular and of length 1. Keeps lengths and angles. || $Q^T Q = I, \quad Q^{-1} = Q^T$ || 2 || orthogonal-matrix
Diagonal matrix || Stretches each axis on its own. || $\text{diag}(d_1, d_2)\,[x, y]^T = [d_1 x, d_2 y]^T$ || 2 || diagonal-geo
Rotation || Turns the plane by the angle $\theta$, counterclockwise. || $R(\theta) = \m{\cos\theta & -\sin\theta \\ \sin\theta & \cos\theta}$ || 2 || rotation
SVD || Every matrix is: turn, stretch, turn. || $A = U \Sigma V^T$ || 2 || svd

# Dot products
Dot product || Multiply pair by pair, then add. || $v \cdot w = v^T w = \sum_i v_i w_i$ || 3 || dot
Projection || The signed length of the shadow of $w$ on $v$. || $w \cdot \hat v = \norm{w}_2 \cos\theta$ || 3 || projection
Cosine similarity || The angle only, whatever the lengths. From $-1$ to $1$. || $\cos\theta = \frac{v \cdot w}{\norm{v}_2 \norm{w}_2}$ || 3 || cosine
Orthogonal vectors || At a right angle. || $v \cdot w = 0$ || 3 || orthogonal
Gram matrix || Every row of $X$ with every other row. Symmetric, squared lengths on the diagonal. || $G_X = X X^T$ || 3 || gram
Vector search || Normalise the rows and the question, one product gives every score, keep the best $k$. || $s = \hat X \hat q$ || 3 || search

# Rank, determinant, inverse
Rank || How many dimensions survive: the number of independent columns, or rows. || $\rk(A) \le \min(m, n)$ || 4 || rank
Rank-nullity || What survives plus what is crushed is the number of columns. || $\rk(A) + \dim\ker(A) = n$ || 4 || rank-nullity
Determinant, 2 × 2 || How areas change; the sign says whether the shape is flipped. || $\det\m{a & b \\ c & d} = ad - bc$ || 4 || det-2x2
Laplace expansion || Along a row, with alternating signs. Choose the row with the most zeros. || $\det(A) = \sum_j (-1)^{i+j} a_{ij} M_{ij}$ || 4 || laplace
Binet || Determinants multiply. || $\det(AB) = \det(A)\det(B)$ || 4 || binet
Invertible || Three ways to say the same thing, for a square matrix. || $\det(A) \neq 0 \iff \rk(A) = n \iff A^{-1} \text{ exists}$ || 4 || equivalence
Inverse, 2 × 2 || Swap the diagonal, change the other signs, divide by the determinant. || $A^{-1} = \frac{1}{ad - bc}\m{d & -b \\ -c & a}$ || 4 || inverse-2x2
Pseudoinverse, tall || More rows than columns, independent columns: a left inverse. || $A^+ = (A^T A)^{-1} A^T$ || 4 || pinv-formulas
Pseudoinverse, wide || More columns than rows, independent rows: a right inverse. || $A^+ = A^T (A A^T)^{-1}$ || 4 || pinv-formulas
Rouché-Capelli || $Ax = b$ has a solution exactly when adding $b$ does not raise the rank. || $\rk(A) = \rk([A \mid b])$ || 4 || rouche
Least squares || The best $x$ when there is no exact one. || $\hat x = (A^T A)^{-1} A^T b$ || 4 || ols
Normal equation || The residual is perpendicular to every column. || $A^T (b - A\hat x) = 0$ || 4 || lightbulb

# Eigenvalues and PCA
Eigenvector || A direction the matrix does not turn. $\lambda$ is the stretch. || $Av = \lambda v, \quad v \neq 0$ || 5 || eigen
Characteristic equation || Solve it for the eigenvalues, then solve $(A - \lambda I)v = 0$. || $\det(A - \lambda I) = 0$ || 5 || characteristic
Eigenvalues, 2 × 2 || Trace and determinant are enough. || $\lambda^2 - \tr(A)\lambda + \det(A) = 0$ || 5 || eigen-2x2
Trace and determinant || The ten-second check. || $\tr(A) = \sum_k \lambda_k, \quad \det(A) = \prod_k \lambda_k$ || 5 || trace-det
Diagonalisation || Eigenvectors in the columns of $P$, eigenvalues on the diagonal of $D$. || $A = P D P^{-1}$ || 5 || diagonalisation
Powers || Only the diagonal is raised to the power. || $A^k = P D^k P^{-1}$ || 5 || why-diagonalise
Spectral theorem || A symmetric matrix has real eigenvalues and perpendicular eigenvectors. || $A = Q \Lambda Q^T$ || 5 || spectral
Rayleigh quotient || Always between the smallest and the largest eigenvalue. || $R(x) = \frac{x^T A x}{\norm{x}_2^2}$ || 5 || s3
Covariance matrix || Centre the data first. Variances on the diagonal. || $\Sigma = \frac{1}{n-1} \tilde X^T \tilde X$ || 5 || covariance
PCA || Centre, covariance, sorted eigenvectors, project on the top $k$. || $Z = \tilde X W_k$ || 5 || pca-steps
Explained variance || The share of the total that one component keeps. || $\text{EVR}_j = \lambda_j / \sum_i \lambda_i$ || 5 || pca-steps

# NumPy
`A @ B` || Matrix product. `A * B` multiplies entry by entry, which is something else. || - || 2 || c-shortcuts
`np.linalg.norm(v, ord=1)` || The norms: `ord=1`, `ord=2` (the default), `ord=np.inf`. || - || 1 || c-norms
`np.allclose(a, b)` || Compare decimals up to rounding. Never use `==`. || - || 3 || c-float
`np.argsort(s)[::-1][:k]` || The positions of the $k$ largest scores. || - || 3 || c-tools
`np.linalg.matrix_rank`, `det`, `inv`, `pinv` || Rank, determinant, inverse, pseudoinverse. || - || 4 || c-solve
`np.linalg.lstsq(A, b)` || Least squares, the safe way. || - || 4 || c-solve
`np.linalg.eigh(S)` || For symmetric matrices. Eigenvectors in the columns, eigenvalues ascending. || - || 5 || c-details
