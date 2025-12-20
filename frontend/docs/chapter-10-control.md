# Chapter 10: Control Systems for Humanoids

Controlling a humanoid robot is one of the most difficult challenges in engineering. Unlike a factory robot arm that is bolted to the floor, a humanoid is an "unstable, floating-base, high-dimensional, underactuated system." Let's break that down:
*   **Unstable:** Like a pencil balanced on its tip (an inverted pendulum), a humanoid will fall over if it's not constantly making active corrections.
*   **Floating-base:** Its "base" (the torso) is not fixed. It moves and rotates freely in space.
*   **High-dimensional:** It has dozens of joints (degrees of freedom or DoF) that must all be coordinated perfectly and simultaneously.
*   **Underactuated:** It can't "fly." It can't directly control its `(x, y)` position in the world. It can only influence it *indirectly* by pushing against the ground with its feet.

This chapter is about the control strategies that engineers use to tame this immense complexity and make a bipedal robot walk, run, and interact with the world.

## PID Controllers: The Bedrock

We've discussed PID (Proportional, Integral, Derivative) controllers before, and they are the absolute foundation of the control stack. While high-level planners decide *what* the robot should do, it's a network of low-level PID controllers that actually makes it happen.

*   **Role in Humanoids:** Every single joint in a humanoid robot has a dedicated PID controller running at a very high frequency (often 1,000 times per second or 1kHz).
*   **The Workflow:**
    1.  A high-level controller (like a Whole-Body Controller) decides, "The left knee joint needs to be at an angle of 85.5 degrees."
    2.  It sends this `85.5` value as a **setpoint** to the PID controller for the left knee motor.
    3.  The PID controller reads the knee's current angle from its motor encoder (e.g., `85.1` degrees).
    4.  It calculates the error (`85.5 - 85.1 = 0.4` degrees).
    5.  Based on this error, it computes the exact amount of torque the motor needs to apply to close that gap.
    6.  This loop repeats 1,000 times per second, ensuring the joint rigidly tracks its target position.

## Model Predictive Control (MPC): Looking into the Future

A PID controller is purely reactive. It only knows the current error. A more advanced strategy is Model Predictive Control (MPC), which plans ahead.

*   **Analogy:** You are driving a car towards a sharp curve. You don't wait until you're in the curve to start turning (like a simple PID). You look ahead, **predict** the path your car will take through the curve, and start turning the wheel *now* in anticipation. You are controlling your present actions based on a prediction of the future.

*   **How it Works:** At every single control step (e.g., every 30 milliseconds), the MPC does the following:
    1.  **Predict:** It uses a simplified physics model of the robot to simulate a short time horizon into the future (e.g., the next 1.5 seconds).
    2.  **Optimize:** It runs a fast optimization algorithm to find the best possible sequence of motor commands over that future horizon. "Best" means a sequence that achieves a goal (like following a path) while respecting constraints (like not letting the feet slip and not exceeding motor torque limits).
    3.  **Act:** It takes only the *very first* command from that optimal sequence and sends it to the low-level joint controllers.
    4.  **Repeat:** It throws away the rest of the plan. In the next time step, it takes new sensor readings and starts the entire predict-optimize-act cycle all over again.

Because it is constantly re-planning based on the newest sensor data, MPC is incredibly robust against unexpected disturbances. If the robot is suddenly pushed, the very next plan it generates will already have factored in that push and will calculate the ideal motor commands to regain balance. This is a key technology behind the dynamic agility of robots like Boston Dynamics' Atlas.

## Whole-Body Control: The Task Manager

A humanoid has to do many things at once: balance, walk, move its arms, and keep its head level to see the world. How do you manage all these competing priorities?

A **Whole-Body Controller (WBC)** is a framework that does just this. It treats the problem as a prioritized **stack of tasks**.

*   **The Task Hierarchy:**
    1.  **Priority 1 (Highest):** Physical Constraints. Don't let the feet slip on the ground. Keep the center of mass over the support polygon to maintain balance.
    2.  **Priority 2:** Desired Motion. Move the legs to follow the planned footsteps for walking.
    3.  **Priority 3:** Posture. Keep the torso upright.
    4.  **Priority 4:** Manipulation. Move the robot's hand to a specific target in space.
    5.  **Priority 5 (Lowest):** Rest Pose. Try to keep the joints near a comfortable, neutral configuration to minimize energy use.

*   **The Optimization:** The WBC is an optimizer. At every control tick, it finds a single set of torques for all the robot's joints. This solution is guaranteed to satisfy the highest-priority tasks. Then, within the "null-space" of that solution (the remaining flexibility in the robot's joints that doesn't affect the higher-priority tasks), it tries to satisfy the lower-priority tasks as much as possible.

This is how a robot can walk along a path while simultaneously moving its arm to wave. The WBC prioritizes the walking and balance tasks, and then uses the remaining "kinematic freedom" to accomplish the wave.

Here's a conceptual view of how a WBC might be structured:
```python
# --- Conceptual Whole-Body Control Pseudocode ---

# The stack of tasks, from highest to lowest priority
tasks = [
  ContactTask(robot.feet), # Don't slip
  CoMTask(robot.center_of_mass, desired_balance_point), # Balance
  FootstepTask(robot.left_leg, desired_left_foot_pose), # Walk
  FootstepTask(robot.right_leg, desired_right_foot_pose), # Walk
  OrientationTask(robot.torso, "upright"), # Stay upright
  HandPoseTask(robot.right_arm, desired_hand_target) # Manipulate
]

# The WBC solver takes the stack of tasks and the robot's current state.
# It solves a complex optimization problem (often a Quadratic Program).
joint_torques = wbc_solver.solve(robot.get_current_state(), tasks)

# The resulting torques are sent to the low-level PID controllers.
robot.command_torques(joint_torques)
```

## Balance and Stability Concepts

*   **Zero-Moment Point (ZMP):** The classic method for robot balancing.
    *   **Analogy:** Stand still and feel the pressure on the bottom of your feet. The ZMP is the single point on the ground where all the forces from your body's motion balance out. As long as this point stays inside the area of your feet (your "support polygon"), you are stable.
    *   This is a powerful concept for slow, careful walking. Controllers like ASIMO's were designed to precisely plan their body motion to ensure the ZMP was always kept in a safe location.

*   **The Capture Point:** For dynamic motion like running or being pushed, the ZMP isn't enough. The Capture Point is the position on the ground where you would have to step to come to a complete stop. A dynamic controller continuously calculates this point. If the robot is pushed forward, the capture point moves forward. The controller knows it must take its next step *at or beyond* the capture point to "catch" itself and prevent a fall. This is the essence of dynamic balance.

## Gait Planning

A **gait** is a pattern of leg movements, and the **gait planner** is the part of the software that decides where and when the feet should land.

*   **Inputs:** The high-level command from the user (e.g., "walk forward at 0.8 m/s") and a 3D map of the upcoming terrain from the perception system.
*   **Output:** A sequence of footstep targets, e.g., `[(left_foot, pose1, time1), (right_foot, pose2, time2), ...]`.

The planner's job is to choose a sequence of footholds that are on flat, stable, non-slippery surfaces while avoiding obstacles. This sequence of footsteps is then fed as a target to the Whole-Body Controller, which executes the motion.
