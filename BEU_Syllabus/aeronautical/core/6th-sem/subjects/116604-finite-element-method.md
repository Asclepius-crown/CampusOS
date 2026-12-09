# Finite Element Method (116604)

- **Branch:** Aeronautical Engineering (AERONAUTICAL)
- **Track:** Core / Standard Curriculum
- **Semester:** 6th Semester
- **Category:** theory
- **Units:** 6
- **Source:** https://www.beuconnect.in/syllabus/aeronautical/6th-sem

## Unit 1.0: Introduction to Finite Element Method

- General description of the finite element method
- Applications in engineering
- Advantages and limitations of FEM
- General steps of FEM (discretization, element stiffness, assembly, boundary conditions, solution)
- Mathematical preliminaries (differential equations, variational methods, weighted residual methods)
- Convergence criteria and error analysis
- Initial value problems
- Boundary value problems and Eigen value problems
- Boundary conditions: homogeneous and non-homogeneous for structural
- Heat transfer and fluid flow problems
- Discretisation process
- Mesh generation and Convergence criteria
- Types of elements (1D, 2D, 3D, curved, isoparametric)
- Node numbering
- Location of nodes
- Shape functions and their properties (linear, quadratic, etc.)
- Interpolation models: Simplex
- Complex and multiplex elements
- Linear interpolation polynomials in terms of global coordinates 1D
- 3D Simplex Elements
- Higher order interpolation functions for ID quadratic and cubic elements in natural coordinates
- Constant strain triangle
- Four-Nodded Tetrahedral Element (TET 4)
- Eight-Nodded Hexahedral Element (HEXA8)
- 2D isoparametric element
- Lagrange interpolation functions
- Numerical integration: Gaussian quadrature one point
- Two point formulae
- 2D integrals
- Introduction to Numerical Methods: Variational methods (principle of minimum potential energy, principle of virtual work)
- Weighted residual methods (Galerkin, collocation, least squares)
- Formulation of element equations using these methods

## Unit 2.0: One-Dimensional FE Analysis in Structural Mechanics

- One-Dimensional Elements-Analysis of Bars and Trusses
- Force terms: Body force
- Traction force and point loads
- Strain displacement relations
- Stress strain relations
- Plain stress and Plain strain conditions
- Temperature effects
- Bar Element: Formulation of a linear bar element
- Shape Functions Polynomial
- The Potential Energy Approach
- Derivation of stiffness matrix
- Properties of stiffness matrix
- Assembly of Global Stiffness Matrix and Load Vector
- Boundary conditions
- Elimination method and penalty method
- Solution for displacement
- Stress and strain in ID straight bars
- Stepped bars and tapered bars using elimination approach and penalty approach
- Truss Element: Formulation plane trusses element
- Stiffness matrix (No derivation)
- Solution for displacement
- Stress and strain in trusses with point load
- Beam Element: Beams: Types
- Formulation beam element
- Boundary conditions
- Load vector
- Hermite shape functions
- Beam stiffness matrix based on Euler-Bernoulli beam theory
- Examples on cantilever beams
- Propped cantilever beams
- Solution for displacement
- Slope
- Stress and strain in beams -simply supported
- Fixed straight and stepped beams using direct stiffness method with concentrated and uniformly distributed load
- Torsion of Shafts: Finite element formulation of shafts
- Determination of stress and twists in circular shafts

## Unit 3.0: Two-Dimensional FE Analysis in Structural Mechanics

- Formulation of triangular and quadrilateral elements
- Displacement models and shape functions for linear and higher order elements
- Lagrangian and serendipity elements
- Iso parametric sub parametric super parametric elements
- Introduction to axisymmetric-triangular elements
- Convergence criteria
- Pascal triangle
- Analysis of plates and shells: Introduction to Plate Bending problems
- Finite Element Analysis of Thin Plate
- Finite Element Analysis of Thick Plate
- Finite Element Analysis of Skew Plate
- Introduction to Finite Strip Method Finite Element Analysis of Shell
- Analyzing the behavior of aircraft wings and fuselages

## Unit 4.0: FE Analysis of 1D Heat Transfer and Fluid Flow Situations

- Heat Transfer: Fundamental concepts of heat transfer
- Basic equations of heat transfer: Energy balance equation
- Rate equations for conduction
- Convection
- Radiation
- Energy generated in solid
- Energy stored in solid
- Formulation of finite element equations for steady-state and transient heat transfer in ID problems
- Such as composite walls and fins using variational method
- Problems with temperature gradient and heat fluxes
- Heat transfer in composite sections
- Straight fins
- Fluid Flow: Fundamental concepts of fluid flow
- Governing Equations of Fluid Flow: Continuity
- Momentum (Navier-Stokes)
- And energy equations
- FEA Formulation for Fluid Flow: Discretization
- Element types
- And solution techniques for fluid flow problems
- Laminar and Turbulent Flows: Modeling different flow regimes using FEA
- 1-D Fluid flow analysis
- Analysis of flow in pipes of uniform and stepped sections
- Including friction and heat transfer
- Modeling fluid flow through porous materials

## Unit 5.0: Axi-symmetric Solid Elements and Dynamic Considerations

- Axi-symmetric Solid Elements: Derivation of stiffness matrix of axisymmetric bodies with triangular elements
- Numerical solution of axisymmetric triangular element(s) subjected to surface forces
- Point loads
- Angular velocity
- Pressure vessels
- Dynamic Considerations: Formulation for point mass and distributed masses
- Consistent element mass matrix of one dimensional bar element
- Truss element
- Axisymmetric triangular element
- Quadrilateral element
- Beam element
- Lumped mass matrix of bar element
- Truss element
- Evaluation of eigen values and eigen vectors
- Applications to bars
- Stepped bars
- And beams

## Unit 6.0: Finite Element Analysis Software

- FEA software and its Interfaces
- Familiarizing with the main window interface and its various components
- Understanding the Commands
- GUI and its role in FEA software
- Managing files and data within FEA software
- Basic FEA Procedures in FEA software Creating or importing geometry for analysis
- Discretizing the geometry into mesh of elements
- Assigning material properties to the model
- Applying loads
- Constraints
- And other boundary conditions
- Understanding the solution process and interpreting results
- Visualizing and analyzing the results of the simulation
- Hands-on- Analyzing the behavior of structures under static loads
- Analyzing 1 D heat transfer phenomena (conduction)
