# Learner-provided explanation-depth benchmark

The learner supplied the following as the required depth for introducing new material. Preserve the explanatory connections, not just the ADEPT headings. The live implementation is lesson 23, `VelocityPrimer.tsx`. In the supplied table, values labelled “X velocity magnitude” can be negative; our implementation correctly calls these **signed X velocity**, and separates total speed.

I am still fuzzy with the E · Example
A worked example
For a 2 m link, x=2 cos q. At q=π/2 and q̇=0.5 rad/s, find ẋ.
1. Differentiate: ∂x/∂q=−2 sin q.
2. At π/2 the derivative is −2 m/rad.
3. Multiply by 0.5 rad/s.
svg

ẋ=−1 m/s.
The missing connection is how the angular velocity of a revolute joint becomes the linear velocity of the end-effector along the X-axis.

There are two different types of motion happening here:
- The joint rotates at a certain speed, measured in radians per second.
- The end-effector changes its Cartesian position, measured in metres per second.
Let's build this relationship from first principles using ADEPT.
A — Analogy
Imagine a clock with a two-metre-long hand.

As the hand rotates, its tip moves in a circle. Although the hand maintains a constant length, the horizontal and vertical positions of its tip continuously change.

Our objective is to calculate how quickly the horizontal position is changing at a particular instant.
D — Interactive visualization
Angular velocity to Cartesian velocity
2-metre rigid link with one revolute jointRigid link
X velocity
Y velocity
Joint angle (q)90°
Angular velocity
0.10 rad/s
Horizontal position (x)0.00 m
Vertical position (y)2.00 m
Horizontal velocity-0.20 m/s
Vertical velocity0.00 m/s
Live calculation
\[
x=2\cos(90^\circ)=0.00\text{ m}
\]
\[
\frac{\partial x}{\partial q}=-2\sin(90^\circ)=-2.00\text{ m/rad}
\]
\[
\dot{x}=(-2.00)(0.10)=-0.20\text{ m/s}
\]
0°45°90°180°Reset example
Pay particular attention to the red arrow at 90°. The link is pointing vertically upward, but its tip is moving horizontally to the left.

That is why its X velocity is negative.
E — Example, step by step
Step 1. Where does \(x=2\cos q\) come from?
It comes directly from trigonometry.

Recall:
\[
\cos q=\frac{\text{Adjacent}}{\text{Hypotenuse}}
\]
Therefore:
\[
\cos q=\frac{x}{2}
\]
Rearrange:
\[
\boxed{x=2\cos q}
\]
This equation tells us the position, not the velocity.
Step 2. What does differentiation tell us?
\[
\frac{\partial x}{\partial q}
\]
Read this as:

How much does the horizontal position change for a small change in the joint angle?

This is a measure of sensitivity.

Since:
\[
x=2\cos q
\]
And the derivative of cosine, with respect to an angle in radians, is negative sine:
\[
\boxed{\frac{\partial x}{\partial q}=-2\sin q}
\]
This does not yet tell us how fast the robot is moving per second. It tells us how sensitive its X position is to a change in angle.
Step 3. Why is the derivative −2 at 90°?
Let's experimentally examine what happens as the joint approaches and passes 90°.
Explore the derivative visually
Angular change
0.1°
Joint angle	X position
89.9°	0.00349 m
90°	0 m
90.1°	-0.00349 m
\[
\frac{\Delta x}{\Delta q}=\frac{-0.00349}{0.00175}
\]
Estimated derivative from 90° to 90.1°-2.00000 m/rad
Use a very small angle change
As you reduce the angular change toward zero, the estimated derivative approaches −2.

Mathematically:
\[
\left.\frac{\partial x}{\partial q}\right|_{q=\pi/2}
=-2\sin\left(\frac{\pi}{2}\right)
\]
Since:
\[
\sin(90^\circ)=1
\]
We obtain:
\[
\boxed{\frac{\partial x}{\partial q}=-2\text{ m/rad}}
\]
Step 4. Introduce time
We now know two things.
Position sensitivity−2 m/rad
\(\frac{\partial x}{\partial q}\)How position changes with angle.
Angular velocity0.5 rad/s
\(\frac{dq}{dt}\)How angle changes with time.
We want to know how position changes with time.

Therefore, we multiply them.
\[
\frac{dx}{dt}=
\frac{\partial x}{\partial q}
\frac{dq}{dt}
\]
Look at how the units cancel:
\[
\dot{x}=-2
\frac{\text{m}}{\cancel{\text{rad}}}
\times
0.5\frac{\cancel{\text{rad}}}{\text{s}}
\]
\[
\boxed{\dot{x}=-1\text{ m/s}}
\]
This mathematical operation is called the chain rule.
P — Plain English
The joint angle changes with time, and the horizontal position changes with the joint angle.

Therefore, the horizontal position changes with time.
Time changes
\(t\)
Joint angle changes
\(\dot q=0.5\text{ rad/s}\)
Horizontal position responds
\(\frac{\partial x}{\partial q}=-2\text{ m/rad}\)
Horizontal velocity
\[
\dot x=-1\text{ m/s}
\]
T — Technical definition
You have just calculated a simple Jacobian velocity relationship.
\[
\boxed{\dot{x}=J(q)\dot{q}}
\]
Where:
\[
J(q)=\frac{\partial x}{\partial q}=-2\sin q
\]
Symbol	Meaning	Units
\(x\)	Horizontal position	m
\(q\)	Joint angle	rad
\(\dot q\)	Angular velocity	rad/s
\(J(q)\)	Position sensitivity to joint angle	m/rad
\(\dot x\)	Horizontal velocity	m/s
The dot above a variable means differentiation with respect to time.
Why does the velocity change even if angular speed remains constant?
This is particularly important in robotics.

Keep the angular velocity constant at 0.5 rad/s and examine the same link at different angles.
0°
X velocity magnitude
0.000
m/s
30°
X velocity magnitude
-0.500
m/s
60°
X velocity magnitude
-0.866
m/s
90°
X velocity magnitude
-1.000
m/s
120°
X velocity magnitude
-0.866
m/s
180°
X velocity magnitude
0.000
m/s
270°
X velocity magnitude
1.000
m/s
The angular speed never changed, but the horizontal velocity changed because the geometry of the robotic arm changed.

At 0°, the tip is moving entirely vertically at that instant.

At 90°, the tip is moving entirely horizontally.

At 45°, it is moving both horizontally and vertically.

This is precisely why we need the Jacobian.
The complete Jacobian for this robotic link
We have only calculated the X velocity so far. We can also calculate the Y velocity.
\[
x=2\cos q
\]
\[
y=2\sin q
\]
Differentiate both:
\[
\boxed{
\begin{bmatrix}
\dot{x}\\
\dot{y}
\end{bmatrix}
=
\underbrace{
\begin{bmatrix}
-2\sin q\\
2\cos q
\end{bmatrix}}_{\text{Position Jacobian}}
\dot{q}
}
\]
At 90°:
\[
\begin{bmatrix}\dot{x}\\\dot{y}\end{bmatrix}
=
\begin{bmatrix}-2\\0\end{bmatrix}(0.5)
=
\begin{bmatrix}-1\\0\end{bmatrix}
\text{ m/s}
\]
You have now converted joint-space velocity into Cartesian-space velocity.
Test your intuition
Suppose the link is lying flat on the positive X-axis at 0°, and the joint is rotating counterclockwise at 0.5 rad/s.
What is the instantaneous X velocity?
1 m/s
−1 m/s
0 m/s

The fundamental insight to remember:

Forward kinematics tells us where the end-effector is.

The Jacobian tells us how the end-effector's position changes in response to joint movement.

Multiplying the Jacobian by the joint velocity tells us how fast and in which direction the end-effector is moving.
